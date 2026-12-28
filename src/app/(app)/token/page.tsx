'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { LogoMark, PageHeader, Rings } from '@/components/ui';
import { PAYOUTS_LIVE, REWARDS, TOKEN } from '@/lib/config';
import { useStore } from '@/lib/store';

const COLORS = ['#FFD60A', '#FF3D8B', '#3DF2C0', '#7C5CFF'];
const tooltipStyle = { background: 'rgb(var(--raised))', border: '1px solid rgb(var(--line))', borderRadius: 14, color: 'rgb(var(--ink))', fontSize: 13 };

const FLOW = [
  { title: 'People trade', body: `Every $${TOKEN.ticker} trade pays a small creator fee, set by the launch platform.` },
  { title: 'The project receives fees', body: 'Only fees that actually land in the project wallet count. The receiving transactions will be published.' },
  { title: `${REWARDS.communitySharePct}% goes to the pool`, body: 'That share is set aside for members each week once payouts open. The rest funds the product, moderation and a reserve.' },
  { title: 'Members are paid by points', body: 'Your share of the pool equals your share of the week’s points, up to the per-account cap.' },
];

const ROADMAP = [
  { phase: 'Now', title: 'The network is open', items: ['Accounts, feed, messages and notifications', 'Points, missions, levels and leaderboard', 'Wallet connection'] },
  { phase: 'Next', title: 'Token launch', items: ['Contract address published on this page', 'Chart and purchase links', 'First fees received by the project wallet'] },
  { phase: 'Then', title: 'First payouts', items: ['Weekly fee reports with transaction links', 'On-chain payouts to connected wallets', 'Public payout ledger'] },
  { phase: 'Later', title: 'Member governance', items: ['Votes on the community share', 'Creator tools and tipping', 'Mobile apps'] },
];

export default function TokenPage() {
  const [copied, setCopied] = useState(false);
  const toast = useStore((s) => s.toast);
  const ca = TOKEN.contractAddress;
  const copy = async () => {
    await navigator.clipboard.writeText(ca).catch(() => {});
    setCopied(true); toast('Contract address copied.');
    setTimeout(() => setCopied(false), 1800);
  };
  const split = [
    { label: 'Community rewards pool', pct: REWARDS.communitySharePct },
    ...REWARDS.remainderSplit.map((r) => ({ label: r.label, pct: +((100 - REWARDS.communitySharePct) * r.share).toFixed(1) })),
  ];

  return (
    <>
      <PageHeader title={`$${TOKEN.ticker}`} sub="The token that funds the community pool" />
      <div className="space-y-5 p-5">
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <span className="absolute -left-20 -top-24 h-72 w-72 animate-drift rounded-full bg-yolk/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-6">
            <span className="relative grid h-24 w-24 place-items-center"><Rings /><LogoMark size={88} className="relative" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-4xl font-extrabold sm:text-5xl">{TOKEN.name} <span className="text-dim">${TOKEN.ticker}</span></h2>
              <p className="mt-1 max-w-lg text-dim">A Solana memecoin with one job: the fees it generates pay the people who make Yawp worth opening.</p>
            </div>
          </div>
          <div className="relative mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-bg p-4">
            <span className="text-sm text-dim">Contract address</span>
            {ca ? (
              <>
                <code className="num min-w-0 flex-1 truncate text-sm">{ca}</code>
                <button className="btn-ghost !py-1.5" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy'}</button>
              </>
            ) : <span className="text-sm">Not published yet. Only trust the address shown on this page once it appears.</span>}
          </div>
          <div className="relative mt-4 flex flex-wrap gap-2">
            {TOKEN.chartUrl && <a className="btn-ghost" href={TOKEN.chartUrl} target="_blank" rel="noreferrer">View chart <ArrowUpRight size={15} /></a>}
            {TOKEN.buyUrl && <a className="btn-primary" href={TOKEN.buyUrl} target="_blank" rel="noreferrer">Buy ${TOKEN.ticker} <ArrowUpRight size={15} /></a>}
          </div>
          <p className="relative mt-4 text-xs text-dim">Memecoins are volatile and can go to zero. Holding ${TOKEN.ticker} is not required to earn on Yawp and gives no claim on revenue. This page is not financial advice.</p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">How the ecosystem works</h2>
          <ol className="grid gap-3 sm:grid-cols-2">
            {FLOW.map((f, i) => (
              <motion.li key={f.title} className="card p-5" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <span className="num grid h-9 w-9 place-items-center rounded-full bg-yolk font-display font-extrabold text-night">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{f.title}</h3>
                <p className="mt-1 text-sm text-dim">{f.body}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        <div className="grid gap-3 lg:grid-cols-2">
          {[...(TOKEN.tokenomics.length ? [{ title: 'Tokenomics', sub: `${TOKEN.supply.toLocaleString()} total supply`, data: TOKEN.tokenomics }] : []),
            { title: 'Where received fees go', sub: 'Applies to fees the project actually receives', data: split.map((s) => ({ ...s, note: '' })) }].map((block) => (
            <section key={block.title} className="card p-5">
              <h2 className="text-lg font-bold">{block.title}</h2>
              <p className="text-sm text-dim">{block.sub}</p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={block.data} dataKey="pct" nameKey="label" innerRadius={48} outerRadius={80} paddingAngle={3} stroke="none">
                        {block.data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: 'rgb(var(--ink))' }} formatter={(v) => `${v}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="min-w-0 flex-1 space-y-2 text-sm">
                  {block.data.map((d, i) => (
                    <li key={d.label} className="flex items-start gap-2">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="flex-1">{d.label}{d.note && <span className="block text-xs text-dim">{d.note}</span>}</span>
                      <b className="num">{d.pct}%</b>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
          {TOKEN.tokenomics.length === 0 && (
            <section className="card p-5">
              <h2 className="text-lg font-bold">Tokenomics</h2>
              <p className="mt-2 text-sm text-dim">The supply and allocation will be published here together with the contract address. Do not trust figures from any other source.</p>
            </section>
          )}
        </div>

        <section className="card p-5">
          <h2 className="text-lg font-bold">Distribution history</h2>
          <p className="mt-2 text-sm text-dim">
            {PAYOUTS_LIVE ? 'Each closed week is listed here with the fees received, the amount sent to members and the on-chain transaction.' : 'No distributions yet. Once payouts start, every week is listed here with the fees received, the amount sent to members and the on-chain transaction.'}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Roadmap</h2>
          <ol className="relative space-y-3 border-l-2 border-line pl-6">
            {ROADMAP.map((r, i) => (
              <motion.li key={r.title} className="card relative p-5" initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
                <span className={`absolute -left-[2.05rem] top-6 h-4 w-4 rounded-full ring-4 ring-bg ${i === 0 ? 'bg-yolk' : 'bg-line'}`} />
                <p className="text-sm text-dim">{r.phase}</p>
                <h3 className="text-xl font-bold">{r.title}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-dim">{r.items.map((it) => <li key={it}>{it}</li>)}</ul>
              </motion.li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
