'use client';

import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { rng } from '@/lib/utils';
import type { Media } from '@/lib/types';
import { Pause, Play } from 'lucide-react';

export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok;
}

/** The mark: a Y whose arms are an open mouth, with sound leaving it. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="16" fill="#FFD60A" />
      <path d="M13 17 L24 30 L35 17 M24 30 V40" fill="none" stroke="#1A1145" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 10.5 q4.5 4 9 0" fill="none" stroke="rgb(255 61 139)" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M22 5.8 q2 1.6 4 0" fill="none" stroke="rgb(255 61 139)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display text-[1.55rem] font-extrabold leading-none tracking-tight">yawp</span>
    </span>
  );
}

export function Avatar({ seed, name, size = 44, ring, src }: { seed: number; name: string; size?: number; ring?: boolean; src?: string }) {
  const r = rng(seed);
  const h = Math.floor(r() * 360);
  const h2 = (h + 60 + Math.floor(r() * 120)) % 360;
  const rot = Math.floor(r() * 360);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }}
        className={clsx('shrink-0 rounded-full object-cover', ring && 'ring-2 ring-yolk ring-offset-2 ring-offset-bg')} />
    );
  }
  return (
    <span
      className={clsx('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold text-white', ring && 'ring-2 ring-yolk ring-offset-2 ring-offset-bg')}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `conic-gradient(from ${rot}deg, hsl(${h} 85% 58%), hsl(${h2} 90% 55%), hsl(${h} 85% 58%))` }}
      aria-hidden
    >
      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,.45)]">{name.slice(0, 1).toUpperCase()}</span>
    </span>
  );
}

const ART = ['#FFD60A', '#FF3D8B', '#3DF2C0', '#7C5CFF', '#F2EEFF'];

/** Deterministic generated artwork standing in for uploaded media in mock posts. */
export function GenArt({ seed, animated, className }: { seed: number; animated?: boolean; className?: string }) {
  const shapes = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 9 }, (_, i) => ({
      cx: r() * 400, cy: r() * 240, rad: 18 + r() * 90, color: ART[Math.floor(r() * ART.length)], ring: r() > 0.45, w: 4 + r() * 14, i,
    }));
  }, [seed]);
  const bg = useMemo(() => ['#1A1145', '#2A1470', '#3B0F52'][seed % 3], [seed]);
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className={clsx('h-full w-full', className)} role="img" aria-label="Generated demo artwork">
      <rect width="400" height="240" fill={bg} />
      {shapes.map((s) => (
        <circle
          key={s.i} cx={s.cx} cy={s.cy} r={s.rad}
          fill={s.ring ? 'none' : s.color} stroke={s.ring ? s.color : 'none'} strokeWidth={s.w} opacity={s.ring ? 0.9 : 0.85}
          style={animated ? { transformOrigin: `${s.cx}px ${s.cy}px`, animation: `wobble ${1.6 + (s.i % 4) * 0.5}s ease-in-out ${s.i * -0.3}s infinite, drift ${5 + s.i}s ease-in-out infinite` } : undefined}
        />
      ))}
    </svg>
  );
}

export function MediaView({ media }: { media: Media }) {
  const [playing, setPlaying] = useState(false);
  const frame = 'relative mt-3 aspect-[5/3] overflow-hidden rounded-2xl border border-line bg-raised';
  if (media.url) {
    return media.type === 'video'
      ? <div className={frame}><video src={media.url} controls className="h-full w-full object-cover" /></div>
      // eslint-disable-next-line @next/next/no-img-element
      : <div className={frame}><img src={media.url} alt="Attached by the author" className="h-full w-full object-cover" /></div>;
  }
  const seed = media.seed ?? 1;
  if (media.type === 'video') {
    return (
      <div className={frame}>
        <GenArt seed={seed} animated={playing} />
        <button onClick={(e) => { e.stopPropagation(); setPlaying((p) => !p); }} className="absolute inset-0 grid place-items-center" aria-label={playing ? 'Pause demo clip' : 'Play demo clip'}>
          <motion.span whileTap={{ scale: 0.85 }} className={clsx('grid h-14 w-14 place-items-center rounded-full bg-yolk text-night transition-opacity', playing && 'opacity-0 hover:opacity-100')}>
            {playing ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
          </motion.span>
        </button>
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">Demo clip</span>
        {playing && <motion.span className="absolute bottom-0 left-0 h-1 bg-yolk" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 12, ease: 'linear' }} onAnimationComplete={() => setPlaying(false)} />}
      </div>
    );
  }
  return (
    <div className={frame}>
      <GenArt seed={seed} animated={media.type === 'gif'} />
      {media.type === 'gif' && <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">GIF</span>}
    </div>
  );
}

export function CountUp({ value, decimals = 0, prefix = '', suffix = '', className }: { value: number; decimals?: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const prev = useRef(0);
  useEffect(() => {
    if (!ref.current || !inView) return;
    const fmt = (v: number) => prefix + v.toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    if (reduce) { ref.current.textContent = fmt(value); return; }
    const controls = animate(prev.current, value, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = fmt(v); } });
    prev.current = value;
    return () => controls.stop();
  }, [value, inView, decimals, prefix, suffix, reduce]);
  return <span ref={ref} className={clsx('num', className)}>{prefix}0{suffix}</span>;
}

/** Radiating rings, the brand's one recurring motion. */
export function Rings({ className, count = 3 }: { className?: string; count?: number }) {
  return (
    <span className={clsx('pointer-events-none absolute inset-0', className)} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="absolute inset-0 animate-ring rounded-full border-2 border-yolk" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
    </span>
  );
}

export function Loader({ label = 'Warming up' }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-bg" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-6">
        <div className="relative h-20 w-20">
          <Rings />
          <motion.div className="relative" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>
            <LogoMark size={80} />
          </motion.div>
        </div>
        <p className="text-sm text-dim">{label}</p>
      </div>
    </div>
  );
}

export function Meter({ value, tone = 'yolk', className }: { value: number; tone?: 'yolk' | 'mint' | 'shout'; className?: string }) {
  const color = { yolk: 'bg-yolk', mint: 'bg-mint', shout: 'bg-shout' }[tone];
  return (
    <div className={clsx('h-2 overflow-hidden rounded-full bg-raised', className)}>
      <motion.div className={clsx('h-full rounded-full', color)} initial={false} animate={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-line bg-bg/85 px-5 py-4 backdrop-blur-xl">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-bold">{title}</h1>
        {sub && <p className="truncate text-sm text-dim">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function Empty({ title, hint, action }: { title: string; hint: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <LogoMark size={44} className="opacity-60 grayscale" />
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="max-w-sm text-sm text-dim">{hint}</p>
      {action}
    </div>
  );
}
