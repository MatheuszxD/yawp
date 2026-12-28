'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Faq, HeroDemo, PoolCalculator, Previews, SoundField } from '@/components/landing';
import { ThemeToggle } from '@/components/shell';
import { Avatar, CountUp, Logo, LogoMark, Rings } from '@/components/ui';
import { PAYOUTS_LIVE, REWARDS, TOKEN } from '@/lib/config';
import { useStore } from '@/lib/store';

const HEADLINE = ['Stop', 'posting', 'for', 'free.'];

const EARN = (['post', 'comment', 'engagement', 'checkin'] as const).map((k) => REWARDS.actions[k]);

const GUARDS = [
  ['Daily limits', 'Every action has a daily ceiling. Past it you can still post, you just stop earning.'],
  ['Reputation', 'New and low-trust accounts earn at a reduced rate until they build a record.'],
  ['Bot and spam checks', 'Duplicate posts, link floods and scripted sign-ups are blocked before they score.'],
  ['Public records', 'Fees received, the pool and every payout are published each week.'],
];

const FAQ = [
  { q: 'Where does the money come from?', a: `From trading fees on $${TOKEN.ticker}. When the project wallet actually receives those fees, ${REWARDS.communitySharePct}% is set aside for members that week. Nothing is printed and nothing is promised in advance.` },
  { q: 'Are payouts live?', a: PAYOUTS_LIVE ? 'Yes. Each closed week is published on the token page with the fees received and the amount sent to members.' : `Not yet. Points, levels and the leaderboard work today. Payouts open after $${TOKEN.ticker} launches and fees start arriving, and every payment will be published.` },
  { q: 'How much will I earn?', a: 'It depends on two things nobody controls: how much the project receives in fees each week, and how your points compare with everyone else’s. Some weeks the pool may be large, some weeks small, and with no fees it is zero.' },
  { q: 'Do I need to buy the token?', a: 'No. Earning is based on what you contribute, not what you hold. You only need a Solana wallet to receive payouts.' },
  { q: 'What stops bots from draining the pool?', a: 'Daily limits on every action, reputation scores, duplicate and spam detection, sign-up checks and a cap on how much of a week’s pool one account can take. All of it is enforced on the server, and reported accounts are reviewed.' },
  { q: 'Is my wallet safe?', a: 'Connecting shares only your public address. Yawp never asks for a seed phrase or private key, and nobody from the team will message you asking for one.' },
];

const BAND = ['Loud pays', 'Post', 'Reply', 'Show up', 'Earn points', 'Keep your streak', 'Climb the board'];

