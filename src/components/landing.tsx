'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { Bell, Bookmark, Check, ChevronDown, Coins, Compass, Copy, Flame, Heart, Home, MessageCircle, Repeat2, Target } from 'lucide-react';
import { DAILY_MISSIONS } from '@/lib/gamification';
import { timeAgo } from '@/lib/utils';
import { REWARDS, TOKEN } from '@/lib/config';
import { estimatePayout, poolFor } from '@/lib/rewards';
import { useStore } from '@/lib/store';
import { Avatar, LogoMark, Meter } from './ui';

/** Dawn sky behind the hero: a colour gradient with soft generated clouds along the horizon. */
export function Sky() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #120a3d 0%, #2a1687 30%, #6a2fc4 55%, #d2477f 76%, #ff9a4a 90%, #ffd66b 100%)' }} />
      <div className="absolute left-1/2 top-[62%] h-[70vmin] w-[70vmin] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,214,10,.55), rgba(255,214,10,0) 65%)' }} />
      <svg className="absolute inset-x-0 bottom-0 h-[62%] w-full" preserveAspectRatio="none">
        <defs>
          <filter id="clouds" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.013" numOctaves="5" seed="11" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 .93  0 0 0 0 .9  2.6 0 0 0 -1.05" />
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
          <linearGradient id="cloudFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".55" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <mask id="cloudMask"><rect width="100%" height="100%" fill="url(#cloudFade)" /></mask>
        </defs>
        <rect width="100%" height="100%" filter="url(#clouds)" mask="url(#cloudMask)" />
      </svg>
    </div>
  );
}

/** The app's dark colours, fixed, so the phones look the same in light and dark mode. */
const APP_COLORS = { '--bg': '15 9 38', '--surface': '24 16 56', '--raised': '35 25 78', '--line': '54 42 108', '--ink': '242 238 255', '--dim': '164 154 204', '--accent': '255 214 10', '--shout': '255 61 139', '--mint': '61 242 192' } as React.CSSProperties;

function Phone({ children, className, tab }: { children: React.ReactNode; className?: string; tab: number }) {
  const icons = [Home, Compass, Coins, Bell, Target];
  return (
    <div style={APP_COLORS} className={clsx('relative w-[17rem] shrink-0 overflow-hidden rounded-[2.7rem] border-[7px] border-[#08060f] bg-bg text-ink shadow-[0_50px_90px_-25px_rgba(10,4,40,.75)] ring-1 ring-white/25', className)}>
      <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[11px] font-semibold"><span className="num">9:41</span><span className="absolute left-1/2 top-2.5 h-5 w-20 -translate-x-1/2 rounded-full bg-black" /><span className="flex items-center gap-1"><span className="h-2 w-3 rounded-[2px] bg-ink/80" /><span className="h-2.5 w-5 rounded-[3px] border border-ink/70 p-px"><span className="block h-full w-3/4 rounded-[1px] bg-ink/80" /></span></span></div>
      <div className="h-[29.5rem] overflow-hidden text-left">{children}</div>
      <div className="flex items-center justify-around border-t border-line bg-bg px-3 pb-4 pt-2">
        {icons.map((Icon, i) => <span key={i} className={clsx('grid h-8 w-8 place-items-center rounded-full', i === tab ? 'bg-yolk text-night' : 'text-dim')}><Icon size={15} /></span>)}
      </div>
    </div>
  );
}

