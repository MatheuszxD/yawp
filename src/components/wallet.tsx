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

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.devnet.solana.com';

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

/** Mirrors the adapter's connection into the app store. */
function WalletSync() {
  const { publicKey, connected } = useWallet();
  const setWallet = useStore((s) => s.setWallet);
  useEffect(() => {
    const current = useStore.getState().wallet;
    if (connected && publicKey) {
      const address = publicKey.toBase58();
      if (current?.address !== address) setWallet({ address, mock: false });
    } else if (current && !current.mock) setWallet(null);
  }, [connected, publicKey, setWallet]);
  return null;
}

const DEMO_ADDRESS = 'DEMo1111111111111111111111111111111111111YAWP';

export function WalletButton({ full }: { full?: boolean }) {
  const [open, setOpen] = useState(false);
  const wallet = useStore((s) => s.wallet);
  const setWallet = useStore((s) => s.setWallet);
  const toast = useStore((s) => s.toast);
  const { wallets, select, connect, disconnect, wallet: selected, connected, connecting } = useWallet();
  const wants = useRef(false);

  // After the user picks a wallet, connect once the adapter is selected.
  useEffect(() => {
    if (!wants.current || !selected || connected || connecting) return;
    wants.current = false;
    connect().catch(() => toast('The wallet did not connect. Try again from the wallet itself.', 'warn'));
  }, [selected, connected, connecting, connect, toast]);

  const installed = wallets.filter((w) => w.readyState === WalletReadyState.Installed);

  const disconnectAll = async () => {
    if (wallet && !wallet.mock) await disconnect().catch(() => {});
    setWallet(null);
    setOpen(false);
  };

  return (
    <>
      <button className={full ? 'btn-ghost w-full' : 'btn-ghost'} onClick={() => setOpen(true)}>
        <Wallet size={16} />
        {wallet ? <span className="num">{shortAddr(wallet.address)}</span> : 'Connect wallet'}
        {wallet?.mock && <span className="mock">Demo</span>}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={wallet ? 'Your wallet' : 'Connect a Solana wallet'}>
        {wallet ? (
          <div className="space-y-4">
            <p className="num break-all rounded-2xl bg-bg p-4 text-sm">{wallet.address}</p>
            {wallet.mock && <p className="text-sm text-dim">This is a demo address so you can try the earn flow. It is not a real wallet and cannot receive funds.</p>}
            <button className="btn-ghost w-full" onClick={disconnectAll}>Disconnect</button>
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
            <button className="btn-ghost w-full" onClick={() => { setWallet({ address: DEMO_ADDRESS, mock: true }); setOpen(false); }}>
              Use a demo wallet instead
            </button>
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
