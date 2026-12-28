'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { Bell, Bookmark, Check, ChevronDown, Coins, Compass, Copy, Flame, Heart, Home, MessageCircle, Repeat2, Target } from 'lucide-react';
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

const SAMPLE = [
  { name: 'Kofi Mensah', handle: 'ledgerlad', avatar: '/avatars/kofi.jpg', text: 'A fee is a toll. The question worth asking is who collects it and whether the road gets repaired.', time: '2m' },
  { name: 'Dayo Okonkwo', handle: 'okonkwo', avatar: '/avatars/dayo.jpg', text: 'Liquidity is soup stock. Nobody orders it, nothing tastes right without it, and you only notice when the pot is empty.', time: '9m' },
  { name: 'Yawp', handle: 'yawp', avatar: '', text: 'How points work: 20 for a yawp, 8 for a comment worth reading, 4 when someone engages with you.', time: '1h' },
];

function FeedScreen() {
  const [liked, setLiked] = useState<number[]>([]);
  return (
    <>
      <div className="flex items-center justify-between px-4 py-2"><LogoMark size={22} /><span className="num rounded-full bg-yolk px-2 py-0.5 text-[10px] font-bold text-night">{liked.length * REWARDS.actions.like.points} pts</span></div>
      <div className="flex border-b border-line text-center text-[11px] font-semibold"><span className="flex-1 border-b-2 border-yolk py-2">For you</span><span className="flex-1 py-2 text-dim">Following</span></div>
      {SAMPLE.map((p, i) => {
        const on = liked.includes(i);
        return (
          <div key={p.handle} className="flex gap-2 border-b border-line px-3 py-3">
            {p.avatar ? <Avatar seed={1} name={p.name} src={p.avatar} size={30} /> : <LogoMark size={30} />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px]"><b>{p.name}</b> <span className="text-dim">@{p.handle} {p.time}</span></p>
              <p className="mt-0.5 text-[12px] leading-snug">{p.text}</p>
              <div className="mt-2 flex items-center gap-5 text-dim">
                <MessageCircle size={13} /><Repeat2 size={13} />
                <button aria-label="Like this sample yawp" aria-pressed={on} onClick={() => setLiked(on ? liked.filter((x) => x !== i) : [...liked, i])} className={clsx('flex items-center gap-1 text-[11px]', on && 'text-shout')}>
                  <motion.span whileTap={{ scale: 0.6 }} animate={on ? { scale: [1, 1.5, 1] } : {}}><Heart size={13} fill={on ? 'currentColor' : 'none'} /></motion.span>{on ? 1 : ''}
                </button>
                <Bookmark size={13} />
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function EarnScreen() {
  return (
    <div className="space-y-2.5 p-3">
      <p className="px-1 pt-1 font-display text-base font-bold">Earn</p>
      <div className="grid grid-cols-2 gap-2">
        {[['Today', '86'], ['This week', '412']].map(([l, v]) => <div key={l} className="rounded-2xl border border-line bg-surface p-3"><p className="text-[10px] text-dim">{l}</p><p className="num font-display text-xl font-extrabold">{v} <span className="text-[10px] text-dim">pts</span></p></div>)}
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
        <span className="relative grid h-12 w-12 place-items-center"><svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="#23194E" strokeWidth="12" /><circle cx="50" cy="50" r="42" fill="none" stroke="#FFD60A" strokeWidth="12" strokeLinecap="round" pathLength={1} strokeDasharray="0.62 1" /></svg><b className="font-display">7</b></span>
        <span><span className="block text-[10px] text-dim">Level and experience</span><b className="num font-display text-sm">4,580 XP</b></span>
      </div>
      <div className="rounded-2xl border border-line bg-surface p-3">
        <p className="mb-2 text-[10px] text-dim">Points per day</p>
        <div className="flex h-20 items-end gap-1">{[30, 48, 40, 66, 58, 82, 74, 96, 70, 88, 100, 92].map((h, i) => <span key={i} className="flex-1 rounded-t bg-yolk" style={{ height: `${h}%` }} />)}</div>
      </div>
      <div className="rounded-2xl border border-line bg-surface p-3"><div className="mb-1.5 flex justify-between text-[10px]"><span>Yawps today</span><span className="num text-dim">3 of 8</span></div><Meter value={3 / 8} /></div>
    </div>
  );
}

function MissionsScreen() {
  return (
    <div className="space-y-2.5 p-3">
      <p className="px-1 pt-1 font-display text-base font-bold">Missions</p>
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-yolk text-night"><Flame size={20} /></span>
        <span><b className="num font-display text-xl">6</b> <span className="text-xs">day streak</span><span className="mt-1 flex gap-1">{Array.from({ length: 7 }, (_, i) => <span key={i} className={clsx('h-1 w-4 rounded-full', i < 6 ? 'bg-yolk' : 'bg-raised')} />)}</span></span>
      </div>
      {[['Check in today', 1], ['Post one yawp', 1], ['Leave three comments', 0.66], ['Like five yawps', 0.4]].map(([t, v]) => (
        <div key={t as string} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface p-3">
          <span className={clsx('grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold', v === 1 ? 'bg-mint text-night' : 'bg-raised')}>{v === 1 ? <Check size={13} /> : `${Math.round((v as number) * 100)}%`}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-semibold">{t}</span><Meter value={v as number} tone={v === 1 ? 'mint' : 'yolk'} className="mt-1.5 !h-1" /></span>
        </div>
      ))}
    </div>
  );
}

/** Three phones showing the feed, the earnings screen and missions. The feed one is interactive. */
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
