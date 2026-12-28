import { createPublicKey, randomBytes, verify } from 'node:crypto';
import { headers } from 'next/headers';
import { one, q } from './db';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const isAddress = (v: unknown): v is string => typeof v === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);

/** Decodes a base58 Solana address to its 32-byte public key. Returns null if it is not one. */
function decodeAddress(address: string): Buffer | null {
  let n = 0n;
  for (const ch of address) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  const hex = n.toString(16);
  const body = Buffer.from(hex.length % 2 ? '0' + hex : hex, 'hex');
  let zeros = 0;
  while (zeros < address.length && address[zeros] === '1') zeros += 1;
  const key = Buffer.concat([Buffer.alloc(zeros), n === 0n ? Buffer.alloc(0) : body]);
  return key.length === 32 ? key : null;
}

export type Purpose = 'login' | 'signup' | 'link';
const LINES: Record<Purpose, string> = {
  login: 'Log in to your Yawp account.',
  signup: 'Create a Yawp account with this wallet.',
  link: 'Link this wallet to your Yawp account.',
};

/** Creates a one-time message for the wallet to sign. It is stored so the server never trusts the client's copy. */
export async function issueChallenge(address: string, purpose: Purpose) {
  const nonce = randomBytes(16).toString('hex');
  const message = [
    'Yawp wants you to sign in with your Solana wallet.', '', LINES[purpose], '',
    `Domain: ${headers().get('host') ?? 'yawp'}`, `Wallet: ${address}`, `Nonce: ${nonce}`, `Issued: ${new Date().toISOString()}`, '',
    'Signing is free. It only proves you own this wallet and cannot move funds or approve transactions.',
  ].join('\n');
  await q(`delete from wallet_nonces where expires_at < now()`);
  await q(`insert into wallet_nonces (nonce, address, purpose, message, expires_at) values ($1, $2, $3, $4, now() + interval '5 minutes')`, [nonce, address, purpose, message]);
  return { nonce, message };
}

/** Checks a signed challenge. Each challenge works once and expires after five minutes. Returns its purpose, or null. */
export async function checkChallenge(address: unknown, nonce: unknown, signature: unknown): Promise<Purpose | null> {
  if (!isAddress(address) || typeof nonce !== 'string' || typeof signature !== 'string') return null;
  const [row] = await q(`delete from wallet_nonces where nonce = $1 and address = $2 and expires_at > now() returning purpose, message`, [nonce, address]);
  if (!row) return null;
  const key = decodeAddress(address);
  const sig = Buffer.from(signature, 'base64');
  if (!key || sig.length !== 64) return null;
  try {
    // Ed25519 public key wrapped in the standard SPKI header so Node can load it.
    const publicKey = createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), key]), format: 'der', type: 'spki' });
    return verify(null, Buffer.from(row.message, 'utf8'), publicKey, sig) ? (row.purpose as Purpose) : null;
  } catch {
    return null;
  }
}

export const userByWallet = (address: string) => one(`select id, suspended from users where wallet = $1`, [address]);
