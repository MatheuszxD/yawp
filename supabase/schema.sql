-- Yawp: starting schema for Supabase (PostgreSQL).
-- Run in the SQL editor. Row Level Security is on for every table.

create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null,
  bio text default '',
  avatar_seed int default 1,
  banner_seed int default 1,
  wallet_address text unique,           -- public key only. Never store seed phrases or private keys.
  xp int not null default 0,
  reputation int not null default 50 check (reputation between 0 and 100),
  streak int not null default 0,
  last_check_in date,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  media jsonb,                          -- { type: 'image' | 'video' | 'gif', url }
  tags text[] not null default '{}',
  like_count int not null default 0,
  repost_count int not null default 0,
  comment_count int not null default 0,
  spam_score int not null default 0,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index posts_created_idx on posts (created_at desc);
create index posts_tags_idx on posts using gin (tags);

create table comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts on delete cascade,
  author_id uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table likes     (user_id uuid references profiles on delete cascade, post_id uuid references posts on delete cascade, created_at timestamptz default now(), primary key (user_id, post_id));
create table reposts   (user_id uuid references profiles on delete cascade, post_id uuid references posts on delete cascade, created_at timestamptz default now(), primary key (user_id, post_id));
create table bookmarks (user_id uuid references profiles on delete cascade, post_id uuid references posts on delete cascade, created_at timestamptz default now(), primary key (user_id, post_id));
create table follows   (follower_id uuid references profiles on delete cascade, followee_id uuid references profiles on delete cascade, created_at timestamptz default now(), primary key (follower_id, followee_id), check (follower_id <> followee_id));
create table mutes     (user_id uuid references profiles on delete cascade, muted_id uuid references profiles on delete cascade, primary key (user_id, muted_id));

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  type text not null check (type in ('like','comment','repost','follow','reward','system')),
  actor_id uuid references profiles on delete set null,
  post_id uuid references posts on delete cascade,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table conversations (id uuid primary key default gen_random_uuid(), user_a uuid not null references profiles, user_b uuid not null references profiles, created_at timestamptz default now(), unique (user_a, user_b));
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid not null default auth.uid() references profiles,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Rewards ------------------------------------------------------------------

-- One row per epoch. fees_received_lamports is filled from on-chain data, never estimated.
create table epochs (
  number int primary key,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  fees_received_lamports bigint not null default 0,
  community_share_pct numeric not null check (community_share_pct between 0 and 100),
  pool_lamports bigint generated always as ((fees_received_lamports * community_share_pct / 100)::bigint) stored,
  fee_source_tx text[],                 -- signatures proving the fees were received
  closed boolean not null default false
);

-- Append-only log of every point grant. Written only by award_points().
create table point_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade,
  epoch int not null references epochs,
  kind text not null,
  points int not null,
  xp int not null,
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index point_events_user_day on point_events (user_id, kind, created_at);

create table payouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles,
  epoch int not null references epochs,
  points int not null,
  amount_lamports bigint not null,
  created_at timestamptz not null default now(),
  unique (user_id, epoch)
);

create table withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles,
  amount_lamports bigint not null check (amount_lamports > 0),
  destination text not null,
  status text not null default 'requested' check (status in ('requested','sent','failed')),
  tx_signature text,
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references profiles,
  target_type text not null check (target_type in ('post','user')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

-- Daily caps live in the database so a modified client cannot exceed them.
create or replace function award_points(p_kind text, p_ref uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_points int; v_xp int; v_cap int; v_today int; v_rep int; v_epoch int;
begin
  select case p_kind when 'post' then 20 when 'comment' then 8 when 'like' then 1 when 'repost' then 3 when 'checkin' then 10 else 0 end,
         case p_kind when 'post' then 25 when 'comment' then 10 when 'like' then 2 when 'repost' then 5 when 'checkin' then 20 else 0 end,
         case p_kind when 'post' then 8  when 'comment' then 20 when 'like' then 50 when 'repost' then 15 when 'checkin' then 1 else 0 end
    into v_points, v_xp, v_cap;
  if v_cap = 0 then return; end if;

  select count(*) into v_today from point_events where user_id = v_user and kind = p_kind and created_at >= date_trunc('day', now());
  if v_today >= v_cap then return; end if;

  select reputation into v_rep from profiles where id = v_user and not is_suspended and created_at < now() - interval '3 days';
  if v_rep is null or v_rep < 30 then v_points := 0; end if;

  select number into v_epoch from epochs where not closed order by number desc limit 1;
  if v_epoch is null then return; end if;

  insert into point_events (user_id, epoch, kind, points, xp, ref_id) values (v_user, v_epoch, p_kind, v_points, v_xp, p_ref);
  update profiles set xp = xp + v_xp where id = v_user;
end $$;

-- Row Level Security -------------------------------------------------------

alter table profiles enable row level security;
alter table posts enable row level security;
alter table comments enable row level security;
alter table likes enable row level security;
alter table reposts enable row level security;
alter table bookmarks enable row level security;
alter table follows enable row level security;
alter table mutes enable row level security;
alter table notifications enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table epochs enable row level security;
alter table point_events enable row level security;
alter table payouts enable row level security;
alter table withdrawals enable row level security;
alter table reports enable row level security;

create policy "profiles are public" on profiles for select using (true);
create policy "edit own profile" on profiles for update using (auth.uid() = id);
create policy "visible posts are public" on posts for select using (not is_hidden or author_id = auth.uid());
create policy "write own posts" on posts for insert with check (author_id = auth.uid());
create policy "delete own posts" on posts for delete using (author_id = auth.uid());
create policy "comments are public" on comments for select using (true);
create policy "write own comments" on comments for insert with check (author_id = auth.uid());
create policy "likes are public" on likes for select using (true);
create policy "manage own likes" on likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reposts are public" on reposts for select using (true);
create policy "manage own reposts" on reposts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own bookmarks" on bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "follows are public" on follows for select using (true);
create policy "manage own follows" on follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy "own mutes" on mutes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark own notifications" on notifications for update using (user_id = auth.uid());
create policy "own conversations" on conversations for select using (auth.uid() in (user_a, user_b));
create policy "read own messages" on messages for select using (exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b)));
create policy "send own messages" on messages for insert with check (sender_id = auth.uid() and exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.user_a, c.user_b)));
-- Payment records are readable by everyone: that is the transparency promise.
create policy "epochs are public" on epochs for select using (true);
create policy "payouts are public" on payouts for select using (true);
create policy "own point events" on point_events for select using (user_id = auth.uid());
create policy "own withdrawals" on withdrawals for select using (user_id = auth.uid());
create policy "request own withdrawal" on withdrawals for insert with check (user_id = auth.uid());
create policy "file reports" on reports for insert with check (reporter_id = auth.uid());
create policy "see own reports" on reports for select using (reporter_id = auth.uid());

alter publication supabase_realtime add table notifications, messages;
