'use client';

import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react';
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, Wallet } from 'lucide-react';
import { useStore } from '@/lib/store';
import { shortAddr } from '@/lib/utils';
import { Modal } from './overlays';

/**
 * Wallet layer. Wallets are discovered through the Wallet Standard, so Phantom, Solflare, Backpack
 * and others appear without bundling an adapter for each. Yawp reads the public key and asks the
 * wallet to sign a short text message to prove ownership. It never asks for a seed phrase or private
 * key, and a message signature cannot move funds.
 */

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';

export function SolanaProviders({ children }: { children: React.ReactNode }) {
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint={RPC}>
      <WalletProvider wallets={wallets} autoConnect>{children}</WalletProvider>
    </ConnectionProvider>
  );
}

/** Universal links that reopen the current page inside a wallet app's built-in browser. */
function deepLink(app: 'phantom' | 'solflare') {
  if (typeof window === 'undefined') return '#';
  const url = encodeURIComponent(window.location.href);
  const ref = encodeURIComponent(window.location.origin);
  return app === 'phantom' ? `https://phantom.app/ul/browse/${url}?ref=${ref}` : `https://solflare.com/ul/v1/browse/${url}?ref=${ref}`;
}

export type Proof = { address: string; nonce: string; signature: string };

/**
 * Connects a wallet if needed, then has it sign a one-time message from the server.
 * `start(purpose)` opens the picker when no wallet is connected and resolves through `onProof`.
 */
export function useWalletProof(onProof: (proof: Proof) => void | Promise<void>, onError: (message: string) => void) {
  const { wallets, select, connect, wallet: selected, connected, connecting, publicKey, signMessage } = useWallet();
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<string | null>(null);
  const handlers = useRef({ onProof, onError });
  handlers.current = { onProof, onError };

  const prove = useCallback(async (purpose: string) => {
    if (!publicKey) return;
    if (!signMessage) return handlers.current.onError('This wallet cannot sign messages. Try Phantom, Solflare or Backpack.');
    setBusy(true);
    try {
      const address = publicKey.toBase58();
      const res = await fetch('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'wallet_nonce', address, purpose }) });
      const challenge = await res.json();
      if (!res.ok) return handlers.current.onError(challenge.error ?? 'Could not start the wallet sign-in. Try again.');
      const signed = await signMessage(new TextEncoder().encode(challenge.message));
      await handlers.current.onProof({ address, nonce: challenge.nonce, signature: btoa(String.fromCharCode(...signed)) });
    } catch {
      handlers.current.onError('The signature request was cancelled or failed. Try again.');
    } finally {
      setBusy(false);
    }
  }, [publicKey, signMessage]);

  // After the user picks a wallet, connect it, then continue with the signature.
  useEffect(() => {
    if (!pending.current || !selected) return;
    if (connected && publicKey) { const purpose = pending.current; pending.current = null; void prove(purpose); return; }
    if (!connecting) connect().catch(() => { pending.current = null; handlers.current.onError('The wallet did not connect. Try again from the wallet itself.'); });
  }, [selected, connected, connecting, publicKey, connect, prove]);

  const start = (purpose: string) => {
    if (connected && publicKey) return void prove(purpose);
    pending.current = purpose;
    setPicker(true);
  };

  const installed = wallets.filter((w) => w.readyState === WalletReadyState.Installed);
  const pickerModal = (
    <Modal open={picker} onClose={() => { setPicker(false); if (!selected) pending.current = null; }} title="Choose a Solana wallet">
      <div className="space-y-3">
        {installed.map((w) => (
          <button key={w.adapter.name} type="button" className="flex w-full items-center gap-3 rounded-2xl border border-line p-3 text-left transition hover:bg-raised"
            onClick={() => { select(w.adapter.name); setPicker(false); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.adapter.icon} alt="" className="h-8 w-8 rounded-lg" />
            <span className="font-semibold">{w.adapter.name}</span>
            <span className="ml-auto text-xs text-mint">Detected</span>
          </button>
        ))}
        {installed.length === 0 && (
          <>
            <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-dim">
              No Solana wallet was found in this browser. On a computer, install Phantom, Solflare or Backpack and reload. On a phone, open Yawp inside your wallet app:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <a className="btn-ghost" href={deepLink('phantom')}>Open in Phantom</a>
              <a className="btn-ghost" href={deepLink('solflare')}>Open in Solflare</a>
            </div>
          </>
        )}
        <p className="flex gap-2 pt-2 text-xs text-dim">
          <ShieldCheck size={16} className="shrink-0 text-mint" />
          Yawp never asks for your seed phrase or private key. You will sign a short text message, which is free and cannot move funds.
        </p>
      </div>
    </Modal>
  );

  return { start, busy: busy || connecting, pickerModal };
}

/** Sign-in or sign-up with a wallet, used on the auth screens. */
export function WalletAuthButton({ mode, profile, onError, onDone }: {
  mode: 'login' | 'signup'; profile?: () => Record<string, unknown> | null; onError: (m: string) => void; onDone: () => void;
}) {
  const auth = useStore((s) => s.auth);
  const { start, busy, pickerModal } = useWalletProof(async (proof) => {
    const err = await auth({ mode: 'wallet', ...proof, ...(profile?.() ?? {}) });
    if (err) onError(err); else onDone();
  }, onError);
  return (
    <>
      <button type="button" className="btn-ghost w-full" disabled={busy} onClick={() => { if (mode === 'signup' && !profile?.()) return; start(mode); }}>
        <Wallet size={16} /> {busy ? 'Check your wallet' : mode === 'signup' ? 'Sign up with a Solana wallet' : 'Log in with a Solana wallet'}
      </button>
      {pickerModal}
    </>
  );
}

/** Set or change the password. Members who forgot it can confirm with their linked wallet instead. */
export function PasswordForm() {
  const hasPassword = useStore((s) => s.earn?.hasPassword ?? false);
  const linked = useStore((s) => s.earn?.wallet ?? null);
  const { act, toast } = useStore.getState();
  const current = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLInputElement>(null);
  const clear = () => { if (current.current) current.current.value = ''; if (next.current) next.current.value = ''; };
  const { start, busy, pickerModal } = useWalletProof(async (proof) => {
    if (await act('password', { ...proof, next: next.current?.value ?? '' })) clear();
  }, (m) => toast(m, 'warn'));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act('password', { current: current.current?.value ?? '', next: next.current?.value ?? '' })) clear();
  };
  const viaWallet = () => {
    if ((next.current?.value ?? '').length < 8) return toast('Type a new password of at least 8 characters first.', 'warn');
    start('link');
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      {hasPassword && <label className="block text-sm text-dim">Current password<input ref={current} className="input mt-1" type="password" autoComplete="current-password" /></label>}
      <label className="block text-sm text-dim">New password<input ref={next} className="input mt-1" type="password" minLength={8} required autoComplete="new-password" /></label>
      <div className="flex flex-wrap gap-2">
        {hasPassword && <button className="btn-primary">Change password</button>}
        {linked && <button type="button" className={hasPassword ? 'btn-ghost' : 'btn-primary'} disabled={busy} onClick={viaWallet}>{hasPassword ? 'Forgot it? Confirm with wallet' : 'Set password with wallet'}</button>}
      </div>
      {!hasPassword && !linked && <p className="text-sm text-dim">Link a wallet first to set a password.</p>}
      <p className="text-xs text-dim">{hasPassword ? 'If you forget your password, a linked wallet lets you set a new one.' : 'A password lets you log in with your username when your wallet is not at hand.'}</p>
      {pickerModal}
    </form>
  );
}

