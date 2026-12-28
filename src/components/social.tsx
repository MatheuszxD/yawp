'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import clsx from 'clsx';
import { BadgeCheck, Bookmark, Clapperboard, EyeOff, Flag, Heart, ImageIcon, MessageCircle, MoreHorizontal, Repeat2, Sticker, Trash2, VolumeX, X } from 'lucide-react';
import { useMe, useStore } from '@/lib/store';
import type { Media, Post, User } from '@/lib/types';
import { compact, timeAgo } from '@/lib/utils';
import { BADGES } from '@/lib/gamification';
import { Modal } from './overlays';
import { Avatar, MediaView } from './ui';

const MAX = 500;
const ACCEPT = { image: 'image/jpeg,image/png,image/webp', video: 'video/mp4,video/webm', gif: 'image/gif' };

export function Composer({ autoFocus, onDone, placeholder = 'Say it loud' }: { autoFocus?: boolean; onDone?: () => void; placeholder?: string }) {
  const me = useMe();
  const createPost = useStore((s) => s.createPost);
  const toast = useStore((s) => s.toast);
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | undefined>();
  const [preview, setPreview] = useState<Media | undefined>();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [accept, setAccept] = useState(ACCEPT.image);
  if (!me) return null;

  const pick = (kind: keyof typeof ACCEPT) => { setAccept(ACCEPT[kind]); setTimeout(() => input.current?.click(), 0); };
  const clear = () => { if (preview) URL.revokeObjectURL(preview.url); setFile(undefined); setPreview(undefined); };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const isPhoto = f.type.startsWith('image/') && f.type !== 'image/gif';
    // Photos are resized before upload, so only GIFs and videos need the size check here.
    if (!isPhoto && f.size > 4 * 1024 * 1024) return toast('GIFs and videos can be up to 4 MB. Pick a smaller file.', 'warn');
    clear();
    setFile(f);
    setPreview({ type: f.type.startsWith('video') ? 'video' : f.type === 'image/gif' ? 'gif' : 'image', url: URL.createObjectURL(f) });
  };
  const submit = async () => {
    if (busy || (!text.trim() && !file)) return;
    setBusy(true);
    const ok = await createPost(text, file);
    setBusy(false);
    if (ok) { setText(''); clear(); onDone?.(); }
  };
  const left = MAX - text.length;

  return (
    <div className="flex gap-3 border-b border-line p-5">
      <Avatar seed={me.seed} name={me.name} src={me.avatar} />
      <div className="min-w-0 flex-1">
        <textarea
          autoFocus={autoFocus} value={text} maxLength={MAX} rows={text.length > 90 ? 4 : 2} placeholder={placeholder} aria-label="Write a yawp"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(); }}
          className="w-full resize-none bg-transparent pt-2 font-display text-xl placeholder:text-dim/60 focus:outline-none"
        />
        {preview && (
          <div className="relative">
            <MediaView media={preview} />
            <button className="absolute right-3 top-6 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white" onClick={clear} aria-label="Remove attachment"><X size={16} /></button>
          </div>
        )}
        <div className="mt-3 flex items-center gap-1">
          <input ref={input} type="file" accept={accept} hidden onChange={onFile} />
          <button className="btn-quiet !p-2" onClick={() => pick('image')} aria-label="Attach an image"><ImageIcon size={18} /></button>
          <button className="btn-quiet !p-2" onClick={() => pick('video')} aria-label="Attach a video"><Clapperboard size={18} /></button>
          <button className="btn-quiet !p-2" onClick={() => pick('gif')} aria-label="Attach a GIF"><Sticker size={18} /></button>
          <span className={clsx('num ml-auto text-xs', left < 40 ? 'text-shout' : 'text-dim')}>{left}</span>
          <button className="btn-primary" disabled={busy || (!text.trim() && !file)} onClick={() => void submit()}>{busy ? 'Posting' : 'Post'}</button>
        </div>
      </div>
    </div>
  );
}

export function UserLine({ user, small }: { user: User; small?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className={clsx('truncate font-semibold', small && 'text-sm')}>{user.name}</span>
      {user.verified && <BadgeCheck size={15} className="shrink-0 text-accent" aria-label="Verified" />}
      <span className="num shrink-0 rounded-full bg-raised px-1.5 py-0.5 text-[10px] font-bold text-dim">Lv {user.level}</span>
      <span className="truncate text-sm text-dim">@{user.handle}</span>
    </span>
  );
}

