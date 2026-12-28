import { levelFromXp } from '../rewards';
import type { ActionKind, AppState, Comment, Conversation, Earn, Notification, Post, RewardEvent, User } from '../types';
import { IN, ids, one, q, type Row } from './db';

const TS = (col: string) => `(extract(epoch from ${col}) * 1000)::float8`;

const USER_SQL = `
  select u.id, u.handle, u.name, u.bio, u.seed, u.banner, u.avatar, u.xp, u.reputation, u.badges, u.verified,
    ${TS('u.created_at')} as joined,
    (select count(*) from follows f where f.followee_id = u.id)::int as followers,
    (select count(*) from follows f where f.follower_id = u.id)::int as following,
    coalesce((select sum(e.points) from point_events e where e.user_id = u.id and e.created_at >= date_trunc('week', now())), 0)::int as points
  from users u`;

const POST_SQL = `
  select p.id, p.author_id, p.body, p.media_id, p.media_type, p.tags, ${TS('p.created_at')} as ts,
    (select count(*) from likes l where l.post_id = p.id)::int as likes,
    (select count(*) from reposts r where r.post_id = p.id)::int as reposts,
    (select count(*) from comments c join users cu on cu.id = c.author_id where c.post_id = p.id and not cu.suspended)::int as comments
  from posts p join users au on au.id = p.author_id`;

export const mapUser = (r: Row): User => ({
  id: r.id, handle: r.handle, name: r.name, bio: r.bio, seed: r.seed, banner: r.banner, avatar: r.avatar ?? undefined,
  level: levelFromXp(Number(r.xp)).level, reputation: r.reputation, followers: Number(r.followers), following: Number(r.following),
  badges: r.badges ?? [], joined: new Date(Number(r.joined)).toISOString(), verified: !!r.verified, points: Number(r.points),
});

export const mapPost = (r: Row): Post => ({
  id: r.id, authorId: r.author_id, text: r.body, createdAt: Number(r.ts), tags: r.tags ?? [],
  media: r.media_id ? { type: r.media_type ?? 'image', url: `/api/media/${r.media_id}` } : undefined,
  likes: Number(r.likes), reposts: Number(r.reposts), comments: Number(r.comments),
});

const mapComment = (r: Row): Comment => ({ id: r.id, postId: r.post_id, authorId: r.author_id, text: r.body, createdAt: Number(r.ts) });

export async function usersByIds(list: Iterable<string>) {
  const json = ids(list);
  if (json === '[]') return [];
  return (await q(`${USER_SQL} where u.id::text in ${IN(1)}`, [json])).map(mapUser);
}

export async function commentsFor(postIds: string[]) {
  if (!postIds.length) return [];
  return (await q(
    `select c.id, c.post_id, c.author_id, c.body, ${TS('c.created_at')} as ts from comments c join users cu on cu.id = c.author_id
     where not cu.suspended and c.post_id::text in ${IN(1)} order by c.created_at asc limit 800`, [ids(postIds)],
  )).map(mapComment);
}

export const postsWhere = async (where: string, params: unknown[], limit = 150) =>
  (await q(`${POST_SQL} where not p.hidden and not au.suspended and ${where} order by p.created_at desc limit ${limit}`, params)).map(mapPost);

const KINDS: ActionKind[] = ['post', 'comment', 'like', 'repost', 'checkin', 'engagement'];

