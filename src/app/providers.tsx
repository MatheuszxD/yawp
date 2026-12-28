'use client';

import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { RewardBurst, Toasts } from '@/components/overlays';
import { SolanaProviders } from '@/components/wallet';

function ThemeSync() {
  const theme = useStore((s) => s.theme);
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SolanaProviders>
        <ThemeSync />
        {children}
        <Toasts />
        <RewardBurst />
      </SolanaProviders>
    </MotionConfig>
  );
}
