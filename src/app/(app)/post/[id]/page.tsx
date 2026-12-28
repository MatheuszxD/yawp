'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PostCard, UserLine, renderText } from '@/components/social';
import { Avatar, Empty, PageHeader } from '@/components/ui';
import { useMe, useStore } from '@/lib/store';
import { timeAgo } from '@/lib/utils';

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useMe();
  const post = useStore((s) => s.posts.find((p) => p.id === id));
  const all = useStore((s) => s.comments);
  const comments = all.filter((c) => c.postId === id);
  const users = useStore((s) => s.users);
  const act = useStore((s) => s.act);
  const merge = useStore((s) => s.merge);
  const [text, setText] = useState('');
  const [looked, setLooked] = useState(false);
  const missing = !post;

  // Older yawps are not in the recent window, so fetch this one directly.
  useEffect(() => {
    if (!missing) return;
    fetch(`/api/search?post=${id}`).then((r) => (r.ok ? r.json() : null)).then((d) => d && merge(d)).catch(() => {}).finally(() => setLooked(true));
  }, [missing, id, merge]);

  if (!post && !looked) return <p className="p-10 text-center text-dim">Loading</p>;

  if (!post) return <Empty title="This yawp is gone" hint="It may have been removed, or the link is wrong." action={<Link href="/feed" className="btn-primary">Back to the feed</Link>} />;

  return (
    <>
      <PageHeader title="Yawp" right={<button className="btn-quiet" onClick={() => router.back()}><ArrowLeft size={16} /> Back</button>} />
      <PostCard post={post} detail />
      {me && (
        <form className="flex items-start gap-3 border-b border-line p-5" onSubmit={(e) => { e.preventDefault(); const body = text; setText(''); void act('comment', { postId: post.id, text: body }).then((ok) => { if (!ok) setText(body); }); }}>
          <Avatar seed={me.seed} name={me.name} src={me.avatar} size={36} />
          <div className="flex-1">
            <input className="input" placeholder="Add a comment" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Add a comment" />
            <p className="mt-1.5 text-xs text-dim">Comments of 12 characters or more earn points, up to the daily limit.</p>
          </div>
          <button className="btn-primary" disabled={text.trim().length < 2}>Comment</button>
        </form>
      )}
      <AnimatePresence initial={false}>
        {comments.map((c) => {
          const a = users[c.authorId];
          if (!a) return null;
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 border-b border-line px-5 py-4">
              <Link href={`/u/${a.handle}`}><Avatar seed={a.seed} name={a.name} src={a.avatar} size={36} /></Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><UserLine user={a} small /><span className="text-xs text-dim">{timeAgo(c.createdAt)}</span></div>
                <p className="mt-0.5 whitespace-pre-wrap break-words">{renderText(c.text)}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {comments.length === 0 && <Empty title="No comments yet" hint="Be the first to add something useful." />}
    </>
  );
}