export default function Landing() {
  const stats = useStore((s) => s.stats);
  const users = useStore((s) => s.users);
  const top = useStore((s) => s.leaderboard.week).map((r) => ({ u: users[r.userId], pts: r.pts })).filter((r) => r.u).slice(0, 5);
  const meId = useStore((s) => s.meId);
  const join = meId ? '/feed' : '/signup';
  return (
    <div className="overflow-x-clip">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line/60 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
          <Link href="/" aria-label="Yawp home"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm text-dim md:flex" aria-label="Sections">
            <a href="#pool" className="hover:text-ink">How it pays</a>
            <a href="#inside" className="hover:text-ink">Inside the app</a>
            <Link href="/token" className="hover:text-ink">${TOKEN.ticker}</Link>
            <a href="#faq" className="hover:text-ink">Questions</a>
          </nav>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {!meId && <Link href="/login" className="btn-quiet hidden sm:inline-flex">Log in</Link>}
            <Link href={join} className="btn-primary">{meId ? 'Open app' : 'Join Yawp'}</Link>
          </div>
        </div>
      </header>

      <section className="relative min-h-[100svh] pt-28">
        <SoundField />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pb-24 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <h1 className="font-display text-[clamp(3.6rem,11.5vw,9.5rem)] font-extrabold leading-[.86] tracking-[-0.045em]">
              {HEADLINE.map((w, i) => (
                <span key={w} className="inline-block overflow-hidden pb-[.08em] pr-[.22em] align-top">
                  <motion.span className="inline-block" initial={{ y: '110%', rotate: 8 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 15, delay: 0.1 + i * 0.09 }}>{w}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p className="mt-7 max-w-xl text-lg text-dim sm:text-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              {PAYOUTS_LIVE ? 'Yawp is a social network that shares the fees its token earns with the people who post, reply and show up. Paid weekly, only from money that actually arrived.' : 'Yawp is a social network built to share the fees its token earns with the people who post, reply and show up. Points start counting today. Payouts open after the token launches.'}
            </motion.p>
            <motion.div className="mt-9 flex flex-wrap gap-3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
              <Link href={join} className="btn-primary !px-8 !py-4 text-base">{meId ? 'Open your feed' : 'Create your account'}</Link>
              <a href="#pool" className="btn-ghost !px-8 !py-4 text-base">See how the pool works</a>
            </motion.div>
          </div>
          <HeroDemo />
        </div>
      </section>

      <div className="-rotate-1 overflow-hidden bg-yolk py-3 text-night" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-2xl font-extrabold">
          {Array.from({ length: 6 }, () => BAND).flat().map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>

      <section id="pool" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-28">
        <h2 className="max-w-3xl text-5xl font-extrabold leading-[.95] sm:text-7xl">One pool. Split by what you put in.</h2>
        <p className="mt-5 max-w-2xl text-lg text-dim">Move the sliders to see how a week’s pool would be split. The numbers are an illustration, not a forecast.</p>
        <div className="mt-10"><PoolCalculator /></div>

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
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-10 px-5 py-16 sm:grid-cols-3">
            {[{ v: stats.members, label: 'members' }, { v: stats.posts, label: 'yawps posted' }, { v: stats.pointsAwarded, label: 'points earned' }].map((s) => (
              <div key={s.label}>
                <p className="font-display text-5xl font-extrabold sm:text-6xl"><CountUp value={s.v} /></p>
                <p className="mt-1 text-dim">{s.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="inside" className="mx-auto grid max-w-7xl scroll-mt-24 items-center gap-12 px-5 py-28 lg:grid-cols-2">
        <div>
          <h2 className="text-5xl font-extrabold leading-[.95] sm:text-6xl">A feed first. The money is the footnote.</h2>
          <p className="mt-5 max-w-xl text-lg text-dim">Text, images, video and GIFs. Comments, reposts, bookmarks, direct messages, trending tags and search. Then levels, streaks and missions on top, so showing up feels like something.</p>
          <Link href={join} className="btn-primary mt-8 !px-8 !py-4 text-base">Open the app</Link>
        </div>
        <Previews />
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-28">
        <div className="card relative grid gap-10 overflow-hidden p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
          <span className="absolute -right-24 -top-24 h-80 w-80 animate-drift rounded-full bg-shout/25 blur-3xl" />
          <div className="relative">
            <h2 className="text-4xl font-extrabold sm:text-6xl">${TOKEN.ticker} pays for all of it.</h2>
            <p className="mt-4 max-w-xl text-lg text-dim">People trade the token. Trades generate fees. Fees the project receives are split in public, and {REWARDS.communitySharePct}% is set aside for members. You never need to hold it to earn.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/token" className="btn-primary">See the token page</Link>
              <Link href="/leaderboard" className="btn-ghost">View the leaderboard</Link>
            </div>
          </div>
          <div className="relative mx-auto grid h-44 w-44 place-items-center"><Rings /><LogoMark size={120} className="relative animate-wobble" /></div>
        </div>
      </section>

      {top.length >= 3 && (
        <section className="mx-auto max-w-7xl px-5 pb-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-4xl font-extrabold sm:text-5xl">Loudest this week</h2>
            <Link href="/leaderboard" className="btn-ghost">Full leaderboard</Link>
          </div>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {top.map(({ u, pts }, i) => (
              <motion.li key={u.id} className="card p-5" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ delay: i * 0.07 }} whileHover={{ y: -6 }}>
                <div className="flex items-center justify-between"><Avatar seed={u.seed} name={u.name} src={u.avatar} size={52} ring={i === 0} /><span className="num font-display text-4xl font-extrabold text-line">{i + 1}</span></div>
                <p className="mt-3 truncate font-semibold">{u.name}</p>
                <p className="truncate text-sm text-dim">@{u.handle}</p>
                <p className="num mt-2 font-display text-xl font-bold">{pts.toLocaleString()} <span className="text-sm font-normal text-dim">pts</span></p>
              </motion.li>
            ))}
          </ol>
        </section>
      )}

      <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-5 pb-28">
        <h2 className="mb-8 text-4xl font-extrabold sm:text-5xl">Fair questions</h2>
        <Faq items={FAQ} />
      </section>

      <section className="relative overflow-hidden bg-yolk text-night">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-24">
          <h2 className="font-display text-[clamp(4rem,14vw,12rem)] font-extrabold leading-[.85] tracking-[-0.045em]">Get loud.</h2>
          <Link href={join} className="btn bg-night !px-10 !py-5 text-lg text-white hover:-translate-y-1 hover:shadow-[0_10px_0_-2px_#FF3D8B]">Join Yawp</Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-6 px-5 py-10 text-sm text-dim">
        <Logo size={28} />
        <p className="max-w-2xl">Rewards depend on fees the project actually receives and are never guaranteed. Memecoins are volatile and can lose all value. Nothing here is financial advice.</p>
      </footer>
    </div>
  );
}
