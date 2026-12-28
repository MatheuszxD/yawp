/**
 * Database schema. Applied automatically the first time the server connects to an empty database,
 * and safe to run again. Statements are separated by a semicolon at the end of a line.
 */
export const SCHEMA = `
-- Yawp database schema (PostgreSQL, hosted on Neon).
-- Safe to run more than once. All access goes through the Next.js server, never from the browser.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  handle text not null,
  name text not null,
  bio text not null default '',
  email text,
  pass_hash text,                         -- scrypt. Null means the account cannot log in.
  seed int not null default 1,
  banner int not null default 1,
  avatar text,                            -- small data URL or null
  wallet text,                            -- public address only. Never a seed phrase or private key.
  xp int not null default 0,
  reputation int not null default 50 check (reputation between 0 and 100),
  streak int not null default 0,
  last_check_in date,
  badges text[] not null default '{newcomer}',
  achievements text[] not null default '{}',
  verified boolean not null default false,
  suspended boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists users_handle_key on users (lower(handle));
create unique index if not exists users_email_key on users (lower(email)) where email is not null;

create unique index if not exists users_wallet_key on users (wallet) where wallet is not null;

-- One-time messages for wallets to sign (log in, sign up, link).
create table if not exists wallet_nonces (
  nonce text primary key,
  address text not null,
  purpose text not null,
  message text not null,
  expires_at timestamptz not null
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists auth_log (
  id bigserial primary key,
  kind text not null,                     -- 'signup' or 'login_fail'
  key text not null,                      -- hashed IP or lowercased email
  created_at timestamptz not null default now()
);
create index if not exists auth_log_idx on auth_log (kind, key, created_at);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users on delete cascade,
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users on delete cascade,
  body text not null check (char_length(body) <= 500),
  media_id uuid references media on delete set null,
  media_type text check (media_type in ('image','video','gif')),
  tags text[] not null default '{}',
  spam_score int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on posts (created_at desc);
create index if not exists posts_author_idx on posts (author_id, created_at desc);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts on delete cascade,
  author_id uuid not null references users on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on comments (post_id, created_at);

create table if not exists likes     (user_id uuid not null references users on delete cascade, post_id uuid not null references posts on delete cascade, created_at timestamptz not null default now(), primary key (user_id, post_id));
create table if not exists reposts   (user_id uuid not null references users on delete cascade, post_id uuid not null references posts on delete cascade, created_at timestamptz not null default now(), primary key (user_id, post_id));
create table if not exists bookmarks (user_id uuid not null references users on delete cascade, post_id uuid not null references posts on delete cascade, created_at timestamptz not null default now(), primary key (user_id, post_id));
create index if not exists likes_post_idx on likes (post_id);
create index if not exists reposts_post_idx on reposts (post_id);

create table if not exists follows (follower_id uuid not null references users on delete cascade, followee_id uuid not null references users on delete cascade, created_at timestamptz not null default now(), primary key (follower_id, followee_id), check (follower_id <> followee_id));
create index if not exists follows_followee_idx on follows (followee_id);
create table if not exists mutes (user_id uuid not null references users on delete cascade, muted_id uuid not null references users on delete cascade, primary key (user_id, muted_id));

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  type text not null check (type in ('like','comment','repost','follow','reward','system')),
  actor_id uuid references users on delete cascade,
  post_id uuid references posts on delete cascade,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references users on delete cascade,
  recipient_id uuid not null references users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on messages (sender_id, recipient_id, created_at);
create index if not exists messages_recipient_idx on messages (recipient_id, created_at);

-- Append-only record of every point and XP grant. Written only by the server.
create table if not exists point_events (
  id bigserial primary key,
  user_id uuid not null references users on delete cascade,
  kind text not null,
  label text not null,
  points int not null default 0,
  xp int not null default 0,
  ref text,                               -- dedupe key, e.g. the liked post id
  created_at timestamptz not null default now()
);
create index if not exists point_events_user_idx on point_events (user_id, created_at desc);
create index if not exists point_events_time_idx on point_events (created_at);
create unique index if not exists point_events_ref_key on point_events (user_id, kind, ref) where ref is not null;

create table if not exists mission_claims (user_id uuid not null references users on delete cascade, day date not null, mission_id text not null, primary key (user_id, day, mission_id));

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users on delete cascade,
  target_type text not null check (target_type in ('post','user')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

-- Official account and its first posts.
insert into users (id, handle, name, bio, seed, banner, verified, badges, reputation)
values ('00000000-0000-4000-8000-000000000001', 'yawp', 'Yawp', 'The official account. Product news and how things work.', 7, 21, true, '{og}', 100)
on conflict do nothing;

insert into posts (id, author_id, body, tags, created_at) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'Welcome to Yawp. Post, reply and show up, and you earn points every day. Points decide your share of the community pool once payouts open. #welcome', '{welcome}', now() - interval '3 minutes'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'How points work: 20 for a yawp, 8 for a comment worth reading, 4 when someone engages with you. Every action has a daily limit, so quality beats volume. #howitworks', '{howitworks}', now() - interval '2 minutes'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'Yawp will never ask for your seed phrase or private key. Not in a popup, not in a message, not ever. Report anyone who does. #staysafe', '{staysafe}', now() - interval '1 minute')
on conflict do nothing;
`;

export const STATEMENTS = SCHEMA.split(/;\s*\n/).map((s) => s.replace(/^\s*--.*$/gm, '').trim()).filter(Boolean);
