import { checkPost } from '../antiabuse';
import { REWARDS } from '../config';
import { ACHIEVEMENTS, DAILY_MISSIONS } from '../gamification';
import { levelFromXp, reputationMultiplier } from '../rewards';
import type { ActionKind, Burst, Post } from '../types';
import { extractTags } from '../utils';
import { one, q } from './db';
import { hashPassword, verifyPassword } from './auth';
import { checkChallenge, userByWallet } from './wallet';

/* eslint-disable @typescript-eslint/no-explicit-any */
export class Fail extends Error {}
export interface Result { toast?: { text: string; tone: 'ok' | 'warn' | 'reward' }; burst?: Omit<Burst, 'id'>; id?: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = (v: unknown, what = 'id') => { if (typeof v !== 'string' || !UUID.test(v)) throw new Fail(`Invalid ${what}.`); return v; };
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const TODAY = `(now() at time zone 'utc')::date`;

/** Grants points and XP for an action. Daily caps and reputation are enforced here, on the server. */
async function award(userId: string, kind: ActionKind, ref?: string) {
  const rule = REWARDS.actions[kind];
  if (ref && (await one(`select 1 as x from point_events where user_id = $1 and kind = $2 and ref = $3`, [userId, kind, ref]))) return;
  const [c, u] = await Promise.all([
    one(`select count(*)::int as n from point_events where user_id = $1 and kind = $2 and created_at >= date_trunc('day', now())`, [userId, kind]),
    one(`select reputation from users where id = $1`, [userId]),
  ]);
  if (!u) return;
  const capped = Number(c?.n ?? 0) >= rule.dailyCap;
  const points = capped ? 0 : Math.round(rule.points * reputationMultiplier(u.reputation));
  const xp = capped ? 0 : rule.xp;
  await q(`insert into point_events (user_id, kind, label, points, xp, ref) values ($1, $2, $3, $4, $5, $6) on conflict do nothing`,
    [userId, kind, capped ? `${rule.label} (daily limit reached)` : rule.label, points, xp, ref ?? null]);
  if (xp) await q(`update users set xp = xp + $2 where id = $1`, [userId, xp]);
}

async function unlockAchievements(userId: string) {
  const s = await one(
    `select u.xp, u.streak, (u.wallet is not null) as wallet, u.achievements,
       (select count(*) from posts where author_id = u.id)::int as posts,
       (select count(*) from comments where author_id = u.id)::int as comments,
       (select count(*) from likes where user_id = u.id)::int as likes,
       (select count(*) from follows where follower_id = u.id)::int as following
     from users u where u.id = $1`, [userId]);
  if (!s) return [];
  const state = { postCount: s.posts, commentCount: s.comments, likesGiven: s.likes, streak: s.streak, walletConnected: !!s.wallet, level: levelFromXp(s.xp).level, following: s.following };
  const fresh = ACHIEVEMENTS.filter((a) => !(s.achievements ?? []).includes(a.id) && a.test(state));
  if (!fresh.length) return [];
  await q(`update users set achievements = achievements || array(select jsonb_array_elements_text($2::jsonb)), xp = xp + $3 where id = $1`,
    [userId, JSON.stringify(fresh.map((a) => a.id)), 50 * fresh.length]);
  for (const a of fresh) {
    await q(`insert into point_events (user_id, kind, label, points, xp, ref) values ($1, 'achievement', $2, 0, 50, $3) on conflict do nothing`, [userId, `Achievement: ${a.title}`, a.id]);
  }
  return fresh;
}

async function notify(userId: string, type: string, actorId: string, postId: string | null, body: string) {
  if (userId === actorId) return;
  if (await one(`select 1 as x from mutes where user_id = $1 and muted_id = $2`, [userId, actorId])) return;
  if (type !== 'comment' && (await one(
    `select 1 as x from notifications where user_id = $1 and type = $2 and actor_id = $3 and post_id is not distinct from $4::uuid`, [userId, type, actorId, postId]))) return;
  await q(`insert into notifications (user_id, type, actor_id, post_id, body) values ($1, $2, $3, $4, $5)`, [userId, type, actorId, postId, body]);
}

/** Notifies people who are @mentioned. At most five per yawp or comment. */
async function notifyMentions(me: string, postId: string, body: string, where: string) {
  const handles = Array.from(new Set((body.match(/@[a-zA-Z0-9_]{3,20}/g) ?? []).map((h) => h.slice(1).toLowerCase()))).slice(0, 5);
  for (const handle of handles) {
    const u = await one(`select id from users where lower(handle) = $1 and not suspended`, [handle]);
    if (u) await notify(u.id, 'comment', me, postId, `mentioned you in a ${where}`);
  }
}

const authorOf = async (postId: string) => {
  const p = await one(`select author_id from posts where id = $1 and not hidden`, [postId]);
  if (!p) throw new Fail('That yawp no longer exists.');
  return p.author_id as string;
};

/** Toggles a row in likes / reposts / bookmarks. Returns true when it was added. */
async function toggle(table: 'likes' | 'reposts' | 'bookmarks', me: string, postId: string) {
  const del = await q(`delete from ${table} where user_id = $1 and post_id = $2 returning 1 as x`, [me, postId]);
  if (del.length) return false;
  await q(`insert into ${table} (user_id, post_id) values ($1, $2) on conflict do nothing`, [me, postId]);
  return true;
}

const handlers: Record<string, (me: string, p: any) => Promise<Result | void>> = {
  async post(me, p) {
    const body = text(p.text, 500);
    const mediaId = p.mediaId ? uuid(p.mediaId, 'attachment') : null;
    if (!body && !mediaId) throw new Fail('Write something or attach a file first.');
    let mediaType: string | null = null;
    if (mediaId) {
      const m = await one(`select mime from media where id = $1 and owner_id = $2`, [mediaId, me]);
      if (!m) throw new Fail('That attachment was not found. Upload it again.');
      mediaType = m.mime.startsWith('video') ? 'video' : m.mime === 'image/gif' ? 'gif' : 'image';
    }
    const recent = await q(`select body, (extract(epoch from created_at) * 1000)::float8 as ts from posts where author_id = $1 order by created_at desc limit 10`, [me]);
    const verdict = checkPost(body, recent.map((r) => ({ text: r.body, createdAt: Number(r.ts) }) as Post));
    if (!verdict.ok) throw new Fail(verdict.reason!);
    const row = await one(
      `insert into posts (author_id, body, media_id, media_type, tags, spam_score)
       values ($1, $2, $3, $4, array(select jsonb_array_elements_text($5::jsonb)), $6) returning id`,
      [me, body, mediaId, mediaType, JSON.stringify(extractTags(body).slice(0, 8)), verdict.spamScore]);
    await award(me, 'post');
    await notifyMentions(me, row!.id, body, 'yawp');
    return { id: row!.id, toast: { text: 'Posted. Points added to this week’s tally.', tone: 'reward' } };
  },

  async deletePost(me, p) {
    const gone = await q(`delete from posts where id = $1 and author_id = $2 returning 1 as x`, [uuid(p.id), me]);
    if (!gone.length) throw new Fail('You can only delete your own yawps.');
    return { toast: { text: 'Yawp deleted.', tone: 'ok' } };
  },

  async like(me, p) {
    const id = uuid(p.id);
    const author = await authorOf(id);
    if (!(await toggle('likes', me, id))) return;
    // Only the first like on a post counts, so like/unlike cycling earns nothing.
    await award(me, 'like', id);
    if (author !== me) { await notify(author, 'like', me, id, 'liked your yawp'); await award(author, 'engagement', `like:${me}:${id}`); }
  },

  async repost(me, p) {
    const id = uuid(p.id);
    const author = await authorOf(id);
    if (!(await toggle('reposts', me, id))) return;
    await award(me, 'repost', id);
    if (author !== me) { await notify(author, 'repost', me, id, 'reposted your yawp'); await award(author, 'engagement', `repost:${me}:${id}`); }
    return { toast: { text: 'Reposted to your followers.', tone: 'ok' } };
  },

  async bookmark(me, p) { const id = uuid(p.id); await authorOf(id); await toggle('bookmarks', me, id); },

  async comment(me, p) {
    const postId = uuid(p.postId);
    const body = text(p.text, 500);
    if (body.length < 2) throw new Fail('That comment is too short.');
    const author = await authorOf(postId);
    if (await one(`select 1 as x from comments where post_id = $1 and author_id = $2 and lower(body) = lower($3)`, [postId, me, body])) throw new Fail('You already left that comment here.');
    const fast = await one(`select count(*)::int as n from comments where author_id = $1 and created_at > now() - interval '1 minute'`, [me]);
    if (Number(fast?.n ?? 0) >= 6) throw new Fail('You are commenting too fast. Wait a minute and try again.');
    await q(`insert into comments (post_id, author_id, body) values ($1, $2, $3)`, [postId, me, body]);
    // Very short comments are allowed but do not earn: "meaningful" has a floor.
    if (body.length >= 12) await award(me, 'comment');
    if (author !== me) { await notify(author, 'comment', me, postId, 'commented on your yawp'); await award(author, 'engagement', `comment:${me}:${postId}`); }
    await notifyMentions(me, postId, body, 'comment');
  },

  async follow(me, p) {
    const other = uuid(p.userId, 'user');
    if (other === me) throw new Fail('You cannot follow yourself.');
    const del = await q(`delete from follows where follower_id = $1 and followee_id = $2 returning 1 as x`, [me, other]);
    if (del.length) return;
    await q(`insert into follows (follower_id, followee_id) values ($1, $2) on conflict do nothing`, [me, other]);
    await notify(other, 'follow', me, null, 'followed you');
  },

  async mute(me, p) {
    const other = uuid(p.userId, 'user');
    if (other === me) return;
    const del = await q(`delete from mutes where user_id = $1 and muted_id = $2 returning 1 as x`, [me, other]);
    if (!del.length) await q(`insert into mutes (user_id, muted_id) values ($1, $2) on conflict do nothing`, [me, other]);
  },

  async message(me, p) {
    const other = uuid(p.userId, 'user');
    const body = text(p.text, 2000);
    if (!body || other === me) throw new Fail('Write a message first.');
    if (!(await one(`select 1 as x from users where id = $1 and not suspended`, [other]))) throw new Fail('That account is not available.');
    if (await one(`select 1 as x from mutes where user_id = $1 and muted_id = $2`, [other, me])) throw new Fail('This person is not accepting messages from you.');
    const fast = await one(`select count(*)::int as n from messages where sender_id = $1 and created_at > now() - interval '1 minute'`, [me]);
    if (Number(fast?.n ?? 0) >= 20) throw new Fail('You are sending messages too fast.');
    await q(`insert into messages (sender_id, recipient_id, body) values ($1, $2, $3)`, [me, other, body]);
  },

  async readConversation(me, p) { await q(`update messages set read = true where recipient_id = $1 and sender_id = $2 and not read`, [me, uuid(p.userId, 'user')]); },
  async readNotifications(me) { await q(`update notifications set read = true where user_id = $1 and not read`, [me]); },

  async checkin(me) {
    const u = await one(`select streak, (last_check_in = ${TODAY}) as today, (last_check_in = ${TODAY} - 1) as yesterday from users where id = $1`, [me]);
    if (!u || u.today) return;
    const streak = u.yesterday ? Number(u.streak) + 1 : 1;
    await q(`update users set streak = $2, last_check_in = ${TODAY} where id = $1`, [me, streak]);
    await award(me, 'checkin');
    return { burst: { title: `${streak}-day streak`, sub: streak === 1 ? 'Streak started. Come back tomorrow to keep it.' : 'Streak kept. See you tomorrow.', amount: `+${REWARDS.actions.checkin.xp} XP` } };
  },

  async claim(me, p) {
    const m = DAILY_MISSIONS.find((x) => x.id === p.missionId);
    if (!m) throw new Fail('Unknown mission.');
    const c = await one(`select count(*)::int as n from point_events where user_id = $1 and kind = $2 and created_at >= date_trunc('day', now())`, [me, m.kind]);
    if (Number(c?.n ?? 0) < m.target) throw new Fail('That mission is not finished yet.');
    const ins = await q(`insert into mission_claims (user_id, day, mission_id) values ($1, ${TODAY}, $2) on conflict do nothing returning 1 as x`, [me, m.id]);
    if (!ins.length) return;
    await q(`insert into point_events (user_id, kind, label, points, xp) values ($1, 'mission', $2, $3, $4)`, [me, `Mission: ${m.title}`, m.points, m.xp]);
    await q(`update users set xp = xp + $2 where id = $1`, [me, m.xp]);
    return { burst: { title: 'Mission complete', sub: m.title, amount: `+${m.xp} XP  +${m.points} pts` } };
  },

  async profile(me, p) {
    const name = text(p.name, 40);
    if (!name) throw new Fail('Your display name cannot be empty.');
    let avatar: string | null = null;
    if (typeof p.avatar === 'string' && p.avatar) {
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.avatar) || p.avatar.length > 80_000) throw new Fail('That picture could not be used. Try a different image.');
      avatar = p.avatar;
    }
    const int = (v: unknown) => Math.max(0, Math.min(9999, Math.floor(Number(v) || 0)));
    await q(`update users set name = $2, bio = $3, seed = $4, banner = $5, avatar = $6 where id = $1`, [me, name, text(p.bio, 160), int(p.seed), int(p.banner), avatar]);
    return { toast: { text: 'Profile saved.', tone: 'ok' } };
  },

  async wallet(me, p) {
    if (p.address == null) {
      const u = await one(`select pass_hash from users where id = $1`, [me]);
      if (!u?.pass_hash) throw new Fail('This wallet is the only way to log in to your account, so it cannot be removed.');
      await q(`update users set wallet = null where id = $1`, [me]);
      return { toast: { text: 'Wallet removed from your account.', tone: 'ok' } };
    }
    // Linking needs a signature, so nobody can attach a wallet they do not control.
    if ((await checkChallenge(p.address, p.nonce, p.signature)) !== 'link') throw new Fail('The wallet signature could not be verified. Try again.');
    const owner = await userByWallet(p.address);
    if (owner && owner.id !== me) throw new Fail('That wallet is already linked to another account.');
    await q(`update users set wallet = $2 where id = $1`, [me, p.address]);
    return { toast: { text: 'Wallet linked. You can now log in with it.', tone: 'ok' } };
  },

  /** Sets or changes the password. Needs the current password, or a fresh signature from the linked wallet (for a forgotten password). */
  async password(me, p) {
    const next = typeof p.next === 'string' ? p.next : '';
    if (next.length < 8 || next.length > 200) throw new Fail('Use a password of at least 8 characters.');
    const u = await one(`select pass_hash, wallet from users where id = $1`, [me]);
    if (!u) throw new Fail('Account not found.');
    const byWallet = !!p.nonce && !!u.wallet && p.address === u.wallet && (await checkChallenge(p.address, p.nonce, p.signature)) === 'link';
    const byPassword = !!u.pass_hash && typeof p.current === 'string' && (await verifyPassword(p.current, u.pass_hash));
    if (!byWallet && !byPassword) throw new Fail(u.pass_hash ? 'The current password is wrong.' : 'Confirm with your linked wallet to set a password.');
    await q(`update users set pass_hash = $2 where id = $1`, [me, await hashPassword(next)]);
    return { toast: { text: 'Password saved.', tone: 'ok' } };
  },

  async report(me, p) {
    const type = p.targetType === 'user' ? 'user' : 'post';
    const fast = await one(`select count(*)::int as n from reports where reporter_id = $1 and created_at > now() - interval '1 hour'`, [me]);
    if (Number(fast?.n ?? 0) >= 20) throw new Fail('You have sent a lot of reports. Try again later.');
    await q(`insert into reports (reporter_id, target_type, target_id, reason) values ($1, $2, $3, $4)`, [me, type, uuid(p.targetId), text(p.reason, 200) || 'Other']);
    return { toast: { text: 'Report sent to moderators.', tone: 'ok' } };
  },
};

