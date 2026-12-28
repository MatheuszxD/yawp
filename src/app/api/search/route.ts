import { NextResponse } from 'next/server';
import { commentsFor, postsWhere, usersByIds } from '@/lib/server/core';
import { q } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  // ?post=<id> loads one yawp with its comments, for direct links to older posts.
  const postId = params.get('post');
  if (postId) {
    if (!/^[0-9a-f-]{36}$/i.test(postId)) return NextResponse.json({ users: [], posts: [], comments: [] });
    const posts = await postsWhere('p.id = $1', [postId], 1);
    const comments = await commentsFor(posts.map((p) => p.id));
    const users = await usersByIds([...posts.map((p) => p.authorId), ...comments.map((c) => c.authorId)]);
    return NextResponse.json({ users, posts, comments });
  }
  // ?before=<ms> pages back through older yawps for the feed's "load older" button.
  const before = Number(params.get('before'));
  if (params.get('before') && Number.isFinite(before)) {
    const posts = await postsWhere('p.created_at < to_timestamp($1::float8 / 1000)', [before], 100);
    const comments = await commentsFor(posts.map((p) => p.id));
    const users = await usersByIds([...posts.map((p) => p.authorId), ...comments.map((c) => c.authorId)]);
    return NextResponse.json({ users, posts, comments, more: posts.length === 100 });
  }
  const term = (params.get('q') ?? '').trim().toLowerCase().slice(0, 60);
  if (!term) return NextResponse.json({ users: [], posts: [] });
  const tag = term.startsWith('#') ? term.slice(1) : null;
  const like = '%' + term.replace(/^@/, '').replace(/[\\%_]/g, (c) => '\\' + c) + '%';
  const posts = tag ? await postsWhere('$1 = any(p.tags)', [tag], 60) : await postsWhere('lower(p.body) like $1', [like], 60);
  const found = tag ? [] : await q(`select id from users where not suspended and (lower(handle) like $1 or lower(name) like $1) limit 20`, [like]);
  const users = await usersByIds([...found.map((r) => r.id as string), ...posts.map((p) => p.authorId)]);
  return NextResponse.json({ users, posts, matched: found.map((r) => r.id) });
}
