'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownToLine, Info, ShieldCheck, Trophy } from 'lucide-react';
import { CountUp, Meter, PageHeader } from '@/components/ui';
import { WalletButton } from '@/components/wallet';
import { MOCK_EPOCH, REWARDS } from '@/lib/config';
import { MOCK_SERIES, MOCK_USERS } from '@/lib/mock';
import { currentPoolSol, estimatePayout, levelFromXp, reputationMultiplier, solPerPoint } from '@/lib/rewards';
import { todaysCounters, useMe, useStore } from '@/lib/store';
import type { ActionKind } from '@/lib/types';
import { shortAddr, sol, timeAgo } from '@/lib/utils';

const AXIS = '#8E84B8';
const tooltipStyle = { background: 'rgb(var(--raised))', border: '1px solid rgb(var(--line))', borderRadius: 14, color: 'rgb(var(--ink))', fontSize: 13 };

function Tile({ label, children, hint, i }: { label: string; children: React.ReactNode; hint?: string; i: number }) {
  return (
    <motion.div className="card p-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
      <p className="text-sm text-dim">{label}</p>
      <p className="mt-1 whitespace-nowrap font-display text-2xl font-extrabold xl:text-[1.7rem]">{children}</p>
      {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
    </motion.div>
  );
}

const HISTORY = ['Rewards', 'Payouts', 'Withdrawals'] as const;
const CAPPED: ActionKind[] = ['post', 'comment', 'like', 'repost', 'engagement'];

export default function EarnPage() {
  const me = useMe();
  const { points, xp, balance, ledger, payouts, withdrawals, wallet } = useStore();
  const counters = todaysCounters(useStore((s) => s.counters));
  const withdraw = useStore((s) => s.withdraw);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof HISTORY)[number]>('Rewards');

  const lv = levelFromXp(xp);
  const rate = solPerPoint();
  const pool = currentPoolSol();
  const weekEstimate = estimatePayout(points, MOCK_EPOCH.totalPoints, pool);
  const total = payouts.reduce((a, p) => a + p.amountSol, 0);
  const rank = useMemo(() => [...MOCK_USERS.map((u) => u.points), points].sort((a, b) => b - a).indexOf(points) + 1, [points]);
  const series = useMemo(() => MOCK_SERIES.map((d, i) => (i === MOCK_SERIES.length - 1 ? { ...d, day: 'Today', points: counters.points } : d)), [counters.points]);
  const payoutBars = useMemo(() => [...payouts].reverse().map((p) => ({ week: 'Wk ' + p.epoch, sol: p.amountSol })), [payouts]);
  if (!me) return null;
  const mult = reputationMultiplier(me.reputation);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = withdraw(Number(amount));
    setError(err);
    if (!err) setAmount('');
  };

  return (
    <>
      <PageHeader title="Earn" sub={`Week ${MOCK_EPOCH.number} closes in ${MOCK_EPOCH.endsInHours} hours`} right={<span className="mock">Mock data</span>} />
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile i={0} label="Available balance" hint="Credited from closed weeks"><CountUp value={balance} decimals={3} /> <span className="text-base text-dim">SOL</span></Tile>
          <Tile i={1} label="Today" hint={`${counters.points} points so far, estimated`}><CountUp value={counters.points * rate} decimals={4} /> <span className="text-base text-dim">SOL</span></Tile>
          <Tile i={2} label="This week" hint={`${points} points, estimated`}><CountUp value={weekEstimate} decimals={4} /> <span className="text-base text-dim">SOL</span></Tile>
          <Tile i={3} label="Total earned" hint={`${payouts.length} weeks paid`}><CountUp value={total} decimals={3} /> <span className="text-base text-dim">SOL</span></Tile>
        </div>

        <div className="flex gap-3 rounded-2xl border border-dashed border-line p-4 text-sm text-dim">
          <Info size={18} className="mt-0.5 shrink-0 text-accent" />
          <p>
            Estimates use this week’s pool so far ({sol(pool, 1)} SOL, which is {REWARDS.communitySharePct}% of fees received) divided by everyone’s points.
            They move as fees arrive and as other people earn. If no fees arrive, the pool is zero. Nothing is guaranteed until a week closes.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="card flex items-center gap-5 p-5">
            <div className="relative grid h-24 w-24 shrink-0 place-items-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="43" fill="none" stroke="rgb(var(--raised))" strokeWidth="10" style={{ stroke: 'rgb(var(--raised))' }} />
                <motion.circle cx="50" cy="50" r="43" fill="none" stroke="#FFD60A" strokeWidth="10" strokeLinecap="round" pathLength={1} initial={{ strokeDasharray: '0 1' }} animate={{ strokeDasharray: `${lv.progress} 1` }} transition={{ duration: 1, ease: 'easeOut' }} />
              </svg>
              <span className="font-display text-3xl font-extrabold">{lv.level}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-dim">Level and experience</p>
              <p className="font-display text-2xl font-bold"><CountUp value={xp} /> XP</p>
              <p className="text-sm text-dim">{lv.next - xp} XP to level {lv.level + 1}</p>
            </div>
          </div>
          <Link href="/leaderboard" className="card flex items-center gap-5 p-5 transition hover:border-accent">
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-shout/15 text-shout"><Trophy size={36} /></span>
            <div>
              <p className="text-sm text-dim">Leaderboard position this week</p>
              <p className="font-display text-2xl font-bold">#{rank} <span className="text-base font-normal text-dim">of {MOCK_USERS.length + 1} in the demo</span></p>
              <p className="text-sm text-dim">See who is ahead of you</p>
            </div>
          </Link>
        </div>

        <div className="grid gap-3 lg:grid-cols-5">
          <div className="card p-5 lg:col-span-3">
            <h2 className="mb-4 text-lg font-bold">Points per day, last 30 days</h2>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={series} margin={{ left: -18, right: 6, top: 4 }}>
                  <defs>
                    <linearGradient id="pts" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFD60A" stopOpacity={0.55} /><stop offset="100%" stopColor="#FFD60A" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke={AXIS} strokeOpacity={0.15} vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} interval={6} />
                  <YAxis tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: AXIS }} />
                  <Area type="monotone" dataKey="points" name="Points" stroke="#FFD60A" strokeWidth={2.5} fill="url(#pts)" />
                  <Area type="monotone" dataKey="engagement" name="From engagement" stroke="#FF3D8B" strokeWidth={2} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card p-5 lg:col-span-2">
            <h2 className="mb-4 text-lg font-bold">Paid per week, SOL</h2>
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={payoutBars} margin={{ left: -14, right: 6, top: 4 }}>
                  <CartesianGrid stroke={AXIS} strokeOpacity={0.15} vertical={false} />
                  <XAxis dataKey="week" tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: AXIS, fillOpacity: 0.12 }} />
                  <Bar dataKey="sol" name="SOL" fill="#3DF2C0" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><ShieldCheck size={18} className="text-mint" /> Reputation and limits</h2>
            <p className="mb-4 text-sm text-dim">Reputation {me.reputation} of 100 means you earn points at {Math.round(mult * 100)}% of the full rate. Accounts under {REWARDS.minReputation} earn XP only.</p>
            <Meter value={me.reputation / 100} tone="mint" className="mb-5" />
            <ul className="space-y-3">
              {CAPPED.map((k) => {
                const rule = REWARDS.actions[k];
                return (
                  <li key={k}>
                    <div className="mb-1 flex justify-between text-sm"><span>{rule.label}</span><span className="num text-dim">{Math.min(counters[k], rule.dailyCap)} of {rule.dailyCap} today</span></div>
                    <Meter value={counters[k] / rule.dailyCap} tone={counters[k] >= rule.dailyCap ? 'shout' : 'yolk'} />
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-dim">Past the daily limit an action still works but earns nothing. No account can take more than {REWARDS.perUserEpochCapPct}% of a week’s pool.</p>
          </div>

          <div className="card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><ArrowDownToLine size={18} /> Withdraw</h2>
            <p className="mb-4 text-sm text-dim">Send your available balance to your connected wallet. Minimum {REWARDS.minWithdrawSol} SOL.</p>
            <div className="mb-4 flex items-center justify-between rounded-2xl bg-bg p-4">
              <span className="text-sm text-dim">Connected wallet<span className="num block text-base text-ink">{wallet ? shortAddr(wallet.address) : 'None'}</span></span>
              <WalletButton />
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div className="flex gap-2">
                <input className="input num" inputMode="decimal" placeholder="Amount in SOL" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} aria-label="Amount in SOL" />
                <button type="button" className="btn-ghost" onClick={() => setAmount(String(balance))}>Max</button>
              </div>
              {error && <p className="text-sm text-shout" role="alert">{error}</p>}
              <button className="btn-primary w-full" disabled={!amount}>Withdraw</button>
              <p className="text-xs text-dim">Prototype: withdrawals are simulated and no funds move. On-chain payouts arrive with the Solana integration.</p>
            </form>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="flex border-b border-line" role="tablist">
            {HISTORY.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative flex-1 py-3.5 text-sm font-semibold', tab === t ? 'text-ink' : 'text-dim hover:text-ink')}>
                {t}{tab === t && <motion.span layoutId="hist-tab" className="absolute inset-x-[30%] bottom-0 h-1 rounded-full bg-yolk" />}
              </button>
            ))}
          </div>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
            {tab === 'Rewards' && (ledger.length ? ledger.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>{e.label}<span className="block text-xs text-dim">{timeAgo(e.createdAt)} ago</span></span>
                <span className="num shrink-0 text-right font-semibold">{e.points > 0 ? `+${e.points} pts` : 'No points'}<span className="block text-xs font-normal text-dim">+{e.xp} XP</span></span>
              </li>
            )) : <li className="px-5 py-8 text-center text-dim">Post, comment or finish a mission and each reward is recorded here.</li>)}
            {tab === 'Payouts' && payouts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>Week {p.epoch}<span className="num block text-xs text-dim">{p.points} points, record {p.ref}</span></span>
                <span className="num font-semibold text-mint">+{sol(p.amountSol, 4)} SOL</span>
              </li>
            ))}
            {tab === 'Withdrawals' && (withdrawals.length ? withdrawals.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>To {shortAddr(w.address)}<span className="num block text-xs text-dim">{timeAgo(w.createdAt)} ago, {w.ref}</span></span>
                <span className="text-right"><span className="num font-semibold">{sol(w.amountSol)} SOL</span><span className="mock ml-2">Simulated</span></span>
              </li>
            )) : <li className="px-5 py-8 text-center text-dim">No withdrawals yet. Each one is listed here with its transaction record.</li>)}
          </ul>
        </div>
      </div>
    </>
  );
}