async function earnFor(uid: string): Promise<Earn> {
  const [u, sums, counters, claims, ledger, series, rank] = await Promise.all([
    one(`select xp, streak, wallet, achievements, (pass_hash is not null) as has_password, (last_check_in = (now() at time zone 'utc')::date) as checked from users where id = $1`, [uid]),
    one(`select
           coalesce(sum(points) filter (where created_at >= date_trunc('day', now())), 0)::int as today,
           coalesce(sum(points) filter (where created_at >= date_trunc('week', now())), 0)::int as week,
           coalesce(sum(points), 0)::int as total
         from point_events where user_id = $1`, [uid]),
    q(`select kind, count(*)::int as n from point_events where user_id = $1 and created_at >= date_trunc('day', now()) group by kind`, [uid]),
    q(`select mission_id from mission_claims where user_id = $1 and day = (now() at time zone 'utc')::date`, [uid]),
    q(`select id, kind, label, points, xp, ${TS('created_at')} as ts from point_events where user_id = $1 order by id desc limit 100`, [uid]),
    q(`select to_char((created_at at time zone 'utc')::date, 'YYYY-MM-DD') as d,
              sum(points)::int as points, coalesce(sum(points) filter (where kind = 'engagement'), 0)::int as engagement
       from point_events where user_id = $1 and created_at >= now() - interval '30 days' group by 1`, [uid]),
    one(`with w as (select user_id, sum(points) as s from point_events where created_at >= date_trunc('week', now()) group by user_id)
         select (select count(*) from w where s > coalesce((select s from w where user_id = $1), 0))::int + 1 as rank`, [uid]),
  ]);
  const byDay = new Map(series.map((r) => [r.d as string, r]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400_000);
    const row = byDay.get(d.toISOString().slice(0, 10));
    return { day: d.toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }), points: Number(row?.points ?? 0), engagement: Number(row?.engagement ?? 0) };
  });
  const count = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<ActionKind, number>;
  counters.forEach((r) => { if (r.kind in count) count[r.kind as ActionKind] = Number(r.n); });
  return {
    xp: Number(u?.xp ?? 0), today: Number(sums?.today ?? 0), week: Number(sums?.week ?? 0), total: Number(sums?.total ?? 0),
    streak: Number(u?.streak ?? 0), checkedInToday: !!u?.checked, counters: count,
    claimed: claims.map((c) => c.mission_id), achievements: u?.achievements ?? [],
    ledger: ledger.map((e): RewardEvent => ({ id: String(e.id), kind: e.kind, label: e.label, points: Number(e.points), xp: Number(e.xp), createdAt: Number(e.ts) })),
    series: days, rank: Number(rank?.rank ?? 1), wallet: u?.wallet ?? null, hasPassword: !!u?.has_password,
  };
}

type Shared = [Post[], Row[], Row[], Row[], Row | undefined, Row[]];
let shared: { at: number; data: Promise<Shared> } | null = null;
/** Call after any write so the next read is fresh on this server instance. */
export const bustShared = () => { shared = null; };

/** The part of the state that is the same for everyone. Cached for a few seconds to keep database load flat as traffic grows. */
function sharedState(): Promise<Shared> {
  if (shared && Date.now() - shared.at < 4000) return shared.data;
  const board = (since: string) => q(
    `select e.user_id, sum(e.points)::int as pts from point_events e join users u on u.id = e.user_id and not u.suspended ${since} group by e.user_id having sum(e.points) > 0 order by pts desc limit 50`,
  );
  const data = Promise.all([
    postsWhere('true', []),
    q(`select tag, count(*)::int as n from posts p join users au on au.id = p.author_id, unnest(p.tags) as tag where p.created_at > now() - interval '7 days' and not p.hidden and not au.suspended group by tag order by n desc, tag limit 8`),
    board(`where e.created_at >= date_trunc('week', now())`),
    board(''),
    one(`select (select count(*) from users where not suspended)::int as members, (select count(*) from posts where not hidden)::int as posts, coalesce((select sum(points) from point_events), 0)::int as points`),
    q(`select id from users where not suspended order by created_at desc limit 12`),
  ]) as Promise<Shared>;
  shared = { at: Date.now(), data };
  data.catch(() => { shared = null; });
  return data;
}

