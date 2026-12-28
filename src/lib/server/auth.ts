import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies, headers } from 'next/headers';
import { one, q } from './db';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const COOKIE = 'yawp_session';
const DAYS = 30;

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  const [scheme, saltHex, hashHex] = (stored ?? '').split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(expected, actual);
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  await q(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)`, [sha(token), userId, String(DAYS)]);
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
}

export async function endSession() {
  const token = cookies().get(COOKIE)?.value;
  if (token) await q(`delete from sessions where token_hash = $1`, [sha(token)]);
  cookies().delete(COOKIE);
}

/** Returns the signed-in user's id, or null. Suspended accounts are treated as signed out. */
export async function currentUserId(): Promise<string | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  const row = await one(
    `select s.user_id from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now() and not u.suspended`,
    [sha(token)],
  );
  return row?.user_id ?? null;
}

/** Rejects cross-site POSTs: the Origin header, when present, must match the host. */
export function sameOrigin() {
  const h = headers();
  const origin = h.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === h.get('host'); } catch { return false; }
}

export function clientKey() {
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return sha('ip:' + ip).slice(0, 32);
}
