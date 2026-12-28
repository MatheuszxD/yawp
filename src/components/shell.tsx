'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Bell, Bookmark, Coins, Compass, Home, Mail, Menu, Moon, PenLine, Search, Settings, ShieldAlert, Sun, Target, Trophy, User as UserIcon, CircleDollarSign, X } from 'lucide-react';
import { PAYOUTS_LIVE, REWARDS, TOKEN } from '@/lib/config';
import { levelFromXp } from '@/lib/rewards';
import { useMe, useStore } from '@/lib/store';
import { compact } from '@/lib/utils';
import { Modal } from './overlays';
import { Composer, FollowButton } from './social';
import { Avatar, CountUp, Empty, Loader, Logo, LogoMark, Meter } from './ui';
import { WalletButton } from './wallet';

const PUBLIC = ['/token', '/leaderboard'];

const NAV = [
  { href: '/feed', label: 'Home', icon: Home },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/messages', label: 'Messages', icon: Mail },
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { href: '/earn', label: 'Earn', icon: Coins },
  { href: '/missions', label: 'Missions', icon: Target },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/token', label: `$${TOKEN.ticker}`, icon: CircleDollarSign },
];

export function ThemeToggle() {
  const stored = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const theme = stored;
  return (
    <button className="btn-quiet !p-2.5" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      <motion.span key={theme} initial={{ rotate: -90, scale: 0.4, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </motion.span>
    </button>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const me = useMe();
  const unread = useStore((s) => s.notifications.filter((n) => !n.read).length);
  const unreadDm = useStore((s) => s.conversations.reduce((a, c) => a + c.unread, 0));
  const isAdmin = useStore((s) => s.isAdmin);
  const items = [...NAV, ...(isAdmin ? [{ href: '/admin', label: 'Moderation', icon: ShieldAlert }] : []), ...(me ? [{ href: `/u/${me.handle}`, label: 'Profile', icon: UserIcon }, { href: '/settings', label: 'Settings', icon: Settings }] : [])];
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path === href || (href !== '/feed' && path.startsWith(href));
        const badge = href === '/notifications' ? unread : href === '/messages' ? unreadDm : 0;
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
            className={clsx('group relative flex items-center gap-4 rounded-full px-4 py-2.5 text-[1.05rem] transition-colors', active ? 'font-bold text-ink' : 'text-dim hover:text-ink')}>
            {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-raised" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
            <span className="relative">
              <Icon size={21} strokeWidth={active ? 2.6 : 2} className="transition-transform group-hover:-rotate-6 group-hover:scale-110" />
              {badge > 0 && <span className="num absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-shout px-1 text-[10px] font-bold text-white">{badge}</span>}
            </span>
            <span className="relative">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MeChip() {
  const me = useMe();
  const xp = useStore((s) => s.earn?.xp ?? 0);
  if (!me) return <Link href="/signup" className="btn-primary w-full">Join Yawp</Link>;
  const lv = levelFromXp(xp);
  return (
    <Link href="/earn" className="card flex items-center gap-3 p-3 transition hover:border-accent">
      <Avatar seed={me.seed} name={me.name} src={me.avatar} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2 text-sm">
          <span className="truncate font-semibold">{me.name}</span>
          <span className="num shrink-0 text-xs text-dim">Level {lv.level}</span>
        </span>
        <Meter value={lv.progress} className="mt-1.5" />
      </span>
    </Link>
  );
}

function RightRail() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const meId = useStore((s) => s.meId);
  const following = useStore((s) => s.following);
  const users = useStore((s) => s.users);
  const trends = useStore((s) => s.trends);
  const week = useStore((s) => s.earn?.week ?? 0);
  const suggestions = Object.values(users).filter((u) => !following.includes(u.id) && u.id !== meId).sort((a, b) => b.followers - a.followers).slice(0, 3);
  return (
    <aside className="sticky top-0 hidden h-screen w-[21.5rem] shrink-0 flex-col gap-4 overflow-y-auto px-5 py-4 xl:flex">
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/explore?q=${encodeURIComponent(q.trim())}`); }} className="relative" role="search">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
        <input className="input !rounded-full !pl-11" placeholder="Search people, yawps and tags" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      </form>

      <Link href={meId ? '/earn' : '/token'} className="card relative block overflow-hidden p-5 transition hover:border-accent">
        <span className="absolute -right-10 -top-10 h-32 w-32 animate-drift rounded-full bg-yolk/20 blur-2xl" />
        <span className="text-sm text-dim">{meId ? 'Your points this week' : 'Community rewards'}</span>
        {meId && <span className="mt-1 block font-display text-4xl font-extrabold"><CountUp value={week} /> <span className="text-lg text-dim">pts</span></span>}
        <span className="mt-1 block text-sm text-dim">
          {PAYOUTS_LIVE
            ? `${REWARDS.communitySharePct}% of the fees the project receives each week is shared by points.`
            : `Points are counting now. Payouts open after $${TOKEN.ticker} launches and fees start arriving.`}
        </span>
      </Link>

      {trends.length > 0 && (
        <section className="card p-2">
          <h2 className="px-3 pb-1 pt-3 text-lg font-bold">Trending</h2>
          {trends.slice(0, 5).map((t) => (
            <Link key={t.tag} href={`/explore?q=${encodeURIComponent('#' + t.tag)}`} className="flex items-baseline justify-between rounded-2xl px-3 py-2 transition hover:bg-raised">
              <span className="font-semibold">#{t.tag}</span>
              <span className="num text-xs text-dim">{compact(t.posts)} {t.posts === 1 ? 'yawp' : 'yawps'}</span>
            </Link>
          ))}
        </section>
      )}

      {suggestions.length > 0 && (
        <section className="card p-2">
          <h2 className="px-3 pb-1 pt-3 text-lg font-bold">Worth hearing</h2>
          {suggestions.map((u) => (
            <Link key={u.id} href={`/u/${u.handle}`} className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-raised">
              <Avatar seed={u.seed} name={u.name} src={u.avatar} size={38} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{u.name}</span><span className="block truncate text-xs text-dim">@{u.handle}</span></span>
              <FollowButton userId={u.id} small />
            </Link>
          ))}
        </section>
      )}
      <p className="px-3 text-xs text-dim">Rewards depend on fees the project actually receives and are never guaranteed.</p>
    </aside>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const ready = useStore((s) => s.ready);
  const loadError = useStore((s) => s.loadError);
  const path = usePathname();
  const router = useRouter();
  const meId = useStore((s) => s.meId);
  const [drawer, setDrawer] = useState(false);
  const [compose, setCompose] = useState(false);
  const isPublic = PUBLIC.some((p) => path.startsWith(p));
  const unread = useStore((s) => s.notifications.filter((n) => !n.read).length + s.conversations.reduce((a, c) => a + c.unread, 0));
  useEffect(() => { document.title = unread > 0 ? `(${unread}) Yawp` : 'Yawp'; }, [unread, path]);

  useEffect(() => {
    if (ready && !loadError && !meId && !isPublic) router.replace('/login');
  }, [ready, loadError, meId, isPublic, router]);

  if (!ready) return <Loader />;
  if (loadError) return <div className="grid min-h-screen place-items-center"><Empty title="Yawp could not load" hint={loadError} action={<button className="btn-primary" onClick={() => location.reload()}>Reload</button>} /></div>;
  if (!meId && !isPublic) return <Loader />;

  const bottom = [NAV[0], NAV[1], NAV[5], NAV[2], NAV[6]];

  return (
    <div className="mx-auto flex min-h-screen max-w-[82rem]">
      <aside className="sticky top-0 hidden h-screen w-[17rem] shrink-0 flex-col gap-4 px-4 py-5 lg:flex">
        <Link href="/feed" className="px-3" aria-label="Yawp home"><Logo /></Link>
        <div className="mt-2 flex-1 overflow-y-auto"><NavLinks /></div>
        {meId && <button className="btn-primary !py-3.5 text-base" onClick={() => setCompose(true)}><PenLine size={18} /> Post a yawp</button>}
        <MeChip />
        <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><WalletButton full /></div><ThemeToggle /></div>
      </aside>

      <div className="min-w-0 flex-1 border-line pb-20 lg:border-x lg:pb-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <Link href="/feed" aria-label="Yawp home"><Logo size={28} /></Link>
          <div className="flex items-center"><ThemeToggle /><button className="btn-quiet !p-2.5" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={20} /></button></div>
        </div>
        {children}
      </div>

      <RightRail />

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-line bg-bg/90 py-2 backdrop-blur-xl lg:hidden" aria-label="Quick">
        {bottom.map(({ href, label, icon: Icon }) => {
          const active = path.startsWith(href);
          return (
            <Link key={href} href={href} aria-label={label} aria-current={active ? 'page' : undefined} className={clsx('grid h-11 w-11 place-items-center rounded-full transition', active ? 'bg-yolk text-night' : 'text-dim')}>
              <Icon size={20} />
            </Link>
          );
        })}
      </nav>
      {meId && (
        <motion.button whileTap={{ scale: 0.88 }} onClick={() => setCompose(true)} className="fixed bottom-20 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-yolk text-night shadow-[0_6px_0_rgb(var(--shout))] lg:hidden" aria-label="Post a yawp">
          <PenLine size={22} />
        </motion.button>
      )}

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
            <motion.div className="flex h-full w-[19rem] max-w-[86vw] flex-col gap-4 overflow-y-auto border-r border-line bg-bg p-5" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between"><LogoMark size={34} /><button className="btn-quiet !p-2" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20} /></button></div>
              <NavLinks onNavigate={() => setDrawer(false)} />
              <MeChip />
              <WalletButton full />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={compose} onClose={() => setCompose(false)} title="New yawp">
        <div className="-mx-6 -mb-6"><Composer autoFocus onDone={() => setCompose(false)} /></div>
      </Modal>
    </div>
  );
}
