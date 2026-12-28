import { NextResponse } from 'next/server';
import { clientKey, endSession, hashPassword, sameOrigin, startSession, verifyPassword } from '@/lib/server/auth';
import { one, q } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const RESERVED = ['admin', 'yawp', 'support', 'mod', 'moderator', 'official', 'team', 'help', 'security', 'api', 'login', 'signup', 'settings'];

export async function POST(req: Request) {
  if (!sameOrigin()) return fail('Request blocked.', 403);
  try {
    const b = await req.json();
    if (b.mode === 'logout') { await endSession(); return NextResponse.json({ ok: true }); }

    const email = String(b.email ?? '').trim().toLowerCase();
    const password = String(b.password ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail('Enter a valid email address.');

    if (b.mode === 'signup') {
      // Bot checks: hidden field must be empty, the form must take a human amount of time, and sign-ups per network are limited.
      if (String(b.website ?? '') !== '' || Number(b.elapsed ?? 0) < 1500) return fail('That was too fast for a human. Wait a moment and try again.');
      const key = clientKey();
      const recent = await one(`select count(*)::int as n from auth_log where kind = 'signup' and key = $1 and created_at > now() - interval '1 day'`, [key]);
      if (Number(recent?.n ?? 0) >= 5) return fail('Too many accounts were created from this network today. Try again tomorrow.', 429);

      const name = String(b.name ?? '').trim().slice(0, 40);
      const handle = String(b.handle ?? '').trim();
      if (!name) return fail('Enter a display name.');
      if (!/^[a-z0-9_]{3,20}$/i.test(handle)) return fail('Handles are 3 to 20 letters, numbers or underscores.');
      if (RESERVED.includes(handle.toLowerCase())) return fail('That handle is reserved. Pick another.');
      if (password.length < 8 || password.length > 200) return fail('Use a password of at least 8 characters.');
      if (await one(`select 1 as x from users where lower(handle) = lower($1)`, [handle])) return fail('That handle is taken. Pick another.');
      if (await one(`select 1 as x from users where lower(email) = $1`, [email])) return fail('An account with that email already exists. Log in instead.');

      const user = await one(
        `insert into users (handle, name, email, pass_hash, seed, banner, bio) values ($1, $2, $3, $4, $5, $6, '') returning id`,
        [handle.toLowerCase(), name, email, await hashPassword(password), Math.floor(Math.random() * 900) + 100, Math.floor(Math.random() * 900)],
      );
      await q(`insert into auth_log (kind, key) values ('signup', $1)`, [key]);
      await q(`insert into notifications (user_id, type, body) values ($1, 'system', 'Welcome to Yawp. Finish today’s missions to start your streak.')`, [user!.id]);
      await startSession(user!.id);
      return NextResponse.json({ ok: true });
    }

    if (b.mode === 'login') {
      const fails = await one(`select count(*)::int as n from auth_log where kind = 'login_fail' and key = $1 and created_at > now() - interval '15 minutes'`, [email]);
      if (Number(fails?.n ?? 0) >= 8) return fail('Too many attempts. Wait 15 minutes and try again.', 429);
      const user = await one(`select id, pass_hash, suspended from users where lower(email) = $1`, [email]);
      if (!user || !(await verifyPassword(password, user.pass_hash))) {
        await q(`insert into auth_log (kind, key) values ('login_fail', $1)`, [email]);
        return fail('Wrong email or password.', 401);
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
