import type { Post } from './types';

/**
 * Client-side heuristics for the prototype. In production these same checks run on the server
 * (Supabase Edge Function or Postgres trigger) where they cannot be bypassed, and sit next to
 * a real challenge (Turnstile / hCaptcha) and wallet-age checks.
 */

export interface AbuseVerdict { ok: boolean; reason?: string; spamScore: number }

const BLOCKLIST = ['seed phrase', 'private key', 'send me sol', 'double your', 'guaranteed profit', 'airdrop claim now'];

export function spamScore(text: string) {
  let score = 0;
  const letters = text.replace(/[^\p{L}]/gu, '');
  const caps = letters.replace(/[^\p{Lu}]/gu, '').length;
  if (letters.length > 12 && caps / letters.length > 0.7) score += 25;
  const links = (text.match(/https?:\/\//g) ?? []).length;
  score += Math.min(40, links * 20);
  const tags = (text.match(/#/g) ?? []).length;
  if (tags > 5) score += 20;
  if (/(.)\1{7,}/.test(text)) score += 20;
  if (BLOCKLIST.some((b) => text.toLowerCase().includes(b))) score += 60;
  return Math.min(100, score);
}

export function checkPost(text: string, myRecent: Post[], now = Date.now()): AbuseVerdict {
  const trimmed = text.trim();
  const score = spamScore(trimmed);
  const lastMinute = myRecent.filter((p) => now - p.createdAt < 60_000).length;
  if (lastMinute >= 3) return { ok: false, reason: 'You are posting too fast. Wait a minute and try again.', spamScore: score };
  if (trimmed && myRecent.slice(0, 10).some((p) => p.text.trim().toLowerCase() === trimmed.toLowerCase()))
    return { ok: false, reason: 'You already posted this. Duplicate yawps are blocked.', spamScore: score };
  if (score >= 60) return { ok: false, reason: 'This looks like spam or a scam, so it was not posted.', spamScore: score };
  return { ok: true, spamScore: score };
}

/** Sign-up bot checks: hidden honeypot field and a minimum time to fill the form. */
export function looksAutomated(honeypot: string, startedAt: number) {
  return honeypot.length > 0 || Date.now() - startedAt < 1500;
}
