'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import clsx from 'clsx';
import { Coins, Heart, Megaphone, MessageCircle, Repeat2, UserPlus } from 'lucide-react';
import { Avatar, Empty, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';
import type { NotificationType } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

const ICON: Record<NotificationType, { icon: React.ReactNode; tone: string }> = {
  like: { icon: <Heart size={14} fill="currentColor" />, tone: 'bg-shout text-white' },
  repost: { icon: <Repeat2 size={14} />, tone: 'bg-mint text-night' },
  comment: { icon: <MessageCircle size={14} />, tone: 'bg-accent text-bg' },
  follow: { icon: <UserPlus size={14} />, tone: 'bg-accent text-bg' },
  reward: { icon: <Coins size={14} />, tone: 'bg-yolk text-night' },
  system: { icon: <Megaphone size={14} />, tone: 'bg-raised text-ink' },
};

export default function NotificationsPage() {
  const items = useStore((s) => s.notifications);
  const users = useStore((s) => s.users);
  const act = useStore((s) => s.act);
  const markAllRead = () => { useStore.setState((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })); void act('readNotifications'); };
  const unread = items.filter((n) => !n.read).length;

  return (
    <>
      <PageHeader title="Notifications" sub={unread ? `${unread} new` : 'You are all caught up'} right={unread > 0 && <button className="btn-ghost" onClick={markAllRead}>Mark all as read</button>} />
      {items.length === 0 && <Empty title="Quiet so far" hint="Post something and replies, likes and rewards will land here as they happen." />}
      <AnimatePresence initial={false}>
        {items.map((n) => {
          const actor = n.actorId ? users[n.actorId] : null;
          const href = n.postId ? `/post/${n.postId}` : actor ? `/u/${actor.handle}` : n.type === 'reward' ? '/earn' : '/missions';
          return (
            <motion.div key={n.id} layout initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }}>
              <Link href={href} className={clsx('flex items-center gap-3 border-b border-line px-5 py-4 transition hover:bg-surface/60', !n.read && 'bg-yolk/[.06]')}>
                <span className="relative">
                  {actor ? <Avatar seed={actor.seed} name={actor.name} src={actor.avatar} /> : <span className="grid h-11 w-11 place-items-center rounded-full bg-raised"><Megaphone size={18} /></span>}
                  <span className={clsx('absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full ring-2 ring-bg', ICON[n.type].tone)}>{ICON[n.type].icon}</span>
                </span>
                <span className="min-w-0 flex-1 text-[.95rem]">{actor && <b>{actor.name} </b>}{n.text}</span>
                <span className="text-sm text-dim">{timeAgo(n.createdAt)}</span>
                {!n.read && <span className="h-2.5 w-2.5 rounded-full bg-yolk" aria-label="Unread" />}
              </Link>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </>
  );
}
