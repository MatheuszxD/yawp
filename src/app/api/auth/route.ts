import { NextResponse } from 'next/server';
import { clientKey, endSession, hashPassword, sameOrigin, startSession, verifyPassword } from '@/lib/server/auth';
import { one, q } from '@/lib/server/db';
import { checkChallenge, isAddress, issueChallenge, userByWallet } from '@/lib/server/wallet';

export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const RESERVED = ['admin', 'yawp', 'support', 'mod', 'moderator', 'official', 'team', 'help', 'security', 'api', 'login', 'signup', 'settings'];

export async function POST(req: Request) {
  if (!sameOrigin()) return fail('Request blocked.', 403);
  try {
    const b = await req.json();
    // Occasional housekeeping so these tables do not grow forever.
    if (Math.random() < 0.02) {
      await q(`delete from sessions where expires_at < now()`);
      await q(`delete from auth_log where created_at < now() - interval '2 days'`);
    }
    if (b.mode === 'logout') { await endSession(); return NextResponse.json({ ok: true }); }

    const key = clientKey();
    const signupsToday = async () => Number((await one(`select count(*)::int as n from auth_log where kind = 'signup' and key = $1 and created_at > now() - interval '1 day'`, [key]))?.n ?? 0);
    const checkProfile = async () => {
      const name = String(b.name ?? '').trim().slice(0, 40);
      const handle = String(b.handle ?? '').trim();
      if (!name) return { error: 'Enter a display name.' };
      if (!/^[a-z0-9_]{3,20}$/i.test(handle)) return { error: 'Handles are 3 to 20 letters, numbers or underscores.' };
      if (RESERVED.includes(handle.toLowerCase())) return { error: 'That handle is reserved. Pick another.' };
      if (await one(`select 1 as x from users where lower(handle) = lower($1)`, [handle])) return { error: 'That handle is taken. Pick another.' };
      return { name, handle: handle.toLowerCase() };
    };
    const welcome = async (id: string) => {
      await q(`insert into auth_log (kind, key) values ('signup', $1)`, [key]);
      await q(`insert into notifications (user_id, type, body) values ($1, 'system', 'Welcome to Yawp. Finish today’s missions to start your streak.')`, [id]);
      await startSession(id);
    };

    // Wallet sign-in, step 1: hand out a one-time message to sign.
    if (b.mode === 'wallet_nonce') {
      if (!isAddress(b.address)) return fail('That is not a valid Solana address.');
      const purpose = b.purpose === 'signup' ? 'signup' : b.purpose === 'link' ? 'link' : 'login';
      const recent = await one(`select count(*)::int as n from auth_log where kind = 'nonce' and key = $1 and created_at > now() - interval '1 hour'`, [key]);
      if (Number(recent?.n ?? 0) >= 300) return fail('Too many attempts. Try again in an hour.', 429);
      await q(`insert into auth_log (kind, key) values ('nonce', $1)`, [key]);
      return NextResponse.json(await issueChallenge(b.address, purpose));
    }

    // Wallet sign-in, step 2: verify the signature, then log in or create the account.
    if (b.mode === 'wallet') {
      const purpose = await checkChallenge(b.address, b.nonce, b.signature);
      if (purpose !== 'login' && purpose !== 'signup') return fail('The wallet signature could not be verified. Try again.', 401);
      const existing = await userByWallet(b.address);
      if (existing) {
        if (existing.suspended) return fail('This account is suspended.', 403);
        await startSession(existing.id);
        return NextResponse.json({ ok: true });
      }
      if (purpose !== 'signup') return fail('No Yawp account uses this wallet yet. Create one on the sign-up page.', 404);
      if (String(b.website ?? '') !== '' || Number(b.elapsed ?? 0) < 1500) return fail('That was too fast for a human. Wait a moment and try again.');
      if ((await signupsToday()) >= 25) return fail('Too many accounts were created from this network today. Try again tomorrow.', 429);
      const profile = await checkProfile();
      if ('error' in profile) return fail(profile.error!);
      const user = await one(
        `insert into users (handle, name, wallet, seed, banner, bio) values ($1, $2, $3, $4, $5, '') returning id`,
        [profile.handle, profile.name, b.address, Math.floor(Math.random() * 900) + 100, Math.floor(Math.random() * 900)],
      );
      await welcome(user!.id);
      return NextResponse.json({ ok: true });
    }

    const password = String(b.password ?? '');

    if (b.mode === 'signup') {
      const email = String(b.email ?? '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail('Enter a valid email address.');
      // Bot checks: hidden field must be empty, the form must take a human amount of time, and sign-ups per network are limited.
      if (String(b.website ?? '') !== '' || Number(b.elapsed ?? 0) < 1500) return fail('That was too fast for a human. Wait a moment and try again.');
      if ((await signupsToday()) >= 25) return fail('Too many accounts were created from this network today. Try again tomorrow.', 429);
      const profile = await checkProfile();
      if ('error' in profile) return fail(profile.error!);
      if (password.length < 8 || password.length > 200) return fail('Use a password of at least 8 characters.');
      if (await one(`select 1 as x from users where lower(email) = $1`, [email])) return fail('An account with that email already exists. Log in instead.');
      const user = await one(
        `insert into users (handle, name, email, pass_hash, seed, banner, bio) values ($1, $2, $3, $4, $5, $6, '') returning id`,
        [profile.handle, profile.name, email, await hashPassword(password), Math.floor(Math.random() * 900) + 100, Math.floor(Math.random() * 900)],
      );
      await welcome(user!.id);
      return NextResponse.json({ ok: true });
    }

    if (b.mode === 'login') {
      // Accepts an email address or a username (with or without the @).
      const id = String(b.email ?? '').trim().toLowerCase().slice(0, 200);
      if (!id) return fail('Enter your email or username.');
      // Throttle per account-and-network, so one person cannot lock someone else out, plus a wider cap per network.
      const failKey = id + '|' + key;
      const fails = await one(
        `select count(*) filter (where key = $1)::int as mine, count(*) filter (where key like $2)::int as network
         from auth_log where kind = 'login_fail' and created_at > now() - interval '15 minutes' and (key = $1 or key like $2)`, [failKey, '%|' + key]);
      if (Number(fails?.mine ?? 0) >= 8 || Number(fails?.network ?? 0) >= 40) return fail('Too many attempts. Wait 15 minutes and try again.', 429);
      const user = id.includes('@') && id.indexOf('@') > 0
        ? await one(`select id, pass_hash, suspended from users where lower(email) = $1`, [id])
        : await one(`select id, pass_hash, suspended from users where lower(handle) = $1`, [id.replace(/^@/, '')]);
      if (!user || !(await verifyPassword(password, user.pass_hash))) {
        await q(`insert into auth_log (kind, key) values ('login_fail', $1)`, [failKey]);
        return fail('Wrong username, email or password.', 401);
      }
      if (user.suspended) return fail('This account is suspended.', 403);
      await startSession(user.id);
      return NextResponse.json({ ok: true });
    }
    return fail('Unknown request.');
  } catch (e) {
    console.error('auth failed', e);
    return fail('Something went wrong on our side. Try again.', 500);
  }
}
