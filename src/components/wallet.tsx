'use client';

import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react';
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, Wallet } from 'lucide-react';
import { useStore } from '@/lib/store';
import { shortAddr } from '@/lib/utils';
import { Modal } from './overlays';

/**
 * Wallet layer. Wallets are discovered through the Wallet Standard, so Phantom, Solflare, Backpack
 * and others appear without bundling an adapter for each. Yawp only ever reads the public key and,
 * later, asks for message signatures. It never asks for a seed phrase or private key.
 */

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';

export function SolanaProviders({ children }: { children: React.ReactNode }) {
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint={RPC}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletSync />
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}

/** Saves the connected public address to the signed-in profile, and clears it on disconnect. */
function WalletSync() {
  const { publicKey, connected } = useWallet();
  const meId = useStore((s) => s.meId);
  const saved = useStore((s) => s.earn?.wallet ?? null);
  const act = useStore((s) => s.act);
  const address = connected && publicKey ? publicKey.toBase58() : null;
  useEffect(() => {
    if (meId && address && address !== saved) void act('wallet', { address });
  }, [meId, address, saved, act]);
  return null;
}

export function WalletButton({ full }: { full?: boolean }) {
  const [open, setOpen] = useState(false);
  const meId = useStore((s) => s.meId);
  const saved = useStore((s) => s.earn?.wallet ?? null);
  const { act, toast } = useStore.getState();
  const { wallets, select, connect, disconnect, wallet: selected, connected, connecting, publicKey } = useWallet();
  const wants = useRef(false);
  const address = saved ?? (connected && publicKey ? publicKey.toBase58() : null);

  // After the user picks a wallet, connect once the adapter is selected.
  useEffect(() => {
    if (!wants.current || !selected || connected || connecting) return;
    wants.current = false;
    connect().catch(() => toast('The wallet did not connect. Try again from the wallet itself.', 'warn'));
  }, [selected, connected, connecting, connect, toast]);

  const installed = wallets.filter((w) => w.readyState === WalletReadyState.Installed);

  const disconnectAll = async () => {
    await disconnect().catch(() => {});
    if (meId) await act('wallet', { address: null });
    setOpen(false);
  };

  return (
    <>
      <button className={full ? 'btn-ghost w-full' : 'btn-ghost'} onClick={() => setOpen(true)}>
        <Wallet size={16} />
        {address ? <span className="num">{shortAddr(address)}</span> : 'Connect wallet'}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={address ? 'Your wallet' : 'Connect a Solana wallet'}>
        {address ? (
          <div className="space-y-4">
            <p className="num break-all rounded-2xl bg-bg p-4 text-sm">{address}</p>
            <p className="text-sm text-dim">This public address is saved to your profile for future payouts.</p>
            <button className="btn-ghost w-full" onClick={disconnectAll}>Disconnect and remove</button>
          </div>
        ) : (
          <div className="space-y-3">
            {installed.map((w) => (
              <button key={w.adapter.name} className="flex w-full items-center gap-3 rounded-2xl border border-line p-3 text-left transition hover:bg-raised"
                onClick={() => { wants.current = true; select(w.adapter.name); setOpen(false); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.adapter.icon} alt="" className="h-8 w-8 rounded-lg" />
                <span className="font-semibold">{w.adapter.name}</span>
                <span className="ml-auto text-xs text-mint">Detected</span>
              </button>
            ))}
            {installed.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-dim">
                No Solana wallet was found in this browser. Install Phantom, Solflare or Backpack, then reload this page.
              </p>
            )}
            <p className="flex gap-2 pt-2 text-xs text-dim">
              <ShieldCheck size={16} className="shrink-0 text-mint" />
              Yawp never asks for your seed phrase or private key. Connecting only shares your public address.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
