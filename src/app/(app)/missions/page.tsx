'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import clsx from 'clsx';
import { AudioLines, Check, Ear, Flame, Heart, Lock, Megaphone, Swords, Trophy, Users, Wallet, Zap } from 'lucide-react';
import { BadgePill } from '@/components/social';
import { CountUp, Meter, PageHeader, Rings } from '@/components/ui';
import { ACHIEVEMENTS, BADGES, COMMUNITY_MILESTONES, DAILY_MISSIONS, WEEKLY_COMPETITION } from '@/lib/gamification';
import { todaysCounters, useMe, useStore } from '@/lib/store';
import { compact, todayKey } from '@/lib/utils';

const ICONS: Record<string, React.ReactNode> = {
  megaphone: <Megaphone />, audio: <AudioLines />, ear: <Ear />, heart: <Heart />, flame: <Flame />, zap: <Zap />, wallet: <Wallet />, users: <Users />, trophy: <Trophy />,
};

export default function MissionsPage() {
  const me = useMe();
  const counters = todaysCounters(useStore((s) => s.counters));
  const streak = useStore((s) => s.streak);
  const lastCheckIn = useStore((s) => s.lastCheckIn);
  const unlocked = useStore((s) => s.achievements);
  const { checkIn, claimMission } = useStore.getState();
  const checkedIn = lastCheckIn === todayKey();
  const done = DAILY_MISSIONS.filter((m) => counters.claimed.includes(m.id)).length;
  if (!me) return null;

  return (
    <>
      <PageHeader title="Missions" sub={`${done} of ${DAILY_MISSIONS.length} claimed today`} />
      <div className="space-y-5 p-5">
        <section className="card relative overflow-hidden p-6">
          <span className="absolute -right-16 -top-16 h-56 w-56 animate-drift rounded-full bg-shout/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-6">
            <div className="relative grid h-24 w-24 place-items-center">
              {!checkedIn && <Rings />}
              <motion.span animate={checkedIn ? {} : { rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 1.6 }} className="relative grid h-24 w-24 place-items-center rounded-full bg-yolk text-night"><Flame size={40} /></motion.span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-5xl font-extrabold"><CountUp value={streak} /> <span className="text-2xl">day streak</span></p>
              <p className="text-dim">{checkedIn ? 'Checked in. Come back tomorrow to keep it going.' : 'Check in once a day. Miss a day and the streak restarts.'}</p>
              <div className="mt-3 flex gap-1.5" aria-hidden>
                {Array.from({ length: 7 }, (_, i) => <span key={i} className={clsx('h-2 flex-1 rounded-full', i < streak % 7 || (streak > 0 && streak % 7 === 0) ? 'bg-yolk' : 'bg-raised')} />)}
              </div>
            </div>
            <button className="btn-primary" disabled={checkedIn} onClick={checkIn}>{checkedIn ? 'Checked in' : 'Check in'}</button>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Today’s missions</h2>
          <ul className="space-y-2.5">
            {DAILY_MISSIONS.map((m, i) => {
              const progress = Math.min(counters[m.kind], m.target);
              const ready = progress >= m.target;
              const claimed = counters.claimed.includes(m.id);
              return (
                <motion.li key={m.id} className={clsx('card flex items-center gap-4 p-4', claimed && 'opacity-60')} initial={{ opacity: 0, x: -16 }} animate={{ opacity: claimed ? 0.6 : 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <span className={clsx('grid h-11 w-11 shrink-0 place-items-center rounded-full font-display font-bold', claimed ? 'bg-mint text-night' : 'bg-raised')}>{claimed ? <Check size={20} /> : <span className="num">{progress}/{m.target}</span>}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{m.title}</p>
                    <Meter value={progress / m.target} tone={ready ? 'mint' : 'yolk'} className="mt-2" />
                  </div>
                  <span className="num hidden text-right text-sm text-dim sm:block">+{m.xp} XP<span className="block">+{m.points} pts</span></span>
                  <button className={ready && !claimed ? 'btn-primary' : 'btn-ghost'} disabled={!ready || claimed} onClick={() => claimMission(m.id)}>{claimed ? 'Claimed' : 'Claim'}</button>
                </motion.li>
              );
            })}
          </ul>
        </section>

        <section className="card relative overflow-hidden p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-lg">
              <p className="flex items-center gap-2 text-sm text-dim"><Swords size={16} /> Weekly competition, ends in {WEEKLY_COMPETITION.endsInHours} hours</p>
              <h2 className="mt-1 text-2xl font-extrabold">{WEEKLY_COMPETITION.title}</h2>
              <p className="mt-2 text-dim">{WEEKLY_COMPETITION.brief}</p>
              <p className="mt-2 text-sm"><b>Prize:</b> {WEEKLY_COMPETITION.prize}. Paid only from fees received that week.</p>
            </div>
            <Link href={`/explore?q=${encodeURIComponent('#' + WEEKLY_COMPETITION.tag)}`} className="btn-primary">See entries for #{WEEKLY_COMPETITION.tag}</Link>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Achievements <span className="num text-sm font-normal text-dim">{unlocked.length} of {ACHIEVEMENTS.length}</span></h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ACHIEVEMENTS.map((a) => {
              const has = unlocked.includes(a.id);
              return (
                <motion.div key={a.id} whileHover={{ y: -4, rotate: has ? -1.5 : 0 }} className={clsx('card relative flex flex-col items-center gap-2 p-5 text-center', !has && 'opacity-55')}>
                  <span className={clsx('grid h-14 w-14 place-items-center rounded-full', has ? 'bg-yolk text-night' : 'bg-raised text-dim')}>{has ? ICONS[a.icon] : <Lock size={20} />}</span>
                  <p className="font-display font-bold">{a.title}</p>
                  <p className="text-xs text-dim">{a.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Badges</h2>
          <div className="card flex flex-wrap gap-2 p-5">
            {Object.keys(BADGES).map((id) => <span key={id} className={clsx(!me.badges.includes(id) && 'opacity-35 grayscale')}><BadgePill id={id} /></span>)}
            <p className="mt-2 w-full text-xs text-dim">Badges you hold are in colour and show on your profile. The rest are earned through streaks, rankings and community roles.</p>
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">Community milestones <span className="mock">Mock</span></h2>
          <div className="space-y-3">
            {COMMUNITY_MILESTONES.map((m) => (
              <div key={m.label} className="card p-5">
                <div className="mb-2 flex items-baseline justify-between gap-3"><p className="font-semibold">{m.label}</p><p className="num text-sm text-dim">{compact(m.current)} of {compact(m.target)}</p></div>
                <Meter value={m.current / m.target} tone="shout" />
                <p className="mt-2 text-sm text-dim">{m.reward}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
