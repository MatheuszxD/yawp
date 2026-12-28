'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { rng } from '@/lib/utils';
import { LogoMark } from './ui';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[70] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2 lg:bottom-6" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id} layout onClick={() => dismiss(t.id)}
            initial={{ opacity: 0, y: 24, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            className={clsx('pointer-events-auto rounded-2xl px-4 py-3 text-left text-sm font-medium shadow-2xl',
              t.tone === 'reward' ? 'bg-yolk text-night' : t.tone === 'warn' ? 'bg-shout text-white' : 'border border-line bg-raised text-ink')}
          >
            {t.text}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Full-screen celebration for missions, level-ups, achievements and payouts. */
export function RewardBurst() {
  const burst = useStore((s) => s.burst);
  const clear = useStore((s) => s.clearBurst);
  useEffect(() => {
    if (!burst) return;
    const t = setTimeout(clear, 3600);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && clear();
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [burst, clear]);

  return (
    <AnimatePresence>
      {burst && (
        <motion.div key={burst.id} className="fixed inset-0 z-[90] grid place-items-center bg-bg/80 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={clear} role="dialog" aria-label={burst.title}>
          {[0, 1, 2, 3].map((i) => (
            <motion.span key={i} className="absolute h-40 w-40 rounded-full border-[3px] border-yolk" initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 7, opacity: 0 }} transition={{ duration: 1.8, delay: i * 0.22, ease: [0.2, 0.7, 0.2, 1] }} />
          ))}
          {Array.from({ length: 22 }, (_, i) => {
            const r = rng(i + 5);
            const angle = r() * Math.PI * 2;
            const dist = 160 + r() * 260;
            return (
              <motion.span
                key={'c' + i} className={clsx('absolute h-3 w-3 rounded-full', ['bg-yolk', 'bg-shout', 'bg-mint'][i % 3])}
                initial={{ x: 0, y: 0, scale: 0 }} animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: [0, 1.4, 0] }}
                transition={{ duration: 1.3 + r() * 0.6, ease: 'easeOut' }}
              />
            );
          })}
          <motion.div className="relative flex flex-col items-center gap-3 px-8 text-center" initial={{ scale: 0.6, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
            <LogoMark size={72} />
            <p className="font-display text-5xl font-extrabold sm:text-6xl">{burst.title}</p>
            <p className="max-w-sm text-dim">{burst.sub}</p>
            <p className="num rounded-full bg-yolk px-5 py-2 font-display text-xl font-bold text-night">{burst.amount}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  // Rendered at the top of the page so a transformed or filtered parent cannot trap the overlay.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[75] grid place-items-end bg-black/60 backdrop-blur-sm sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()}
            className="card max-h-[90vh] w-full overflow-y-auto rounded-b-none p-6 sm:max-w-md sm:rounded-3xl"
            initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">{title}</h2>
              <button className="btn-quiet !p-2" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
