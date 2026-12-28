import { neon } from '@neondatabase/serverless';
import { STATEMENTS } from './schema';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

const g = globalThis as unknown as { __yawpDb?: Promise<Query> };

/**
 * One query function for the whole server. Production talks to Neon over HTTP.
 * For local development without a database, set DATABASE_URL=pglite: to run an
 * in-memory Postgres.
 */
async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  let run: Query;
  if (url.startsWith('pglite:')) {
    const name = '@electric-sql/pglite';
    const { PGlite } = await import(/* webpackIgnore: true */ name);
    const db = new PGlite();
    // Local testing only: extra SQL to run against the in-memory database after the schema loads.
    if (process.env.YAWP_DEV_SQL) setTimeout(() => void db.exec(process.env.YAWP_DEV_SQL!), 3000);
    run = async (text, params = []) => (await db.query(text, params)).rows as Row[];
  } else {
    const sql = neon(url);
    run = async (text, params = []) => (await sql.query(text, params)) as Row[];
  }
  // First run against an empty database: create the tables and the official account.
  const [{ ready }] = await run(`select to_regclass('public.reports') is not null as ready`);
  if (!ready) for (const statement of STATEMENTS) await run(statement);
  // Changes made after the first release. Every statement is safe to repeat.
  const [{ current }] = await run(`select to_regclass('public.wallet_nonces') is not null as current`);
  if (!current) {
    await run(`alter table users add column if not exists is_admin boolean not null default false`);
    await run(`create table if not exists wallet_nonces (nonce text primary key, address text not null, purpose text not null, message text not null, expires_at timestamptz not null)`);
    await run(`create unique index if not exists users_wallet_key on users (wallet) where wallet is not null`);
  }
  return run;
}

export async function q(text: string, params: unknown[] = []): Promise<Row[]> {
  g.__yawpDb ??= connect().catch((e) => { g.__yawpDb = undefined; throw e; });
  return (await g.__yawpDb)(text, params);
}

export const one = async (text: string, params: unknown[] = []) => (await q(text, params))[0] as Row | undefined;

/** Passes a list of ids as JSON so both drivers treat it the same way. Use as: col::text in (select jsonb_array_elements_text($n::jsonb)) */
export const ids = (list: Iterable<string>) => JSON.stringify(Array.from(new Set(list)));
export const IN = (n: number) => `(select jsonb_array_elements_text($${n}::jsonb))`;
