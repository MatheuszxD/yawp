'use client';

import { Logo } from '@/components/ui';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <h1 className="text-4xl font-extrabold">Something broke on this page</h1>
        <p className="max-w-sm text-dim">Try again. If it keeps happening, reload the site.</p>
        <button className="btn-primary" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
