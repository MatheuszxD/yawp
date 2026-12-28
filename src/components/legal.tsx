import Link from 'next/link';
import { Logo } from './ui';

/** Shared page frame for the Terms and Privacy pages. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/" aria-label="Yawp home"><Logo size={30} /></Link>
      <h1 className="mt-10 text-4xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-dim">Last updated {updated}</p>
      <div className="mt-8 space-y-8 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-dim [&_ul]:space-y-1.5 [&_ul]:text-dim">{children}</div>
      <p className="mt-12 flex gap-4 border-t border-line pt-6 text-sm text-dim"><Link href="/terms" className="hover:text-ink">Terms</Link><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/" className="hover:text-ink">Home</Link></p>
    </main>
  );
}
