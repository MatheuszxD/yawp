import Link from 'next/link';
import { Logo } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <h1 className="text-4xl font-extrabold">This page does not exist</h1>
        <p className="max-w-sm text-dim">The link may be old or mistyped.</p>
        <Link href="/" className="btn-primary">Go to the home page</Link>
      </div>
    </main>
  );
}
