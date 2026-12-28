'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import { Empty, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';
import type { AdminData } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

const TABS = ['Reports', 'Members', 'Hidden yawps'] as const;

export default function AdminPage() {
  const isAdmin = useStore((s) => s.isAdmin);
  const meId = useStore((s) => s.meId);
  const act = useStore((s) => s.act);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Reports');
  const [data, setData] = useState<AdminData | null>(null);
  const [filter, setFilter] = useState('');

  const refresh = useCallback(() => {
    fetch('/api/admin', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setData(d)).catch(() => {});
  }, []);
  useEffect(() => { if (isAdmin) refresh(); }, [isAdmin, refresh]);

  if (!isAdmin) return <Empty title="This page is for moderators" hint="Your account does not have moderator access." action={<Link href="/feed" className="btn-primary">Back to the feed</Link>} />;
  const run = async (action: string, payload: Record<string, unknown>) => { await act(action, payload); refresh(); };
  const open = data?.reports.filter((r) => r.status === 'open').length ?? 0;
  const members = (data?.members ?? []).filter((m) => !filter || m.handle.includes(filter.toLowerCase().replace('@', '')) || m.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <PageHeader title="Moderation" sub={data ? `${open} open ${open === 1 ? 'report' : 'reports'}, ${data.members.length} members` : 'Loading'} right={<ShieldAlert className="text-mint" />} />
      <div className="flex border-b border-line" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative flex-1 py-3.5 text-sm font-semibold', tab === t ? 'text-ink' : 'text-dim hover:text-ink')}>
            {t}{tab === t && <motion.span layoutId="admin-tab" className="absolute inset-x-[30%] bottom-0 h-1 rounded-full bg-yolk" />}
          </button>
        ))}
      </div>

      {tab === 'Reports' && (data?.reports.length ? data.reports.map((r) => (
        <div key={r.id} className={clsx('border-b border-line p-5', r.status !== 'open' && 'opacity-55')}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-shout px-2.5 py-0.5 font-semibold text-white">{r.reason}</span>
            <span className="text-dim">by @{r.reporter}, {timeAgo(r.createdAt)} ago</span>
            <span className="chip ml-auto">{r.status === 'open' ? 'Open' : r.status === 'actioned' ? 'Actioned' : 'Dismissed'}</span>
          </div>
          {r.post && <p className="mt-3 rounded-2xl bg-surface p-4"><Link href={`/u/${r.post.author}`} className="font-semibold hover:underline">@{r.post.author}</Link>: {r.post.text || '(attachment only)'}{r.post.hidden && <span className="chip ml-2">Hidden</span>}</p>}
          {r.user && <p className="mt-3 rounded-2xl bg-surface p-4">Account <Link href={`/u/${r.user.handle}`} className="font-semibold hover:underline">@{r.user.handle}</Link>{r.user.suspended && <span className="chip ml-2">Suspended</span>}</p>}
          {!r.post && !r.user && <p className="mt-3 text-sm text-dim">The reported item no longer exists.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {r.post && <button className="btn-ghost !py-1.5" onClick={async () => { await run('adminHidePost', { id: r.targetId, hidden: !r.post!.hidden }); if (!r.post!.hidden) await run('adminReport', { id: r.id, status: 'actioned' }); }}>{r.post.hidden ? 'Restore yawp' : 'Hide yawp'}</button>}
            {r.post && r.post.authorId !== meId && <button className="btn-ghost !py-1.5" onClick={async () => { await run('adminSuspend', { userId: r.post!.authorId, suspended: true }); await run('adminReport', { id: r.id, status: 'actioned' }); }}>Suspend author</button>}
            {r.user && r.targetId !== meId && <button className="btn-ghost !py-1.5" onClick={() => run('adminSuspend', { userId: r.targetId, suspended: !r.user!.suspended })}>{r.user.suspended ? 'Restore account' : 'Suspend account'}</button>}
            {r.status === 'open'
              ? <button className="btn-quiet" onClick={() => run('adminReport', { id: r.id, status: 'dismissed' })}>Dismiss</button>
              : <button className="btn-quiet" onClick={() => run('adminReport', { id: r.id, status: 'open' })}>Reopen</button>}
          </div>
        </div>
      )) : <Empty title="No reports" hint="When members report a yawp or an account, it shows up here for review." />)}

      {tab === 'Members' && (
        <>
          <div className="p-5 pb-2"><input className="input !rounded-full" placeholder="Filter by name or handle" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter members" /></div>
          {members.map((m) => (
            <div key={m.id} className={clsx('flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5', m.suspended && 'opacity-55')}>
              <span className="min-w-0 flex-1">
                <Link href={`/u/${m.handle}`} className="flex items-center gap-1.5 font-semibold hover:underline">{m.name}{m.verified && <BadgeCheck size={15} className="text-accent" />}{m.isAdmin && <span className="chip">Moderator</span>}{m.suspended && <span className="chip">Suspended</span>}</Link>
                <span className="num block text-sm text-dim">@{m.handle}, joined {timeAgo(m.createdAt)} ago, {m.posts} {m.posts === 1 ? 'yawp' : 'yawps'}</span>
              </span>
              <button className="btn-ghost !py-1.5" onClick={() => run('adminVerify', { userId: m.id, verified: !m.verified })}>{m.verified ? 'Remove verified' : 'Verify'}</button>
              {m.id !== meId && <button className="btn-ghost !py-1.5" onClick={() => run('adminSuspend', { userId: m.id, suspended: !m.suspended })}>{m.suspended ? 'Restore' : 'Suspend'}</button>}
            </div>
          ))}
        </>
      )}

      {tab === 'Hidden yawps' && (data?.hidden.length ? data.hidden.map((h) => (
        <div key={h.id} className="flex items-center gap-3 border-b border-line px-5 py-4">
          <p className="min-w-0 flex-1"><b>@{h.author}</b>: {h.text || '(attachment only)'}</p>
          <button className="btn-ghost !py-1.5" onClick={() => run('adminHidePost', { id: h.id, hidden: false })}>Restore</button>
        </div>
      )) : <Empty title="Nothing is hidden" hint="Yawps you hide are listed here so you can restore them." />)}
    </>
  );
}
