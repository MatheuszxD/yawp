import { one } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new Response('Not found', { status: 404 });
  const row = await one(`select mime, encode(bytes, 'base64') as data from media where id = $1`, [params.id]);
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(String(row.data).replace(/\s/g, ''), 'base64'), {
    headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
  });
}
