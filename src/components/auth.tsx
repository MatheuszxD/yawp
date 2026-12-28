'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Logo } from './ui';
import { WalletAuthButton } from './wallet';

export function AuthScreen({ mode }: { mode: 'signup' | 'login' }) {
  const router = useRouter();
  const ready = useStore((s) => s.ready);
  const meId = useStore((s) => s.meId);
  const auth = useStore((s) => s.auth);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const password = useRef<HTMLInputElement>(null);
  const started = useRef(Date.now());

  useEffect(() => { if (ready && meId) router.replace('/feed'); }, [ready, meId, router]);
  // A handle picked on the landing page arrives as ?handle=...
  useEffect(() => { const h = new URLSearchParams(window.location.search).get('handle'); if (h) setHandle(h.replace(/[^a-z0-9_]/gi, '').slice(0, 20)); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'signup' && !/^[a-z0-9_]{3,20}$/i.test(handle)) return setError('Handles are 3 to 20 letters, numbers or underscores.');
    setBusy(true);
    // The password goes straight from the field to the server over HTTPS and is stored only as a salted hash.
    const err = await auth({ mode, name, handle, email, password: password.current?.value ?? '', website: trap, elapsed: Date.now() - started.current });
    setBusy(false);
    if (err) return setError(err);
    router.push('/feed');
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-5">
      <span className="absolute -left-24 top-10 h-96 w-96 animate-drift rounded-full bg-shout/20 blur-3xl" />
      <span className="absolute -right-24 bottom-0 h-96 w-96 animate-drift rounded-full bg-yolk/15 blur-3xl [animation-delay:-6s]" />
      <motion.div className="card relative w-full max-w-md p-7 sm:p-9" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }}>
        <Link href="/" aria-label="Yawp home"><Logo /></Link>
        <h1 className="mt-6 text-4xl font-extrabold">{mode === 'signup' ? 'Find your voice' : 'Welcome back'}</h1>
        <p className="mt-1 text-dim">{mode === 'signup' ? 'Takes under a minute. No wallet needed to start.' : 'Log in to pick up your streak.'}</p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === 'signup' && (
            <>
              <label className="block text-sm text-dim">Display name<input className="input mt-1" required value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
              <label className="block text-sm text-dim">Handle
                <span className="relative mt-1 block"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-dim">@</span><input className="input !pl-8" required value={handle} onChange={(e) => { setHandle(e.target.value); setError(null); }} autoComplete="username" /></span>
              </label>
            </>
          )}
          {mode === 'signup'
            ? <label className="block text-sm text-dim">Email<input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            : <label className="block text-sm text-dim">Email or username<input className="input mt-1" type="text" required value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>}
          <label className="block text-sm text-dim">Password<input ref={password} className="input mt-1" type="password" required minLength={8} onChange={() => setError(null)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
          {/* Honeypot: hidden from people, tempting to bots. */}
          <input tabIndex={-1} aria-hidden autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
          {error && <p className="text-sm text-shout" role="alert">{error}</p>}
          <button className="btn-primary w-full !py-3.5 text-base" disabled={busy}>{busy ? 'One moment' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-dim"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <WalletAuthButton
          mode={mode}
          onError={setError}
          onDone={() => router.push('/feed')}
          profile={() => {
            if (mode === 'login') return {};
            if (!name.trim()) { setError('Enter a display name first, then sign up with your wallet.'); return null; }
            if (!/^[a-z0-9_]{3,20}$/i.test(handle)) { setError('Pick a handle first: 3 to 20 letters, numbers or underscores.'); return null; }
            setError(null);
            return { name, handle, website: trap, elapsed: Date.now() - started.current };
          }}
        />
        {mode === 'signup' && <p className="mt-2 text-center text-xs text-dim">With a wallet you only need a display name and a handle. No email or password.</p>}
        {mode === 'signup' && <p className="mt-4 text-center text-xs text-dim">By creating an account you confirm you are 18 or older and agree to the <Link href="/terms" className="text-accent hover:underline">Terms</Link> and <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.</p>}

        <p className="mt-5 text-center text-sm text-dim">
          {mode === 'signup' ? <>Already on Yawp? <Link href="/login" className="font-semibold text-accent hover:underline">Log in</Link></> : <>New here? <Link href="/signup" className="font-semibold text-accent hover:underline">Create an account</Link></>}
        </p>
        <p className="mt-4 flex gap-2 text-xs text-dim"><ShieldCheck size={15} className="shrink-0 text-mint" /> Your password is stored only as a salted hash. Yawp will never ask for a seed phrase or private key.</p>
      </motion.div>
    </main>
  );
}
