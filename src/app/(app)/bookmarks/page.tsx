'use client';

import Link from 'next/link';
import { PostCard } from '@/components/social';
import { Empty, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function BookmarksPage() {
  const ids = useStore((s) => s.bookmarked);
  const posts = useStore((s) => s.posts);
  const saved = ids.map((id) => posts.find((p) => p.id === id)).filter((p) => !!p);
  return (
    <>
      <PageHeader title="Bookmarks" sub="Only you can see these" />
      {saved.length === 0
        ? <Empty title="No bookmarks yet" hint="Tap the bookmark on any yawp to keep it here." action={<Link href="/feed" className="btn-primary">Go to the feed</Link>} />
        : saved.map((p) => <PostCard key={p!.id} post={p!} />)}
    </>
  );
}
