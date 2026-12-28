'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { looksAutomated } from '@/lib/antiabuse';
import { useStore } from '@/lib/store';
import { Logo, Rings, useHydrated } from './ui';

/**
 * Prototype auth: creates a local demo session. The password field exists so the flow is real,
 * but its value is never stored or sent anywhere. Swap `signUp` for supabase.auth.signUp / signInWithPassword.
 */
export function AuthScreen({ mode }: { mode: 'signup' | 'login' }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const meId = useStore((s) => s.meId);
  const signUp = useStore((s) => s.signUp);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [error, setError] = useState<string | null>(null);
  const started = useRef(Date.now());

  useEffect(() => { if (hydrated && meId) router.replace('/feed'); }, [hydrated, meId, router]);

  const enter = (n: string, h: string) => { signUp(n, h); router.push('/feed'); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (looksAutomated(trap, started.current)) return setError('That was too fast for a human. Wait a moment and try again.');
    if (mode === 'signup' && !/^[a-z0-9_]{3,20}$/i.test(handle)) return setError('Handles are 3 to 20 letters, numbers or underscores.');
    enter(mode === 'signup' ? name : email.split('@')[0], mode === 'signup' ? handle : email.split('@')[0]);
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
          <label className="block text-sm text-dim">Email<input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          <label className="block text-sm text-dim">Password<input className="input mt-1" type="password" required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
          {/* Honeypot: hidden from people, tempting to bots. */}
          <input tabIndex={-1} aria-hidden autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
          {error && <p className="text-sm text-shout" role="alert">{error}</p>}
          <button className="btn-primary w-full !py-3.5 text-base">{mode === 'signup' ? 'Create account' : 'Log in'}</button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-dim"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <button className="btn-ghost relative w-full overflow-hidden" onClick={() => enter('Demo Voice', 'demo')}>
          <span className="relative h-4 w-4"><Rings count={2} /></span> Explore with a demo account
        </button>

        <p className="mt-5 text-center text-sm text-dim">
          {mode === 'signup' ? <>Already on Yawp? <Link href="/login" className="font-semibold text-accent hover:underline">Log in</Link></> : <>New here? <Link href="/signup" className="font-semibold text-accent hover:underline">Create an account</Link></>}
        </p>
        <p className="mt-4 flex gap-2 text-xs text-dim"><ShieldCheck size={15} className="shrink-0 text-mint" /> Prototype: accounts live only in this browser and your password is not stored. Yawp will never ask for a seed phrase or private key.</p>
      </motion.div>
    </main>
  );
}