/** Feed phone: the latest real yawps. Shows the app's own empty state until people post. */
function FeedScreen() {
  const users = useStore((s) => s.users);
  const posts = useStore((s) => s.posts).filter((p) => p.text && users[p.authorId]).slice(0, 3);
  return (
    <>
      <div className="flex items-center px-4 py-2"><LogoMark size={22} /></div>
      <div className="flex border-b border-line text-center text-[11px] font-semibold"><span className="flex-1 border-b-2 border-yolk py-2">For you</span><span className="flex-1 py-2 text-dim">Following</span></div>
      {posts.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-6 pt-16 text-center">
          <LogoMark size={40} />
          <p className="font-display text-base font-bold">It is quiet in here</p>
          <p className="text-[12px] text-dim">Nobody has posted yet. The first yawp is yours.</p>
        </div>
      )}
      {posts.map((p) => {
        const u = users[p.authorId];
        return (
          <div key={p.id} className="flex gap-2 border-b border-line px-3 py-3">
            <Avatar seed={u.seed} name={u.name} src={u.avatar} size={30} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px]"><b>{u.name}</b> <span className="text-dim">@{u.handle} {timeAgo(p.createdAt)}</span></p>
              <p className="mt-0.5 line-clamp-4 text-[12px] leading-snug">{p.text}</p>
              <div className="num mt-2 flex items-center gap-5 text-[11px] text-dim">
                <span className="flex items-center gap-1"><MessageCircle size={13} />{p.comments || ''}</span>
                <span className="flex items-center gap-1"><Repeat2 size={13} />{p.reposts || ''}</span>
                <span className="flex items-center gap-1"><Heart size={13} />{p.likes || ''}</span>
                <Bookmark size={13} />
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Earn phone: the actual point rules from the app's settings. */
function EarnScreen() {
  const rules = (['post', 'comment', 'engagement', 'repost', 'like', 'checkin'] as const).map((k) => REWARDS.actions[k]);
  return (
    <div className="space-y-2 p-3">
      <p className="px-1 pt-1 font-display text-base font-bold">How you earn</p>
      {rules.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5">
          <span className="min-w-0"><span className="block truncate text-[11px] font-semibold">{r.label}</span><span className="num block text-[10px] text-dim">up to {r.dailyCap} a day</span></span>
          <span className="num shrink-0 rounded-full bg-yolk px-2 py-0.5 text-[11px] font-bold text-night">+{r.points} pts</span>
        </div>
      ))}
      <p className="px-1 text-[10px] text-dim">Points decide your share of each week’s pool.</p>
    </div>
  );
}

/** Missions phone: the real daily missions and what each one pays. */
function MissionsScreen() {
  return (
    <div className="space-y-2 p-3">
      <p className="px-1 pt-1 font-display text-base font-bold">Daily missions</p>
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-yolk text-night"><Flame size={18} /></span>
        <span className="text-[11px]"><b className="block">Check in every day</b><span className="text-dim">Keep a streak going for achievements</span></span>
      </div>
      {DAILY_MISSIONS.map((m) => (
        <div key={m.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2.5">
          <span className="h-5 w-5 shrink-0 rounded-full border border-line" />
          <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">{m.title}</span>
          <span className="num shrink-0 text-[10px] text-dim">+{m.xp} XP</span>
        </div>
      ))}
    </div>
  );
}

/** Three phones showing the live feed, the point rules and the daily missions. */
export function HeroPhones() {
  return (
    <div className="relative mx-auto flex max-w-5xl items-end justify-center">
      <motion.div className="hidden translate-y-16 sm:block" initial={{ y: 140, opacity: 0 }} animate={{ y: 64, opacity: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.35 }}><Phone tab={2} className="scale-[.88]"><EarnScreen /></Phone></motion.div>
      <motion.div className="relative z-10" initial={{ y: 140, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.2 }}><Phone tab={0}><FeedScreen /></Phone></motion.div>
      <motion.div className="hidden translate-y-16 sm:block" initial={{ y: 140, opacity: 0 }} animate={{ y: 64, opacity: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.5 }}><Phone tab={4} className="scale-[.88]"><MissionsScreen /></Phone></motion.div>
    </div>
  );
}

/** Pick a handle right in the hero; it carries over to the sign-up form. */
export function HandleClaim() {
  const router = useRouter();
  const meId = useStore((s) => s.meId);
  const [handle, setHandle] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    if (meId) return router.push('/feed');
    const clean = handle.replace(/[^a-z0-9_]/gi, '').slice(0, 20);
    router.push(clean ? `/signup?handle=${encodeURIComponent(clean)}` : '/signup');
  };
  return (
    <form onSubmit={go} className="mx-auto flex w-full max-w-md items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_10px_40px_-10px_rgba(10,4,40,.6)]">
      <span className="text-[#6b648a]">@</span>
      <input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={20} placeholder="yourname" aria-label="Choose your handle" autoCapitalize="none" spellCheck={false}
        className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-[#1A1145] placeholder:text-[#9a93b4] focus:outline-none" />
      <button className="btn bg-yolk !px-6 !py-3 text-night hover:brightness-95">{meId ? 'Open app' : 'Claim it'}</button>
    </form>
  );
}

/** Contract address line under the hero. Shows the real address once it is configured. */
export function ContractLine() {
  const [copied, setCopied] = useState(false);
  const ca = TOKEN.contractAddress;
  if (!ca) return <p className="text-sm text-white/75">${TOKEN.ticker} contract address: published here at launch</p>;
  return (
    <button onClick={() => { void navigator.clipboard.writeText(ca).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); }} className="mx-auto flex max-w-full items-center gap-2 text-sm text-white/90 hover:text-white" aria-label="Copy the contract address">
      <b>CA</b><span className="num truncate">{ca}</span>{copied ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

function Slider({ label, value, min, max, step, onChange, display }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between"><span className="text-sm text-dim">{label}</span><span className="num font-display text-xl font-bold">{display}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-2 w-full cursor-pointer appearance-none rounded-full bg-raised accent-[#FFD60A]" />
    </label>
  );
}

/** The whole rewards model in three sliders. Uses the same functions as the real dashboard. */
export function PoolCalculator() {
  const [fees, setFees] = useState(400);
  const [share, setShare] = useState(REWARDS.communitySharePct);
  const [mine, setMine] = useState(0.05);
  const pool = poolFor(fees, share);
  const payout = estimatePayout(mine, 100, pool);
  const capped = mine >= REWARDS.perUserEpochCapPct;
  return (
    <div className="card grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
      <div className="space-y-7">
        <Slider label="Fees the project received this week" value={fees} min={0} max={1000} step={10} onChange={setFees} display={`${fees} SOL`} />
        <Slider label="Share that goes to the community" value={share} min={0} max={100} step={5} onChange={setShare} display={`${share}%`} />
        <Slider label="Your share of everyone’s points" value={mine} min={0.01} max={REWARDS.perUserEpochCapPct} step={0.01} onChange={setMine} display={`${mine.toFixed(2)}%`} />
      </div>
      <div className="flex flex-col justify-between gap-6 rounded-3xl bg-bg p-6">
        <div>
          <p className="text-sm text-dim">Community pool</p>
          <p className="num font-display text-4xl font-extrabold">{pool.toFixed(1)} SOL</p>
          <Meter value={share / 100} className="mt-3" />
        </div>
        <div>
          <p className="text-sm text-dim">You would receive</p>
          <motion.p key={payout.toFixed(3)} initial={{ scale: 1.06 }} animate={{ scale: 1 }} className="num font-display text-6xl font-extrabold text-accent">{payout.toFixed(3)} <span className="text-2xl">SOL</span></motion.p>
          <p className="mt-2 text-sm text-dim">
            {fees === 0 ? 'No fees received means an empty pool and no payouts that week.' : capped ? `${REWARDS.perUserEpochCapPct}% is the most one account can take from a week’s pool.` : 'An illustration, not a promise. Payouts depend on fees that actually arrive.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((it, i) => (
        <div key={it.q}>
          <button className="flex w-full items-center justify-between gap-6 py-5 text-left" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
            <span className="font-display text-xl font-bold sm:text-2xl">{it.q}</span>
            <motion.span animate={{ rotate: open === i ? 180 : 0 }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-raised"><ChevronDown size={18} /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <p className="max-w-2xl pb-6 text-dim">{it.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
