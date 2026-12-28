import { NextResponse } from 'next/server';
import { commentsFor, postsWhere, usersByIds } from '@/lib/server/core';
import { one } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** A profile and its posts, for people who are not in the recent feed window. */
export async function GET(_: Request, { params }: { params: { handle: string } }) {
  const row = await one(`select id from users where lower(handle) = lower($1) and not suspended`, [params.handle]);
  if (!row) return NextResponse.json({ users: [], posts: [], comments: [] }, { status: 404 });
  const posts = await postsWhere('p.author_id = $1', [row.id], 100);
  const comments = await commentsFor(posts.map((p) => p.id));
  const users = await usersByIds([row.id, ...comments.map((c) => c.authorId)]);
  return NextResponse.json({ users, posts, comments });
}
