'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Dices, ImageUp, LogOut, Trash2 } from 'lucide-react';
import { ThemeToggle } from '@/components/shell';
import { Avatar, GenArt, PageHeader } from '@/components/ui';
import { PasswordForm, WalletButton } from '@/components/wallet';
import { useMe, useStore } from '@/lib/store';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-b border-line p-5"><h2 className="mb-4 text-lg font-bold">{title}</h2>{children}</section>;
}

/** Crops a picked image to a small square so it can be stored with the profile. */
async function toAvatar(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 192, 192);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export default function SettingsPage() {
  const router = useRouter();
  const me = useMe();
  const users = useStore((s) => s.users);
  const muted = useStore((s) => s.muted);
  const theme = useStore((s) => s.theme);
  const { act, toggleMute, logout, toast } = useStore.getState();
  const [name, setName] = useState(me?.name ?? '');
  const [bio, setBio] = useState(me?.bio ?? '');
  const [seed, setSeed] = useState(me?.seed ?? 1);
  const [banner, setBanner] = useState(me?.banner ?? 1);
  const [avatar, setAvatar] = useState<string | undefined>(me?.avatar);
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  if (!me) return null;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const url = await toAvatar(f);
    if (url) setAvatar(url); else toast('That picture could not be read. Try a JPG or PNG.', 'warn');
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await act('profile', { name, bio, seed, banner, avatar: avatar ?? null });
    setSaving(false);
  };

  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Profile">
        <form onSubmit={save}>
          <div className="relative mb-12 h-28 overflow-hidden rounded-2xl">
            <GenArt seed={banner} />
            <button type="button" className="btn-ghost absolute right-3 top-3 !bg-black/50 !text-white" onClick={() => setBanner(Math.floor(Math.random() * 999))}><Dices size={16} /> New banner</button>
          </div>
          <div className="-mt-20 mb-4 flex flex-wrap items-end gap-2 pl-4">
            <span className="relative rounded-full ring-4 ring-bg"><Avatar seed={seed} name={name || me.name} src={avatar} size={76} /></span>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
            <button type="button" className="btn-ghost relative" onClick={() => file.current?.click()}><ImageUp size={16} /> Upload photo</button>
            {avatar
              ? <button type="button" className="btn-ghost relative" onClick={() => setAvatar(undefined)}><Trash2 size={16} /> Remove photo</button>
              : <button type="button" className="btn-ghost relative" onClick={() => setSeed(Math.floor(Math.random() * 999))}><Dices size={16} /> New colours</button>}
          </div>
          <div className="space-y-3">
            <label className="block text-sm text-dim">Display name<input className="input mt-1" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
            <label className="block text-sm text-dim">Bio<textarea className="input mt-1" rows={3} value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} /></label>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving' : 'Save profile'}</button>
          </div>
        </form>
      </Section>

      <Section title="Appearance">
        <div className="flex items-center justify-between"><span>Theme: <b>{theme === 'dark' ? 'Dark' : 'Light'}</b></span><ThemeToggle /></div>
      </Section>

      <Section title="Wallet">
        <p className="mb-3 text-sm text-dim">Link a wallet to log in with it and to receive future payouts. Yawp only stores your public address and never asks for a seed phrase or private key.</p>
        <WalletButton />
      </Section>

      <Section title="Password">
        <PasswordForm />
      </Section>

      <Section title="Safety">
        <h3 className="mb-2 font-sans text-sm font-semibold text-dim">Muted accounts</h3>
        {muted.length === 0 && <p className="text-sm text-dim">You have not muted anyone. Use the menu on any yawp to mute its author or report it.</p>}
        {muted.map((id) => (
          <div key={id} className="flex items-center justify-between py-1.5"><span>@{users[id]?.handle ?? 'account'}</span><button className="btn-ghost !py-1.5" onClick={() => toggleMute(id)}>Unmute</button></div>
        ))}
      </Section>

      <Section title="Account">
        <button className="btn-ghost" onClick={async () => { await logout(); router.push('/'); }}><LogOut size={16} /> Log out</button>
      </Section>
    </>
  );
}