/** Shows the wallet linked to the signed-in account and lets the member link or remove one. */
export function WalletButton({ full }: { full?: boolean }) {
  const [open, setOpen] = useState(false);
  const meId = useStore((s) => s.meId);
  const saved = useStore((s) => s.earn?.wallet ?? null);
  const { act, toast } = useStore.getState();
  const { disconnect } = useWallet();
  const { start, busy, pickerModal } = useWalletProof(async (proof) => { await act('wallet', proof); }, (m) => toast(m, 'warn'));

  const remove = async () => {
    if (await act('wallet', { address: null })) { await disconnect().catch(() => {}); setOpen(false); }
  };

  return (
    <>
      <button className={full ? 'btn-ghost w-full' : 'btn-ghost'} disabled={busy} onClick={() => (saved ? setOpen(true) : meId ? start('link') : toast('Log in first, then link your wallet.', 'warn'))}>
        <Wallet size={16} />
        {saved ? <span className="num">{shortAddr(saved)}</span> : busy ? 'Check your wallet' : 'Link wallet'}
      </button>
      {pickerModal}
      <Modal open={open} onClose={() => setOpen(false)} title="Your wallet">
        <div className="space-y-4">
          <p className="num break-all rounded-2xl bg-bg p-4 text-sm">{saved}</p>
          <p className="text-sm text-dim">This wallet is linked to your account. You can log in with it, and future payouts will be sent to it.</p>
          <button className="btn-ghost w-full" onClick={remove}>Remove this wallet</button>
        </div>
      </Modal>
    </>
  );
}
