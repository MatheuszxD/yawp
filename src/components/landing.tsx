'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ChevronDown, Flame, Heart, MessageCircle, Repeat2 } from 'lucide-react';
import { REWARDS } from '@/lib/config';
import { MOCK_POSTS, MOCK_USERS } from '@/lib/mock';
import { estimatePayout, poolFor } from '@/lib/rewards';
import { compact } from '@/lib/utils';
import { Avatar, Meter } from './ui';

/** Sound rings that follow the pointer. The hero's one piece of ambient motion. */
export function SoundField() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rings: { x: number; y: number; r: number; hue: number }[] = [];
    let raf = 0, last = 0, w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const emit = (x: number, y: number) => { rings.push({ x, y, r: 6, hue: rings.length % 2 }); if (rings.length > 26) rings.shift(); };
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 130) return;
      last = now;
      const b = canvas.getBoundingClientRect();
      if (e.clientY < b.bottom) emit(e.clientX - b.left, e.clientY - b.top);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      rings = rings.filter((g) => g.r < 520);
      for (const g of rings) {
        g.r += 2.4;
        const a = Math.max(0, 1 - g.r / 520) * 0.5;
        ctx.strokeStyle = g.hue ? `rgba(255,61,139,${a})` : `rgba(255,214,10,${a})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    if (reduce) {
      [80, 180, 280, 380].forEach((r, i) => { ctx.strokeStyle = `rgba(255,214,10,${0.3 - i * 0.06})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w * 0.75, h * 0.4, r, 0, Math.PI * 2); ctx.stroke(); });
      return;
    }
    const auto = setInterval(() => emit(w * (0.55 + Math.random() * 0.4), h * (0.15 + Math.random() * 0.6)), 1500);
    emit(w * 0.72, h * 0.4);
    window.addEventListener('pointermove', move);
    window.addEventListener('resize', size);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); clearInterval(auto); window.removeEventListener('pointermove', move); window.removeEventListener('resize', size); };
  }, [reduce]);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

