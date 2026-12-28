import { NextResponse } from 'next/server';
import { currentUserId, sameOrigin } from '@/lib/server/auth';
import { one } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
const MAX = 4 * 1024 * 1024;

/** Stores one attachment. The body is the raw file; images are already resized in the browser. */
export async function POST(req: Request) {
  if (!sameOrigin()) return NextResponse.json({ error: 'Request blocked.' }, { status: 403 });
  const me = await currentUserId();
  if (!me) return NextResponse.json({ error: 'Log in to do that.' }, { status: 401 });
  const mime = (req.headers.get('content-type') ?? '').split(';')[0];
  if (!ALLOWED.includes(mime)) return NextResponse.json({ error: 'That file type is not supported. Use JPG, PNG, WebP, GIF, MP4 or WebM.' }, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX) return NextResponse.json({ error: 'That file is too large. The limit is 4 MB.' }, { status: 413 });
  const today = await one(`select count(*)::int as n from media where owner_id = $1 and created_at > now() - interval '1 day'`, [me]);
  if (Number(today?.n ?? 0) >= 30) return NextResponse.json({ error: 'You have reached today’s upload limit.' }, { status: 429 });
  const row = await one(`insert into media (owner_id, mime, bytes) values ($1, $2, decode($3, 'base64')) returning id`, [me, mime, buf.toString('base64')]);
  return NextResponse.json({ id: row!.id });
}
