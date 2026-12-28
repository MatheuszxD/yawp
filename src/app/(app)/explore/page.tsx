'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Search, TrendingUp } from 'lucide-react';
import { FollowButton, PostCard, UserLine, useVisiblePosts } from '@/components/social';
import { Avatar, Empty, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';
import { compact } from '@/lib/utils';

function Explore() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get('q') ?? '';
  const [q, setQ] = useState(initial);
  useEffect(() => setQ(initial), [initial]);
  const posts = useVisiblePosts();
  const users = useStore((s) => s.users);
  const trends = useStore((s) => s.trends);
  const merge = useStore((s) => s.merge);
  const term = q.trim().toLowerCase();

  // Results come from what is already loaded, then the server fills in older matches.
  useEffect(() => {
    if (term.length < 2) return;
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`).then((r) => (r.ok ? r.json() : null)).then((d) => d && merge(d)).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [term, merge]);

  const results = useMemo(() => {
    if (!term) return null;
    const tag = term.startsWith('#') ? term.slice(1) : null;
    return {
      people: tag ? [] : Object.values(users).filter((u) => u.name.toLowerCase().includes(term) || u.handle.includes(term.replace('@', ''))),
      posts: posts.filter((p) => (tag ? p.tags.includes(tag) : p.text.toLowerCase().includes(term))),
    };
  }, [term, posts, users]);

  return (
    <>
      <PageHeader title="Explore" sub="Search people, yawps and tags" />
      <form className="relative m-5" role="search" onSubmit={(e) => { e.preventDefault(); router.replace(`/explore?q=${encodeURIComponent(q)}`); }}>
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
        <input autoFocus className="input !rounded-full !py-3.5 !pl-12 text-base" placeholder="Try a #tag or a name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search Yawp" />
      </form>

      {!results && (
        <section className="px-5 pb-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><TrendingUp size={18} /> Trending now</h2>
          {trends.length === 0 && <Empty title="Nothing is trending yet" hint="Tags start trending as people use them. Add a #tag to your next yawp." />}
          <div className="grid gap-3 sm:grid-cols-2">
            {trends.map((t, i) => (
              <Link key={t.tag} href={`/explore?q=${encodeURIComponent('#' + t.tag)}`} className="card group flex items-center justify-between p-4 transition hover:-translate-y-0.5 hover:border-accent">
                <span>
                  <span className="block font-display text-xl font-bold">#{t.tag}</span>
                  <span className="num text-sm text-dim">{compact(t.posts)} yawps</span>
                </span>
                <span className="num font-display text-4xl font-extrabold text-line transition group-hover:text-yolk">{i + 1}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {results && (
        <>
          {results.people.length > 0 && (
            <section className="border-b border-line px-5 pb-4">
              <h2 className="mb-2 text-sm font-semibold text-dim">People</h2>
              {results.people.map((u) => (
                <Link key={u.id} href={`/u/${u.handle}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-surface">
                  <Avatar seed={u.seed} name={u.name} src={u.avatar} />
                  <span className="min-w-0 flex-1"><UserLine user={u} /><span className="block truncate text-sm text-dim">{u.bio}</span></span>
                  <FollowButton userId={u.id} small />
                </Link>
              ))}
            </section>
          )}
          {results.posts.map((p) => <PostCard key={p.id} post={p} />)}
          {results.people.length + results.posts.length === 0 && <Empty title={`Nothing found for “${q}”`} hint="Check the spelling, or try a different word or #tag." />}
        </>
      )}
    </>
  );
}

export default function ExplorePage() {
  return <Suspense><Explore /></Suspense>;
}
