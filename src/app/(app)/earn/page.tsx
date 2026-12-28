'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import clsx from 'clsx';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Info, ShieldCheck, Trophy, Wallet } from 'lucide-react';
import { CountUp, Meter, PageHeader } from '@/components/ui';
import { WalletButton } from '@/components/wallet';
import { PAYOUTS_LIVE, REWARDS, TOKEN } from '@/lib/config';
import { levelFromXp, reputationMultiplier } from '@/lib/rewards';
import { useMe, useStore } from '@/lib/store';
import type { ActionKind } from '@/lib/types';
import { shortAddr, timeAgo } from '@/lib/utils';

const AXIS = '#8E84B8';
const tooltipStyle = { background: 'rgb(var(--raised))', border: '1px solid rgb(var(--line))', borderRadius: 14, color: 'rgb(var(--ink))', fontSize: 13 };

function Tile({ label, value, hint, i }: { label: string; value: number; hint: string; i: number }) {
  return (
    <motion.div className="card p-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
      <p className="text-sm text-dim">{label}</p>
      <p className="mt-1 whitespace-nowrap font-display text-3xl font-extrabold"><CountUp value={value} /> <span className="text-base text-dim">pts</span></p>
      <p className="mt-1 text-xs text-dim">{hint}</p>
    </motion.div>
  );
}

const CAPPED: ActionKind[] = ['post', 'comment', 'like', 'repost', 'engagement'];

export default function EarnPage() {
  const me = useMe();
  const earn = useStore((s) => s.earn);
  const members = useStore((s) => s.stats.members);
  if (!me || !earn) return null;

  const lv = levelFromXp(earn.xp);
  const mult = reputationMultiplier(me.reputation);
  const hasHistory = earn.series.some((d) => d.points > 0);

  return (
    <>
      <PageHeader title="Earn" sub="Points you have earned from real activity" />
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Tile i={0} label="Today" value={earn.today} hint="Resets at midnight UTC" />
          <Tile i={1} label="This week" value={earn.week} hint="Your share of the weekly pool is based on this" />
          <Tile i={2} label="All time" value={earn.total} hint="Every point since you joined" />
        </div>

        <div className="flex gap-3 rounded-2xl border border-dashed border-line p-4 text-sm text-dim">
          <Info size={18} className="mt-0.5 shrink-0 text-accent" />
          <p>
            {PAYOUTS_LIVE
              ? `Each week ${REWARDS.communitySharePct}% of the fees the project actually received is split by points. If no fees arrive, the pool is zero. Nothing is guaranteed.`
              : `Payouts are not open yet. They start after $${TOKEN.ticker} launches and the project begins receiving fees. Until then your points are recorded here, and no amount is promised or guaranteed.`}
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="card flex items-center gap-5 p-5">
            <div className="relative grid h-24 w-24 shrink-0 place-items-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="43" fill="none" strokeWidth="10" style={{ stroke: 'rgb(var(--raised))' }} />
                <motion.circle cx="50" cy="50" r="43" fill="none" stroke="#FFD60A" strokeWidth="10" strokeLinecap="round" pathLength={1} initial={{ strokeDasharray: '0 1' }} animate={{ strokeDasharray: `${lv.progress} 1` }} transition={{ duration: 1, ease: 'easeOut' }} />
              </svg>
              <span className="font-display text-3xl font-extrabold">{lv.level}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-dim">Level and experience</p>
              <p className="font-display text-2xl font-bold"><CountUp value={earn.xp} /> XP</p>
              <p className="text-sm text-dim">{lv.next - earn.xp} XP to level {lv.level + 1}</p>
            </div>
          </div>
          <Link href="/leaderboard" className="card flex items-center gap-5 p-5 transition hover:border-accent">
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-shout/15 text-shout"><Trophy size={36} /></span>
            <div>
              <p className="text-sm text-dim">Leaderboard position this week</p>
              <p className="font-display text-2xl font-bold">#{earn.rank} <span className="text-base font-normal text-dim">of {members.toLocaleString()}</span></p>
              <p className="text-sm text-dim">See the full leaderboard</p>
            </div>
          </Link>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-lg font-bold">Points per day, last 30 days</h2>
          {hasHistory ? (
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={earn.series} margin={{ left: -18, right: 6, top: 4 }}>
                  <defs>
                    <linearGradient id="pts" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFD60A" stopOpacity={0.55} /><stop offset="100%" stopColor="#FFD60A" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke={AXIS} strokeOpacity={0.15} vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} interval={6} />
                  <YAxis tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: AXIS }} />
                  <Area type="monotone" dataKey="points" name="Points" stroke="#FFD60A" strokeWidth={2.5} fill="url(#pts)" />
                  <Area type="monotone" dataKey="engagement" name="From engagement" stroke="#FF3D8B" strokeWidth={2} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-sm text-dim">Your chart starts with your first points. Post a yawp or check in on the Missions page.</p>}
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><ShieldCheck size={18} className="text-mint" /> Reputation and limits</h2>
            <p className="mb-4 text-sm text-dim">Reputation {me.reputation} of 100 means you earn points at {Math.round(mult * 100)}% of the full rate. Accounts under {REWARDS.minReputation} earn XP only.</p>
            <Meter value={me.reputation / 100} tone="mint" className="mb-5" />
            <ul className="space-y-3">
              {CAPPED.map((k) => {
                const rule = REWARDS.actions[k];
                const n = earn.counters[k];
                return (
                  <li key={k}>
                    <div className="mb-1 flex justify-between text-sm"><span>{rule.label}</span><span className="num text-dim">{Math.min(n, rule.dailyCap)} of {rule.dailyCap} today</span></div>
                    <Meter value={n / rule.dailyCap} tone={n >= rule.dailyCap ? 'shout' : 'yolk'} />
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-dim">Past the daily limit an action still works but earns nothing. No account can take more than {REWARDS.perUserEpochCapPct}% of a week’s pool.</p>
          </div>

          <div className="card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><Wallet size={18} /> Payout wallet</h2>
            <p className="mb-4 text-sm text-dim">Connect the Solana wallet where you want rewards sent once payouts open. Only your public address is stored.</p>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg p-4">
              <span className="text-sm text-dim">Connected wallet<span className="num block text-base text-ink">{earn.wallet ? shortAddr(earn.wallet) : 'None'}</span></span>
              <WalletButton />
            </div>
            <div className="rounded-2xl border border-dashed border-line p-4 text-sm text-dim">
              <p className="font-semibold text-ink">Balance and withdrawals: not open yet</p>
              <p className="mt-1">There is no balance to show because nothing has been paid out. This section turns on when on-chain payouts start, with a public record of every payment.</p>
            </div>
          </div>
        </div>

        <div className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-3.5 text-lg font-bold">Rewards history</h2>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
            {earn.ledger.length ? earn.ledger.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>{e.label}<span className="block text-xs text-dim">{timeAgo(e.createdAt)} ago</span></span>
                <span className={clsx('num shrink-0 text-right font-semibold', e.points === 0 && 'text-dim')}>{e.points > 0 ? `+${e.points} pts` : 'No points'}<span className="block text-xs font-normal text-dim">+{e.xp} XP</span></span>
              </li>
            )) : <li className="px-5 py-8 text-center text-dim">Post, comment or finish a mission and each reward is recorded here.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