export function BadgePill({ id }: { id: string }) {
  const b = BADGES[id];
  if (!b) return null;
  const tone = { yolk: 'bg-yolk text-night', shout: 'bg-shout text-white', mint: 'bg-mint text-night' }[b.tone];
  return <span className={clsx('rounded-full px-2.5 py-1 text-xs font-bold', tone)}>{b.label}</span>;
}

/** Turns #tags, @handles and web links inside a yawp into links. */
export function renderText(text: string) {
  return text.split(/(#[\p{L}\d_]+|@[a-zA-Z0-9_]{3,20}|https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/gu).map((part, i) => {
    const stop = (e: React.MouseEvent) => e.stopPropagation();
    if (part.startsWith('#')) return <Link key={i} href={`/explore?q=${encodeURIComponent(part)}`} onClick={stop} className="font-semibold text-accent hover:underline">{part}</Link>;
    if (/^@[a-zA-Z0-9_]{3,20}$/.test(part)) return <Link key={i} href={`/u/${part.slice(1).toLowerCase()}`} onClick={stop} className="font-semibold text-accent hover:underline">{part}</Link>;
    if (/^https?:\/\//.test(part)) return <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" onClick={stop} className="break-all text-accent hover:underline">{part.replace(/^https?:\/\/(www\.)?/, '').slice(0, 42)}{part.replace(/^https?:\/\/(www\.)?/, '').length > 42 ? '…' : ''}</a>;
    return part;
  });
}

function Action({ icon, label, count, active, tone, onClick }: { icon: React.ReactNode; label: string; count?: number; active?: boolean; tone: string; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={active} className={clsx('group flex items-center gap-1.5 rounded-full py-1.5 pr-3 text-sm transition', active ? tone : 'text-dim hover:text-ink')}>
      <motion.span whileTap={{ scale: 0.7 }} className="grid h-8 w-8 place-items-center rounded-full transition group-hover:bg-raised">{icon}</motion.span>
      {count !== undefined && <span className="num">{count > 0 ? compact(count) : ''}</span>}
    </button>
  );
}

const REASONS = ['Spam or bot activity', 'Scam or phishing', 'Harassment', 'Asks for seed phrases or keys', 'Something else'];

export function PostCard({ post, detail }: { post: Post; detail?: boolean }) {
  const router = useRouter();
  const author = useStore((s) => s.users[post.authorId]);
  const liked = useStore((s) => s.liked.includes(post.id));
  const reposted = useStore((s) => s.reposted.includes(post.id));
  const saved = useStore((s) => s.bookmarked.includes(post.id));
  const meId = useStore((s) => s.meId);
  const isAdmin = useStore((s) => s.isAdmin);
  const { toggleLike, toggleRepost, toggleBookmark, toggleMute, act } = useStore.getState();
  const remove = async () => { if (await act('deletePost', { id: post.id })) { useStore.setState((s) => ({ posts: s.posts.filter((p) => p.id !== post.id) })); if (detail) router.push('/feed'); } };
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [pop, setPop] = useState(0);
  if (!author) return null;
  const guard = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); if (!meId) return router.push('/signup'); fn(); };

  return (
    <article
      onClick={() => !detail && router.push(`/post/${post.id}`)}
      className={clsx('relative flex gap-3 border-b border-line p-5 transition-colors', !detail && 'cursor-pointer hover:bg-surface/60')}
    >
      <Link href={`/u/${author.handle}`} onClick={(e) => e.stopPropagation()} aria-label={`${author.name}'s profile`}><Avatar seed={author.seed} name={author.name} src={author.avatar} /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link href={`/u/${author.handle}`} onClick={(e) => e.stopPropagation()} className="min-w-0 hover:underline"><UserLine user={author} /></Link>
          <time className="shrink-0 text-sm text-dim" dateTime={new Date(post.createdAt).toISOString()} title={new Date(post.createdAt).toLocaleString()}>{timeAgo(post.createdAt)}</time>
          <div className="relative ml-auto">
            <button className="btn-quiet !p-1.5" onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }} aria-label="More options"><MoreHorizontal size={18} /></button>
            <AnimatePresence>
              {menu && (
                <motion.div initial={{ opacity: 0, scale: 0.9, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="card absolute right-0 top-9 z-10 w-52 origin-top-right overflow-hidden p-1 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                  <button className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm hover:bg-raised" onClick={() => { setMenu(false); setReporting(true); }}><Flag size={16} /> Report this yawp</button>
                  {post.authorId === meId && <button className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm text-shout hover:bg-raised" onClick={() => { setMenu(false); void remove(); }}><Trash2 size={16} /> Delete this yawp</button>}
                  {isAdmin && <button className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm hover:bg-raised" onClick={async () => { setMenu(false); if (await act('adminHidePost', { id: post.id, hidden: true })) useStore.setState((s) => ({ posts: s.posts.filter((p) => p.id !== post.id) })); }}><EyeOff size={16} /> Hide for everyone</button>}
                  {post.authorId !== meId && <button className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm hover:bg-raised" onClick={() => { toggleMute(author.id); setMenu(false); }}><VolumeX size={16} /> Mute @{author.handle}</button>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <p className={clsx('mt-1 whitespace-pre-wrap break-words', detail ? 'font-display text-2xl leading-snug' : 'text-[1.02rem] leading-relaxed')}>{renderText(post.text)}</p>
        {post.media && <MediaView media={post.media} />}
        {detail && (
          <div className="mt-4 border-y border-line py-3 text-sm text-dim">
            <time dateTime={new Date(post.createdAt).toISOString()}>{new Date(post.createdAt).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric', year: 'numeric' })}</time>
            {(post.reposts > 0 || post.likes > 0) && (
              <span className="num mt-2 flex gap-5">
                {post.reposts > 0 && <span><b className="text-ink">{compact(post.reposts)}</b> {post.reposts === 1 ? 'repost' : 'reposts'}</span>}
                {post.likes > 0 && <span><b className="text-ink">{compact(post.likes)}</b> {post.likes === 1 ? 'like' : 'likes'}</span>}
              </span>
            )}
          </div>
        )}
        <div className="-ml-2 mt-2 flex items-center justify-between sm:justify-start sm:gap-6">
          <Action label="Comment" tone="text-accent" count={post.comments} icon={<MessageCircle size={18} />} onClick={(e) => { e.stopPropagation(); router.push(`/post/${post.id}`); }} />
          <Action label="Repost" tone="text-mint" active={reposted} count={post.reposts} icon={<Repeat2 size={18} />} onClick={guard(() => toggleRepost(post.id))} />
          <span className="relative">
            <Action label="Like" tone="text-shout" active={liked} count={post.likes} icon={<Heart size={18} fill={liked ? 'currentColor' : 'none'} />} onClick={guard(() => { if (!liked) setPop((p) => p + 1); toggleLike(post.id); })} />
            <AnimatePresence>
              {pop > 0 && <motion.span key={pop} className="pointer-events-none absolute left-0 top-0 h-8 w-8 rounded-full border-2 border-shout" initial={{ scale: 0.6, opacity: 1 }} animate={{ scale: 2.4, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.55 }} />}
            </AnimatePresence>
          </span>
          <Action label={saved ? 'Remove bookmark' : 'Bookmark'} tone="text-accent" active={saved} icon={<Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />} onClick={guard(() => toggleBookmark(post.id))} />
        </div>
      </div>
      <Modal open={reporting} onClose={() => setReporting(false)} title="Report this yawp">
        <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
          {REASONS.map((r) => (
            <button key={r} className="w-full rounded-2xl border border-line px-4 py-3 text-left text-sm transition hover:bg-raised" onClick={() => { void act('report', { targetType: 'post', targetId: post.id, reason: r }); setReporting(false); }}>{r}</button>
          ))}
          <p className="pt-2 text-xs text-dim">Reports go to the moderation queue for review.</p>
        </div>
      </Modal>
    </article>
  );
}

export function FollowButton({ userId, small }: { userId: string; small?: boolean }) {
  const router = useRouter();
  const meId = useStore((s) => s.meId);
  const on = useStore((s) => s.following.includes(userId));
  const toggle = useStore((s) => s.toggleFollow);
  if (userId === meId) return null;
  return (
    <button onClick={(e) => { e.stopPropagation(); e.preventDefault(); meId ? toggle(userId) : router.push('/signup'); }} className={clsx(on ? 'btn-ghost' : 'btn-primary', small && '!px-4 !py-1.5')}>
      {on ? 'Following' : 'Follow'}
    </button>
  );
}

export function useVisiblePosts() {
  const posts = useStore((s) => s.posts);
  const muted = useStore((s) => s.muted);
  return muted.length ? posts.filter((p) => !muted.includes(p.authorId)) : posts;
}
