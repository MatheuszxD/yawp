'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import clsx from 'clsx';
import { Composer, PostCard, useVisiblePosts } from '@/components/social';
import { Empty } from '@/components/ui';
import { useStore } from '@/lib/store';

const TABS = ['For you', 'Following'] as const;

export default function FeedPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('For you');
  const posts = useVisiblePosts();
  const following = useStore((s) => s.following);
  const meId = useStore((s) => s.meId);
  const shown = tab === 'For you' ? posts : posts.filter((p) => following.includes(p.authorId) || p.authorId === meId);

  return (
    <>
      <div className="sticky top-0 z-20 flex border-b border-line bg-bg/85 backdrop-blur-xl" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative flex-1 py-4 text-sm font-semibold transition-colors', tab === t ? 'text-ink' : 'text-dim hover:text-ink')}>
            {t}
            {tab === t && <motion.span layoutId="feed-tab" className="absolute inset-x-[30%] bottom-0 h-1 rounded-full bg-yolk" />}
          </button>
        ))}
      </div>
      <Composer />
      {shown.length === 0 && <Empty title="Nobody you follow has posted yet" hint="Follow a few people from Explore and their yawps will show up here." />}
      <AnimatePresence initial={false}>
        {shown.map((p) => (
          <motion.div key={p.id} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
            <PostCard post={p} />
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
}
