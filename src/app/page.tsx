'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Coins, Heart, MessageCircle, MessagesSquare, PenLine, Repeat2, ShieldCheck } from 'lucide-react';
import { ContractLine, Faq, HandleClaim, HeroPhones, PoolCalculator, Sky } from '@/components/landing';
import { ThemeToggle } from '@/components/shell';
import { Avatar, CountUp, Logo, LogoMark } from '@/components/ui';
import { PAYOUTS_LIVE, REWARDS, TOKEN } from '@/lib/config';
import { useStore } from '@/lib/store';
import { compact, timeAgo } from '@/lib/utils';

const EARN = (['post', 'comment', 'engagement', 'checkin'] as const).map((k) => REWARDS.actions[k]);

const FEATURES = [
  { icon: PenLine, title: 'Post like anywhere else', body: 'Text, images, video and GIFs. Comments, reposts, bookmarks, tags and search.' },
  { icon: MessagesSquare, title: 'Talk to people', body: 'Follow who you like, get notified when they answer, and message them directly.' },
  { icon: Coins, title: 'Earn for showing up', body: 'Every yawp, useful comment and daily check-in adds points, levels and streaks.' },
];

const GUARDS = [
  ['Daily limits', 'Every action has a daily ceiling. Past it you can still post, you just stop earning.'],
  ['Reputation', 'New and low-trust accounts earn at a reduced rate until they build a record.'],
  ['Bot and spam checks', 'Duplicate posts, link floods and scripted sign-ups are blocked before they score.'],
  ['Public records', 'Fees received, the pool and every payout will be published each week.'],
];

const FAQ = [
  { q: 'Where does the money come from?', a: `From trading fees on $${TOKEN.ticker}. When the project wallet actually receives those fees, ${REWARDS.communitySharePct}% is set aside for members that week. Nothing is printed and nothing is promised in advance.` },
  { q: 'Are payouts live?', a: PAYOUTS_LIVE ? 'Yes. Each closed week is published on the token page with the fees received and the amount sent to members.' : `Not yet. Points, levels and the leaderboard work today. Payouts open after $${TOKEN.ticker} launches and fees start arriving, and every payment will be published.` },
  { q: 'How much will I earn?', a: 'It depends on two things nobody controls: how much the project receives in fees each week, and how your points compare with everyone else’s. Some weeks the pool may be large, some weeks small, and with no fees it is zero.' },
  { q: 'Do I need to buy the token?', a: 'No. Earning is based on what you contribute, not what you hold. You only need a Solana wallet to receive payouts.' },
  { q: 'What stops bots from draining the pool?', a: 'Daily limits on every action, reputation scores, duplicate and spam detection, sign-up checks and a cap on how much of a week’s pool one account can take. All of it is enforced on the server, and reported accounts are reviewed.' },
  { q: 'Is my wallet safe?', a: 'Connecting shares only your public address. Yawp never asks for a seed phrase or private key, and nobody from the team will message you asking for one.' },
];