const OFFICIAL = '00000000-0000-4000-8000-000000000001';
async function requireAdmin(me: string) {
  if (!(await one(`select 1 as x from users where id = $1 and is_admin and not suspended`, [me]))) throw new Fail('Only moderators can do that.');
}

/** Moderation actions. Every one checks the caller is an admin on the server. */
Object.assign(handlers, {
  async adminHidePost(me: string, p: any) {
    await requireAdmin(me);
    await q(`update posts set hidden = $2 where id = $1`, [uuid(p.id), !!p.hidden]);
    return { toast: { text: p.hidden ? 'Yawp hidden from everyone.' : 'Yawp restored.', tone: 'ok' } };
  },
  async adminSuspend(me: string, p: any) {
    await requireAdmin(me);
    const id = uuid(p.userId, 'user');
    if (id === me || id === OFFICIAL) throw new Fail('That account cannot be suspended.');
    await q(`update users set suspended = $2 where id = $1`, [id, !!p.suspended]);
    if (p.suspended) await q(`delete from sessions where user_id = $1`, [id]);
    return { toast: { text: p.suspended ? 'Account suspended and signed out.' : 'Account restored.', tone: 'ok' } };
  },
  async adminVerify(me: string, p: any) {
    await requireAdmin(me);
    await q(`update users set verified = $2 where id = $1`, [uuid(p.userId, 'user'), !!p.verified]);
    return { toast: { text: p.verified ? 'Verified badge added.' : 'Verified badge removed.', tone: 'ok' } };
  },
  async adminReport(me: string, p: any) {
    await requireAdmin(me);
    const status = p.status === 'actioned' ? 'actioned' : p.status === 'dismissed' ? 'dismissed' : 'open';
    await q(`update reports set status = $2 where id = $1`, [uuid(p.id), status]);
  },
} satisfies Record<string, (me: string, p: any) => Promise<Result | void>>);

/** Runs one action for the signed-in user and adds level-up or achievement celebrations to the result. */
export async function runAction(me: string, action: string, payload: unknown): Promise<Result> {
  const handler = handlers[action];
  if (!handler) throw new Fail('Unknown action.');
  const before = await one(`select xp from users where id = $1`, [me]);
  const result = (await handler(me, payload ?? {})) ?? {};
  const fresh = await unlockAchievements(me);
  const after = await one(`select xp from users where id = $1`, [me]);
  if (!result.burst) {
    const a = levelFromXp(Number(after?.xp ?? 0)).level;
    if (fresh.length) result.burst = { title: fresh[0].title, sub: `Achievement unlocked: ${fresh[0].desc.toLowerCase()}.`, amount: '+50 XP' };
    else if (a > levelFromXp(Number(before?.xp ?? 0)).level) result.burst = { title: `Level ${a}`, sub: 'You levelled up. Keep going.', amount: `${Number(after?.xp ?? 0)} XP` };
  }
  return result;
}
