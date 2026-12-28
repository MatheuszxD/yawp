'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Crown } from 'lucide-react';
import { UserLine } from '@/components/social';
import { Avatar, PageHeader } from '@/components/ui';
import { MOCK_EPOCH } from '@/lib/config';
import { currentPoolSol, estimatePayout } from '@/lib/rewards';
import { useStore } from '@/lib/store';
import { sol } from '@/lib/utils';

const RANGES = ['This week', 'All time'] as const;

export default function LeaderboardPage() {
  const users = useStore((s) => s.users);
  const meId = useStore((s) => s.meId);
  const [range, setRange] = useState<(typeof RANGES)[number]>('This week');
  const rows = useMemo(() => {
    const k = range === 'This week' ? 1 : 11.4;
    return Object.values(users).map((u) => ({ u, pts: Math.round(u.points * (u.id === meId ? 1 : k)) })).sort((a, b) => b.pts - a.pts);
  }, [users, range, meId]);
  const pool = currentPoolSol();
  const podium = [rows[1], rows[0], rows[2]];
  const heights = ['h-24', 'h-32', 'h-20'];

  return (
    <>
      <PageHeader title="Leaderboard" sub="Ranked by points earned from real activity" right={<span className="mock">Mock data</span>} />
      <div className="flex gap-2 p-5 pb-0">
        {RANGES.map((r) => <button key={r} onClick={() => setRange(r)} className={range === r ? 'btn-primary' : 'btn-ghost'}>{r}</button>)}
      </div>

      <div className="flex items-end justify-center gap-3 px-5 pt-10 sm:gap-6">
        {podium.map((row, i) => row && (
          <Link key={row.u.id} href={`/u/${row.u.handle}`} className="flex w-28 flex-col items-center sm:w-36">
            {i === 1 && <motion.span animate={{ y: [0, -5, 0], rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 2.4 }} className="text-yolk"><Crown size={30} fill="currentColor" /></motion.span>}
            <Avatar seed={row.u.seed} name={row.u.name} src={row.u.avatar} size={i === 1 ? 76 : 58} ring={i === 1} />
            <span className="mt-2 w-full truncate text-center text-sm font-semibold">{row.u.name}</span>
            <span className="num text-xs text-dim">{row.pts.toLocaleString()} pts</span>
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: i * 0.12 }} className={clsx('mt-2 grid w-full origin-bottom place-items-center rounded-t-2xl font-display text-3xl font-extrabold', heights[i], i === 1 ? 'bg-yolk text-night' : 'bg-raised')}>
              {[2, 1, 3][i]}
            </motion.span>
          </Link>
        ))}
      </div>

      <ol className="border-t border-line">
        {rows.map((row, i) => (
          <motion.li key={row.u.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.03, 0.4) }}>
            <Link href={`/u/${row.u.handle}`} className={clsx('flex items-center gap-4 border-b border-line px-5 py-3.5 transition hover:bg-surface/60', row.u.id === meId && 'bg-yolk/10')}>
              <span className="num w-7 text-center font-display text-lg font-bold text-dim">{i + 1}</span>
              <Avatar seed={row.u.seed} name={row.u.name} src={row.u.avatar} size={40} />
              <span className="min-w-0 flex-1"><UserLine user={row.u} />{row.u.id === meId && <span className="text-xs text-accent">This is you</span>}</span>
              <span className="num text-right">
                <b>{row.pts.toLocaleString()}</b> <span className="text-sm text-dim">pts</span>
                {range === 'This week' && <span className="block text-xs text-mint">est. {sol(estimatePayout(row.pts, MOCK_EPOCH.totalPoints, pool), 4)} SOL</span>}
              </span>
            </Link>
          </motion.li>
        ))}
      </ol>
      <p className="p-5 text-xs text-dim">Estimates are based on fees received so far this week and change until the week closes. Accounts flagged as bots are removed before payouts.</p>
    </>
  );
}
