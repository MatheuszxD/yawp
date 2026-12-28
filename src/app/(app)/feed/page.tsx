'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { ArrowUp, Check, X } from 'lucide-react';
import { Composer, PostCard, useVisiblePosts } from '@/components/social';
import { Empty } from '@/components/ui';
import { useStore } from '@/lib/store';

const TABS = ['For you', 'Following'] as const;

/** First-run checklist. Each step ticks itself off from real activity. */
function GetStarted() {
  const earn = useStore((s) => s.earn);
  const following = useStore((s) => s.following.length);
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(localStorage.getItem('yawp-started') === 'done'); } catch { setHidden(false); } }, []);
  if (hidden || !earn) return null;
  const steps = [
    { done: earn.ledger.some((e) => e.kind === 'post'), label: 'Post your first yawp', hint: 'Use the box above. 20 points.' },
    { done: following > 0, label: 'Follow someone', hint: 'Their yawps fill your Following tab.', href: '/explore' },
    { done: earn.checkedInToday || earn.streak > 0, label: 'Check in to start a streak', hint: 'One tap a day on the Missions page.', href: '/missions' },
    { done: !!earn.wallet, label: 'Link a Solana wallet', hint: 'So future payouts have somewhere to go.', href: '/settings' },
  ];
  const left = steps.filter((s) => !s.done).length;
  const dismiss = () => { try { localStorage.setItem('yawp-started', 'done'); } catch { /* private mode */ } setHidden(true); };
  if (left === 0) return null;
  return (
    <section className="border-b border-line bg-surface/60 p-5" aria-label="Get started">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Get started <span className="num text-sm font-normal text-dim">{steps.length - left} of {steps.length} done</span></h2>
        <button className="btn-quiet !p-1.5" onClick={dismiss} aria-label="Hide the get started list"><X size={16} /></button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {steps.map((s) => {
          const body = (
            <>
              <span className={clsx('grid h-6 w-6 shrink-0 place-items-center rounded-full border', s.done ? 'border-mint bg-mint text-night' : 'border-line')}>{s.done && <Check size={14} />}</span>
              <span className="min-w-0"><span className={clsx('block text-sm font-semibold', s.done && 'text-dim line-through')}>{s.label}</span><span className="block truncate text-xs text-dim">{s.hint}</span></span>
            </>
          );
          return <li key={s.label}>{s.href && !s.done ? <Link href={s.href} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-accent">{body}</Link> : <div className="flex items-center gap-3 rounded-2xl border border-line p-3">{body}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

export default function FeedPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('For you');
  const posts = useVisiblePosts();
  const following = useStore((s) => s.following);
  const meId = useStore((s) => s.meId);
  // Yawps that arrive while you are reading wait behind a button, so the feed never jumps under you.
  const [cutoff, setCutoff] = useState(() => Date.now());
  const inTab = tab === 'For you' ? posts : posts.filter((p) => following.includes(p.authorId) || p.authorId === meId);
  const shown = inTab.filter((p) => p.createdAt <= cutoff || p.authorId === meId);
  const waiting = inTab.length - shown.length;
  const merge = useStore((s) => s.merge);
  const [more, setMore] = useState<'idle' | 'loading' | 'done'>('idle');
  const oldest = posts.length ? posts[posts.length - 1].createdAt : 0;
  const loadOlder = async () => {
    setMore('loading');
    const d = await fetch(`/api/search?before=${oldest}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (d) merge(d);
    setMore(d && d.more ? 'idle' : 'done');
  };
  const reveal = () => { setCutoff(Date.now()); window.scrollTo({ top: 0, behavior: 'smooth' }); };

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
      <AnimatePresence>
        {waiting > 0 && (
          <motion.div className="sticky top-14 z-10 flex h-0 justify-center" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <button onClick={reveal} className="btn-primary mt-3 h-9 !py-0 shadow-xl"><ArrowUp size={15} /> Show {waiting} new {waiting === 1 ? 'yawp' : 'yawps'}</button>
          </motion.div>
        )}
      </AnimatePresence>
      <Composer />
      <GetStarted />
      {shown.length === 0 && (tab === 'Following'
        ? <Empty title="Nobody you follow has posted yet" hint="Follow a few people from Explore and their yawps will show up here." action={<Link href="/explore" className="btn-primary">Find people</Link>} />
        : <Empty title="It is quiet in here" hint="Nobody has posted yet. The first yawp is yours." />)}
      <AnimatePresence initial={false}>
        {shown.map((p) => (
          <motion.div key={p.id} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
            <PostCard post={p} />
          </motion.div>
        ))}
      </AnimatePresence>
      {tab === 'For you' && posts.length >= 150 && more !== 'done' && (
        <div className="flex justify-center p-6"><button className="btn-ghost" disabled={more === 'loading'} onClick={loadOlder}>{more === 'loading' ? 'Loading' : 'Load older yawps'}</button></div>
      )}
    </>
  );
}
