'use client';

import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { RewardBurst, Toasts } from '@/components/overlays';
import { SolanaProviders } from '@/components/wallet';

function ThemeSync() {
  const theme = useStore((s) => s.theme);
  useEffect(() => {
    try { if (localStorage.getItem('yawp-theme') === 'light') useStore.setState({ theme: 'light' }); } catch { /* private mode */ }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);
  return null;
}

/** Loads state once, then refreshes it while the tab is visible so feeds, messages and notifications stay current. */
function LiveSync() {
  const load = useStore((s) => s.load);
  useEffect(() => {
    void load();
    const tick = () => { if (document.visibilityState === 'visible') void load(); };
    const timer = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [load]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SolanaProviders>
        <ThemeSync />
        <LiveSync />
        {children}
        <Toasts />
        <RewardBurst />
      </SolanaProviders>
    </MotionConfig>
  );
}