/** Builds the full client state. With no user it returns the public view only. */
export async function getState(uid: string | null): Promise<AppState> {
  const [recent, trends, week, all, stats, newest] = await sharedState();

  let posts = recent;
  let mine = { liked: [] as string[], reposted: [] as string[], bookmarked: [] as string[], following: [] as string[], muted: [] as string[] };
  let notifications: Notification[] = [];
  let conversations: Conversation[] = [];
  let earn: Earn | null = null;
  let isAdmin = false;
  const userIds = new Set<string>([...week, ...all].map((r) => r.user_id as string).concat(newest.map((r) => r.id)));

  if (uid) {
    const col = async (sql: string) => (await q(sql, [uid])).map((r) => r.id as string);
    const [liked, reposted, bookmarked, following, muted, notes, msgs, e] = await Promise.all([
      col(`select post_id as id from likes where user_id = $1 order by created_at desc limit 3000`),
      col(`select post_id as id from reposts where user_id = $1 order by created_at desc limit 3000`),
      col(`select post_id as id from bookmarks where user_id = $1 order by created_at desc limit 500`),
      col(`select followee_id as id from follows where follower_id = $1`),
      col(`select muted_id as id from mutes where user_id = $1`),
      q(`select id, type, actor_id, post_id, body, read, ${TS('created_at')} as ts from notifications where user_id = $1 order by created_at desc limit 60`, [uid]),
      q(`select id, sender_id, recipient_id, body, read, ${TS('created_at')} as ts from messages where sender_id = $1 or recipient_id = $1 order by created_at desc limit 500`, [uid]),
      earnFor(uid),
    ]);
    mine = { liked, reposted, bookmarked, following, muted };
    isAdmin = !!(await one(`select 1 as x from users where id = $1 and is_admin`, [uid]));
    earn = e;
    notifications = notes.map((n) => ({ id: n.id, type: n.type, actorId: n.actor_id ?? undefined, postId: n.post_id ?? undefined, text: n.body, createdAt: Number(n.ts), read: !!n.read }));

    const byOther = new Map<string, Conversation>();
    for (const m of msgs.reverse()) {
      const other = m.sender_id === uid ? m.recipient_id : m.sender_id;
      const c: Conversation = byOther.get(other) ?? { id: other, userId: other, messages: [], unread: 0 };
      c.messages.push({ id: m.id, fromMe: m.sender_id === uid, text: m.body, createdAt: Number(m.ts) });
      if (m.sender_id !== uid && !m.read) c.unread += 1;
      byOther.set(other, c);
    }
    conversations = Array.from(byOther.values()).sort((a, b) => b.messages[b.messages.length - 1].createdAt - a.messages[a.messages.length - 1].createdAt);

    // Bookmarked and own posts must be present even if they have scrolled out of the recent window.
    const have = new Set(posts.map((p) => p.id));
    const missing = bookmarked.filter((id) => !have.has(id));
    const extra = await postsWhere(`(p.author_id = $1 or p.id::text in ${IN(2)})`, [uid, ids(missing)], 300);
    posts = posts.concat(extra.filter((p) => !have.has(p.id)));

    userIds.add(uid);
    following.forEach((id) => userIds.add(id));
    muted.forEach((id) => userIds.add(id));
    notifications.forEach((n) => n.actorId && userIds.add(n.actorId));
    conversations.forEach((c) => userIds.add(c.userId));
  }

  const comments = await commentsFor(posts.map((p) => p.id));
  posts.forEach((p) => userIds.add(p.authorId));
  comments.forEach((c) => userIds.add(c.authorId));

  return {
    meId: uid, isAdmin, users: await usersByIds(userIds), posts, comments, ...mine, notifications, conversations,
    trends: trends.map((t) => ({ tag: t.tag, posts: Number(t.n) })),
    leaderboard: { week: week.map((r) => ({ userId: r.user_id, pts: Number(r.pts) })), all: all.map((r) => ({ userId: r.user_id, pts: Number(r.pts) })) },
    stats: { members: Number(stats?.members ?? 0), posts: Number(stats?.posts ?? 0), pointsAwarded: Number(stats?.points ?? 0) },
    earn,
  };
}
