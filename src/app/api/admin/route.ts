import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/server/auth';
import { one, q } from '@/lib/server/db';
import type { AdminData } from '@/lib/types';

export const dynamic = 'force-dynamic';

const TS = (col: string) => `(extract(epoch from ${col}) * 1000)::float8`;

/** Moderation data. Admins only; everyone else gets a 404 so the route does not advertise itself. */
export async function GET() {
  const me = await currentUserId();
  if (!me || !(await one(`select 1 as x from users where id = $1 and is_admin`, [me]))) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const [reports, members, hidden] = await Promise.all([
    q(`select r.id, r.reason, r.status, r.target_type, r.target_id, ${TS('r.created_at')} as ts, ru.handle as reporter,
              p.body, p.hidden, p.author_id, pa.handle as author, tu.handle as target_handle, tu.suspended as target_suspended
       from reports r
       join users ru on ru.id = r.reporter_id
       left join posts p on r.target_type = 'post' and p.id = r.target_id
       left join users pa on pa.id = p.author_id
       left join users tu on r.target_type = 'user' and tu.id = r.target_id
       order by (r.status = 'open') desc, r.created_at desc limit 200`),
    q(`select u.id, u.handle, u.name, u.suspended, u.verified, u.is_admin, ${TS('u.created_at')} as ts,
              (select count(*) from posts where author_id = u.id)::int as posts
       from users u order by u.created_at desc limit 300`),
    q(`select p.id, p.body, u.handle as author from posts p join users u on u.id = p.author_id where p.hidden order by p.created_at desc limit 100`),
  ]);
  const data: AdminData = {
    reports: reports.map((r) => ({
      id: r.id, reason: r.reason, status: r.status, createdAt: Number(r.ts), reporter: r.reporter, targetType: r.target_type, targetId: r.target_id,
      post: r.body != null ? { text: r.body, author: r.author, authorId: r.author_id, hidden: !!r.hidden } : undefined,
      user: r.target_handle ? { handle: r.target_handle, suspended: !!r.target_suspended } : undefined,
    })),
    members: members.map((m) => ({ id: m.id, handle: m.handle, name: m.name, suspended: !!m.suspended, verified: !!m.verified, isAdmin: !!m.is_admin, createdAt: Number(m.ts), posts: Number(m.posts) })),
    hidden: hidden.map((h) => ({ id: h.id, text: h.body, author: h.author })),
  };
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}
