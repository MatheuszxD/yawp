'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dices, LogOut, RotateCcw } from 'lucide-react';
import { ThemeToggle } from '@/components/shell';
import { Avatar, GenArt, PageHeader } from '@/components/ui';
import { WalletButton } from '@/components/wallet';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useMe, useStore } from '@/lib/store';
import { timeAgo } from '@/lib/utils';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-b border-line p-5"><h2 className="mb-4 text-lg font-bold">{title}</h2>{children}</section>;
}

export default function SettingsPage() {
  const router = useRouter();
  const me = useMe();
  const users = useStore((s) => s.users);
  const muted = useStore((s) => s.muted);
  const reports = useStore((s) => s.reports);
  const theme = useStore((s) => s.theme);
  const { updateProfile, toggleMute, logout, resetDemo, toast } = useStore.getState();
  const [name, setName] = useState(me?.name ?? '');
  const [bio, setBio] = useState(me?.bio ?? '');
  if (!me) return null;

  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Profile">
        <div className="relative mb-12 h-28 overflow-hidden rounded-2xl">
          <GenArt seed={me.banner} />
          <button className="btn-ghost absolute right-3 top-3 !bg-black/50 !text-white" onClick={() => updateProfile({ banner: Math.floor(Math.random() * 999) })}><Dices size={16} /> New banner</button>
        </div>
        <div className="-mt-20 mb-4 flex items-end gap-3 pl-4">
          <span className="relative rounded-full ring-4 ring-bg"><Avatar seed={me.seed} name={name || me.name} src={me.avatar} size={76} /></span>
          <button className="btn-ghost relative" onClick={() => updateProfile({ seed: Math.floor(Math.random() * 999) })}><Dices size={16} /> New avatar</button>
        </div>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); updateProfile({ name: name.trim() || me.name, bio: bio.trim() }); toast('Profile saved.'); }}>
          <label className="block text-sm text-dim">Display name<input className="input mt-1" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block text-sm text-dim">Bio<textarea className="input mt-1" rows={3} value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} /></label>
          <button className="btn-primary">Save profile</button>
        </form>
      </Section>

      <Section title="Appearance">
        <div className="flex items-center justify-between"><span>Theme: <b>{theme === 'dark' ? 'Dark' : 'Light'}</b></span><ThemeToggle /></div>
      </Section>

      <Section title="Wallet">
        <p className="mb-3 text-sm text-dim">Rewards are sent to the wallet connected here. Yawp never asks for a seed phrase or private key.</p>
        <WalletButton />
      </Section>

      <Section title="Safety">
        <h3 className="mb-2 font-sans text-sm font-semibold text-dim">Muted accounts</h3>
        {muted.length === 0 && <p className="text-sm text-dim">You have not muted anyone. Use the menu on any yawp to mute its author.</p>}
        {muted.map((id) => (
          <div key={id} className="flex items-center justify-between py-1.5"><span>@{users[id]?.handle}</span><button className="btn-ghost !py-1.5" onClick={() => toggleMute(id)}>Unmute</button></div>
        ))}
        <h3 className="mb-2 mt-5 font-sans text-sm font-semibold text-dim">Your reports</h3>
        {reports.length === 0 && <p className="text-sm text-dim">Nothing reported. Use the menu on any yawp to report spam, scams or harassment.</p>}
        {reports.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 py-1.5 text-sm"><span>{r.reason}</span><span className="chip">Open, sent {timeAgo(r.createdAt)} ago</span></div>
        ))}
      </Section>

      <Section title="Data">
        <p className="mb-3 text-sm text-dim">
          {isSupabaseConfigured ? 'Supabase keys detected. Wire the store actions to src/lib/supabase.ts to go live.' : 'Running on local demo data stored in this browser. Add Supabase keys to .env.local to connect a real backend.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => { resetDemo(); router.push('/'); }}><RotateCcw size={16} /> Reset demo data</button>
          <button className="btn-ghost" onClick={() => { logout(); router.push('/'); }}><LogOut size={16} /> Log out</button>
        </div>
      </Section>
    </>
  );
}