/** A working slice of the feed: liking a yawp really does move the points counter. */
export function HeroDemo() {
  const posts = MOCK_POSTS.filter((p) => !p.media).slice(0, 3);
  const [liked, setLiked] = useState<string[]>([]);
  const [points, setPoints] = useState(0);
  const [floaters, setFloaters] = useState<{ id: number; key: string }[]>([]);
  const like = (id: string) => {
    const on = liked.includes(id);
    setLiked(on ? liked.filter((x) => x !== id) : [...liked, id]);
    if (!on) {
      setPoints((p) => p + REWARDS.actions.like.points);
      const f = { id: Date.now(), key: id };
      setFloaters((fs) => [...fs, f]);
      setTimeout(() => setFloaters((fs) => fs.filter((x) => x.id !== f.id)), 900);
    }
  };
  return (
    <div className="relative mx-auto w-full max-w-md">
      <motion.div className="card relative overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)]" initial={{ rotate: 3, y: 40, opacity: 0 }} animate={{ rotate: 2, y: 0, opacity: 1 }} whileHover={{ rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.3 }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <span className="text-sm text-dim">Try it. Like a yawp.</span>
          <motion.span key={points} initial={{ scale: 1.35 }} animate={{ scale: 1 }} className="num rounded-full bg-yolk px-3 py-1 text-sm font-bold text-night">{points} pts</motion.span>
        </div>
        {posts.map((p) => {
          const u = MOCK_USERS.find((x) => x.id === p.authorId)!;
          const on = liked.includes(p.id);
          return (
            <div key={p.id} className="flex gap-3 border-b border-line p-4 last:border-0">
              <Avatar seed={u.seed} name={u.name} src={u.avatar} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm"><b>{u.name}</b> <span className="text-dim">@{u.handle}</span></p>
                <p className="mt-0.5 text-[.95rem] leading-snug">{p.text.replace(/\s#\w+/g, '')}</p>
                <div className="mt-2 flex items-center gap-5 text-sm text-dim">
                  <span className="flex items-center gap-1.5"><MessageCircle size={16} /><span className="num">{compact(p.comments)}</span></span>
                  <span className="flex items-center gap-1.5"><Repeat2 size={16} /><span className="num">{compact(p.reposts)}</span></span>
                  <button onClick={() => like(p.id)} aria-pressed={on} aria-label="Like" className={clsx('relative flex items-center gap-1.5 rounded-full px-2 py-1 transition', on ? 'text-shout' : 'hover:text-ink')}>
                    <motion.span whileTap={{ scale: 0.6 }} animate={on ? { scale: [1, 1.5, 1] } : {}}><Heart size={16} fill={on ? 'currentColor' : 'none'} /></motion.span>
                    <span className="num">{compact(p.likes + (on ? 1 : 0))}</span>
                    <AnimatePresence>
                      {floaters.filter((f) => f.key === p.id).map((f) => (
                        <motion.span key={f.id} className="num pointer-events-none absolute -top-2 left-6 whitespace-nowrap rounded-full bg-yolk px-2 py-0.5 text-xs font-bold text-night" initial={{ y: 0, opacity: 1 }} animate={{ y: -34, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.85 }}>+{REWARDS.actions.like.points} pt</motion.span>
                      ))}
                    </AnimatePresence>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </motion.div>
      <motion.div className="card absolute -bottom-8 -left-4 flex items-center gap-3 px-4 py-3 shadow-2xl sm:-left-10" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0, y: [0, -6, 0] }} transition={{ delay: 0.8, y: { repeat: Infinity, duration: 3.2 } }}>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-shout text-white"><Flame size={18} /></span>
        <span className="text-sm"><b>6-day streak</b><span className="block text-xs text-dim">One more for Full voice</span></span>
      </motion.div>
    </div>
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

const PREVIEWS = ['Earn', 'Missions', 'Messages'] as const;

/** Small working previews of three app screens. */
export function Previews() {
  const [tab, setTab] = useState<(typeof PREVIEWS)[number]>('Earn');
  const [claimed, setClaimed] = useState(false);
  return (
    <div className="card overflow-hidden">
      <div className="flex border-b border-line" role="tablist">
        {PREVIEWS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative flex-1 py-4 text-sm font-semibold', tab === t ? 'text-ink' : 'text-dim hover:text-ink')}>
            {t}{tab === t && <motion.span layoutId="preview-tab" className="absolute inset-x-[30%] bottom-0 h-1 rounded-full bg-yolk" />}
          </button>
        ))}
      </div>
      <div className="min-h-[19rem] p-6">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
            {tab === 'Earn' && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[['Available balance', '0.412 SOL'], ['This week, estimated', '0.036 SOL'], ['Level', '7'], ['Leaderboard position', '#48']].map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-bg p-4"><p className="text-sm text-dim">{l}</p><p className="num font-display text-2xl font-extrabold">{v}</p></div>
                ))}
                <div className="flex h-24 items-end gap-1.5 rounded-2xl bg-bg p-4 sm:col-span-2" aria-label="Sample bar chart of points per day">
                  {[30, 48, 40, 66, 58, 82, 74, 96, 70, 88, 100, 92].map((h, i) => <motion.span key={i} className="flex-1 rounded-t bg-yolk" initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: i * 0.04, type: 'spring', stiffness: 140, damping: 14 }} />)}
                </div>
              </div>
            )}
            {tab === 'Missions' && (
              <ul className="space-y-3">
                {[['Post one yawp', 1, false], ['Leave three comments', 0.66, false], ['Check in today', 1, true]].map(([title, v, button]) => (
                  <li key={title as string} className="flex items-center gap-4 rounded-2xl bg-bg p-4">
                    <div className="flex-1"><p className="font-semibold">{title}</p><Meter value={v as number} tone={v === 1 ? 'mint' : 'yolk'} className="mt-2" /></div>
                    {button ? <button className={claimed ? 'btn-ghost' : 'btn-primary'} onClick={() => setClaimed(true)} disabled={claimed}>{claimed ? 'Claimed' : 'Claim'}</button> : <span className="num text-sm text-dim">{v === 1 ? 'Done' : '2 of 3'}</span>}
                  </li>
                ))}
                <AnimatePresence>{claimed && <motion.p initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="num rounded-2xl bg-yolk p-4 text-center font-display text-xl font-extrabold text-night">+20 XP, streak started</motion.p>}</AnimatePresence>
              </ul>
            )}
            {tab === 'Messages' && (
              <div className="space-y-2">
                {[[false, 'Saw your explainer hit the top of #explainit'], [true, 'I know, my phone will not stop buzzing'], [false, 'That is what the points sound like']].map(([me, text], i) => (
                  <motion.div key={i} className={clsx('flex', me && 'justify-end')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.18 }}>
                    <p className={clsx('max-w-[80%] rounded-3xl px-4 py-2.5', me ? 'rounded-br-md bg-yolk text-night' : 'rounded-bl-md bg-raised')}>{text}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