export default function Landing() {
  const stats = useStore((s) => s.stats);
  const users = useStore((s) => s.users);
  const latest = useStore((s) => s.posts).filter((p) => p.text && users[p.authorId]).slice(0, 3);
  const top = useStore((s) => s.leaderboard.week).map((r) => ({ u: users[r.userId], pts: r.pts })).filter((r) => r.u).slice(0, 5);
  const meId = useStore((s) => s.meId);
  const join = meId ? '/feed' : '/signup';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className="overflow-x-clip">
      <header className={clsx('fixed inset-x-0 top-0 z-40 transition-colors duration-300', scrolled ? 'border-b border-line bg-bg/85 text-ink backdrop-blur-xl' : 'text-white')}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/" aria-label="Yawp home"><Logo size={30} /></Link>
          <nav className="hidden items-center gap-7 text-sm font-medium opacity-90 md:flex" aria-label="Sections">
            <a href="#how" className="hover:opacity-70">How it works</a>
            <a href="#pool" className="hover:opacity-70">Rewards</a>
            <Link href="/token" className="hover:opacity-70">${TOKEN.ticker}</Link>
            <Link href="/leaderboard" className="hover:opacity-70">Leaderboard</Link>
            <a href="#faq" className="hover:opacity-70">Questions</a>
          </nav>
          <div className="flex items-center gap-1">
            {scrolled && <ThemeToggle />}
            {!meId && <Link href="/login" className="btn !px-4 !py-2 hover:opacity-70">Log in</Link>}
            <Link href={join} className="btn bg-yolk !px-5 !py-2 text-night hover:brightness-95">{meId ? 'Open app' : 'Join Yawp'}</Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden pt-28 text-center text-white sm:pt-32">
        <Sky />
        <div className="relative mx-auto max-w-3xl px-5">
          <motion.h1 className="font-display text-[clamp(2.6rem,7vw,4.6rem)] font-extrabold leading-[1.02] tracking-[-0.035em]" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            Stop posting for free.
          </motion.h1>
          <motion.p className="mx-auto mt-4 max-w-xl text-lg text-white/85" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
            {PAYOUTS_LIVE
              ? 'The social network that shares the fees its token earns with the people who post, reply and show up.'
              : 'The social network built to share its token’s fees with the people who post, reply and show up. Points count from today.'}
          </motion.p>
          <motion.div className="mt-7 space-y-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <HandleClaim />
            <ContractLine />
          </motion.div>
        </div>
        <div className="relative mt-12 h-[26rem] sm:h-[30rem]"><HeroPhones /></div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <div className="grid gap-10 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-raised text-accent"><Icon size={20} /></span>
              <h2 className="mt-4 text-xl font-bold">{title}</h2>
              <p className="mt-1.5 text-dim">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {latest.length >= 3 && (
        <section className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-3xl font-extrabold sm:text-4xl">Happening on Yawp now</h2>
              <Link href={join} className="btn-ghost">{meId ? 'Open the feed' : 'Join the conversation'}</Link>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {latest.map((p) => {
                const u = users[p.authorId];
                return (
                  <Link key={p.id} href={meId ? `/post/${p.id}` : join} className="card flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:border-accent">
                    <span className="flex items-center gap-3">
                      <Avatar seed={u.seed} name={u.name} src={u.avatar} size={40} />
                      <span className="min-w-0"><span className="block truncate font-semibold">{u.name}</span><span className="block truncate text-sm text-dim">@{u.handle}, {timeAgo(p.createdAt)} ago</span></span>
                    </span>
                    <span className="line-clamp-4 flex-1">{p.text}</span>
                    <span className="num flex items-center gap-5 text-sm text-dim">
                      <span className="flex items-center gap-1.5"><MessageCircle size={15} />{compact(p.comments)}</span>
                      <span className="flex items-center gap-1.5"><Repeat2 size={15} />{compact(p.reposts)}</span>
                      <span className="flex items-center gap-1.5"><Heart size={15} />{compact(p.likes)}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section id="pool" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="max-w-2xl text-3xl font-extrabold sm:text-5xl">One pool. Split by what you put in.</h2>
        <p className="mt-4 max-w-2xl text-lg text-dim">Move the sliders to see how a week’s pool would be split. The numbers are an illustration, not a forecast.</p>
        <div className="mt-8"><PoolCalculator /></div>

        <div className="mt-14 grid gap-12 lg:grid-cols-2">
          <div>
            <h3 className="text-2xl font-bold">What earns points</h3>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {EARN.map((a) => (
                <li key={a.label} className="flex items-baseline justify-between gap-4 py-4">
                  <span className="text-lg">{a.label}</span>
                  <span className="num shrink-0 text-dim"><b className="font-display text-xl text-ink">{a.points}</b> pts, up to {a.dailyCap} a day</span>
                </li>
              ))}
              <li className="flex items-baseline justify-between gap-4 py-4"><span className="text-lg">Daily missions and streaks</span><span className="num shrink-0 text-dim">bonus XP and points</span></li>
            </ul>
          </div>
          <div>
            <h3 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="text-mint" /> What keeps it fair</h3>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {GUARDS.map(([t, d]) => <div key={t} className="py-4"><dt className="text-lg font-semibold">{t}</dt><dd className="text-dim">{d}</dd></div>)}
            </dl>
          </div>
        </div>
      </section>

      {stats.members >= 50 && (
        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-y-10 px-5 py-14 sm:grid-cols-3">
            {[{ v: stats.members, label: 'members' }, { v: stats.posts, label: 'yawps posted' }, { v: stats.pointsAwarded, label: 'points earned' }].map((s) => (
              <div key={s.label}>
                <p className="font-display text-5xl font-extrabold"><CountUp value={s.v} /></p>
                <p className="mt-1 text-dim">{s.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="card grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-5xl">${TOKEN.ticker} pays for all of it.</h2>
            <p className="mt-4 max-w-xl text-lg text-dim">People trade the token. Trades generate fees. Fees the project receives are split in public, and {REWARDS.communitySharePct}% is set aside for members. You never need to hold it to earn.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/token" className="btn-primary">See the token page</Link>
              <Link href="/leaderboard" className="btn-ghost">View the leaderboard</Link>
            </div>
          </div>
          <LogoMark size={132} className="mx-auto" />
        </div>
      </section>

      {top.length >= 3 && (
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Loudest this week</h2>
            <Link href="/leaderboard" className="btn-ghost">Full leaderboard</Link>
          </div>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {top.map(({ u, pts }, i) => (
              <li key={u.id} className="card p-5">
                <div className="flex items-center justify-between"><Avatar seed={u.seed} name={u.name} src={u.avatar} size={52} ring={i === 0} /><span className="num font-display text-4xl font-extrabold text-line">{i + 1}</span></div>
                <p className="mt-3 truncate font-semibold">{u.name}</p>
                <p className="truncate text-sm text-dim">@{u.handle}</p>
                <p className="num mt-2 font-display text-xl font-bold">{pts.toLocaleString()} <span className="text-sm font-normal text-dim">pts</span></p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-5 pb-20">
        <h2 className="mb-8 text-3xl font-extrabold sm:text-4xl">Fair questions</h2>
        <Faq items={FAQ} />
      </section>

      <section className="relative overflow-hidden text-center text-white">
        <Sky />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-24">
          <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">Get loud.</h2>
          <HandleClaim />
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-6 px-5 py-10 text-sm text-dim">
        <div className="space-y-3">
          <Logo size={28} />
          <nav className="flex gap-4" aria-label="Legal"><Link href="/terms" className="hover:text-ink">Terms</Link><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/token" className="hover:text-ink">${TOKEN.ticker}</Link></nav>
        </div>
        <p className="max-w-2xl">Rewards depend on fees the project actually receives and are never guaranteed. Memecoins are volatile and can lose all value. Nothing here is financial advice.</p>
      </footer>
    </div>
  );
}
