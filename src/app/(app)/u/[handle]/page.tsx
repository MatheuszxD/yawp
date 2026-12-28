'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { BadgeCheck, CalendarDays, Mail, ShieldCheck } from 'lucide-react';
import { BadgePill, FollowButton, PostCard } from '@/components/social';
import { Avatar, CountUp, Empty, GenArt } from '@/components/ui';
import { useStore } from '@/lib/store';

const TABS = ['Yawps', 'Media', 'Likes'] as const;

export default function ProfilePage() {
  const { handle } = useParams<{ handle: string }>();
  const user = useStore((s) => Object.values(s.users).find((u) => u.handle === handle));
  const posts = useStore((s) => s.posts);
  const liked = useStore((s) => s.liked);
  const meId = useStore((s) => s.meId);
  const myFollowing = useStore((s) => s.following.length);
  const merge = useStore((s) => s.merge);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Yawps');
  const [looked, setLooked] = useState(false);

  // Loads the full profile and its yawps, which may be older than the recent feed window.
  useEffect(() => {
    setLooked(false);
    fetch(`/api/user/${encodeURIComponent(handle)}`).then((r) => (r.ok ? r.json() : null)).then((d) => d && merge(d)).catch(() => {}).finally(() => setLooked(true));
  }, [handle, merge]);

  if (!user && !looked) return <p className="p-10 text-center text-dim">Loading</p>;

  if (!user) return <Empty title={`@${handle} is not on Yawp`} hint="Check the handle, or find them through search." action={<Link href="/explore" className="btn-primary">Search</Link>} />;
  const isMe = user.id === meId;
  const mine = posts.filter((p) => p.authorId === user.id);
  const shown = tab === 'Yawps' ? mine : tab === 'Media' ? mine.filter((p) => p.media) : isMe ? posts.filter((p) => liked.includes(p.id)) : [];

  return (
    <>
      <div className="relative h-40 overflow-hidden sm:h-52"><GenArt seed={user.banner} /></div>
      <div className="relative px-5 pb-5">
        <div className="flex items-end justify-between">
          <motion.div className="-mt-12 rounded-full ring-4 ring-bg" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
            <Avatar seed={user.seed} name={user.name} src={user.avatar} size={96} />
          </motion.div>
          <div className="flex gap-2 pt-3">
            {isMe ? <Link href="/settings" className="btn-ghost">Edit profile</Link> : (
              <>
                <Link href={`/messages?u=${user.handle}`} className="btn-ghost !px-3" aria-label={`Message ${user.name}`}><Mail size={16} /></Link>
                <FollowButton userId={user.id} />
              </>
            )}
          </div>
        </div>
        <h1 className="mt-3 flex items-center gap-2 text-2xl font-extrabold">{user.name}{user.verified && <BadgeCheck size={20} className="text-accent" aria-label="Verified" />}</h1>
        <p className="text-dim">@{user.handle}</p>
        <p className="mt-3 max-w-xl">{user.bio}</p>
        <div className="mt-3 flex flex-wrap gap-2">{user.badges.map((b) => <BadgePill key={b} id={b} />)}</div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span><b className="num"><CountUp value={isMe ? Math.max(myFollowing, 0) : user.following} /></b> <span className="text-dim">following</span></span>
          <span><b className="num"><CountUp value={user.followers} /></b> <span className="text-dim">followers</span></span>
          <span><b className="num">Level {user.level}</b></span>
          <span className="flex items-center gap-1 text-dim"><ShieldCheck size={15} className="text-mint" /> Reputation <b className="num text-ink">{user.reputation}</b></span>
          <span className="flex items-center gap-1 text-dim"><CalendarDays size={15} /> Joined {new Date(user.joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        </div>
      </div>
      <div className="flex border-y border-line" role="tablist">
        {TABS.filter((t) => t !== 'Likes' || isMe).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative flex-1 py-3.5 text-sm font-semibold', tab === t ? 'text-ink' : 'text-dim hover:text-ink')}>
            {t}{tab === t && <motion.span layoutId="profile-tab" className="absolute inset-x-[35%] bottom-0 h-1 rounded-full bg-yolk" />}
          </button>
        ))}
      </div>
      {shown.length === 0
        ? <Empty title={isMe ? 'Nothing here yet' : `${user.name} has nothing here yet`} hint={isMe ? 'Your first yawp starts your tally for this week.' : 'Check back later.'} />
        : shown.map((p) => <PostCard key={p.id} post={p} />)}
    </>
  );
}
