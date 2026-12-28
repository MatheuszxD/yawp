'use client';

import { create } from 'zustand';
import type { AppState, Burst, Comment, Conversation, Earn, Media, Notification, Post, Rank, Toast, Trend, User } from './types';
import { uid } from './utils';

/**
 * Client state. The server is the source of truth: `load()` pulls everything from /api/state,
 * and every action posts to /api/rpc, then reloads. Likes, reposts, bookmarks and follows are
 * applied on screen immediately and corrected by the reload if the server disagrees.
 */

interface ActionResult { error?: string; toast?: { text: string; tone: Toast['tone'] }; burst?: Omit<Burst, 'id'>; id?: string }

async function call(url: string, body: unknown): Promise<ActionResult> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return res.ok ? data : { error: data.error ?? 'Something went wrong. Try again.' };
  } catch {
    return { error: 'You appear to be offline. Check your connection and try again.' };
  }
}

interface State {
  ready: boolean; loadError: string | null;
  meId: string | null; isAdmin: boolean;
  users: Record<string, User>;
  posts: Post[]; comments: Comment[];
  liked: string[]; reposted: string[]; bookmarked: string[]; following: string[]; muted: string[];
  notifications: Notification[]; conversations: Conversation[];
  trends: Trend[]; leaderboard: { week: Rank[]; all: Rank[] };
  stats: AppState['stats'];
  earn: Earn | null;
  theme: 'dark' | 'light';
  toasts: Toast[]; burst: Burst | null;

  load: () => Promise<void>;
  merge: (data: { users?: User[]; posts?: Post[]; comments?: Comment[] }) => void;
  auth: (payload: Record<string, unknown>) => Promise<string | null>;
  logout: () => Promise<void>;
  act: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
  createPost: (text: string, file?: File) => Promise<boolean>;
  toggleLike: (id: string) => void;
  toggleRepost: (id: string) => void;
  toggleBookmark: (id: string) => void;
  toggleFollow: (userId: string) => void;
  toggleMute: (userId: string) => void;
  setTheme: (t: State['theme']) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: string) => void;
  clearBurst: () => void;
}

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]);

/** Shrinks photos in the browser so uploads stay small. GIFs and videos are sent as they are. */
async function prepare(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', 0.82));
}

export const useStore = create<State>()((set, get) => {
  const pushToast = (text: string, tone: Toast['tone'] = 'ok') => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => get().dismissToast(id), 4200);
  };

  const bump = (id: string, key: 'likes' | 'reposts', by: number) =>
    set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, [key]: Math.max(0, p[key] + by) } : p)) }));

  let loading: Promise<void> | null = null;
  /** Posts fetched on demand (search, profiles, direct links). Only these survive a reload of the recent window. */
  const extra = new Set<string>();

  return {
    ready: false, loadError: null, meId: null, isAdmin: false, users: {}, posts: [], comments: [],
    liked: [], reposted: [], bookmarked: [], following: [], muted: [],
    notifications: [], conversations: [], trends: [], leaderboard: { week: [], all: [] },
    stats: { members: 0, posts: 0, pointsAwarded: 0 }, earn: null,
    theme: 'dark', toasts: [], burst: null,

    load: () => {
      loading ??= (async () => {
        try {
          const res = await fetch('/api/state', { cache: 'no-store' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          const d = data as AppState;
          set((s) => {
            // Keep profiles and posts fetched on demand (search, profile pages) that are outside the recent window.
            const fresh = new Set(d.posts.map((p) => p.id));
            const users = { ...s.users, ...Object.fromEntries(d.users.map((u) => [u.id, u])) };
            const freshComments = new Set(d.comments.map((c) => c.id));
            return {
              ready: true, loadError: null, meId: d.meId, isAdmin: d.isAdmin, users,
              posts: [...d.posts, ...s.posts.filter((p) => !fresh.has(p.id) && extra.has(p.id))].sort((a, b) => b.createdAt - a.createdAt),
              comments: [...d.comments, ...s.comments.filter((c) => !freshComments.has(c.id) && !fresh.has(c.postId))],
              liked: d.liked, reposted: d.reposted, bookmarked: d.bookmarked, following: d.following, muted: d.muted,
              notifications: d.notifications, conversations: d.conversations, trends: d.trends, leaderboard: d.leaderboard, stats: d.stats, earn: d.earn,
            };
          });
        } catch (e) {
          set((s) => ({ ready: true, loadError: s.posts.length ? null : (e as Error).message || 'Yawp could not load. Check your connection and reload.' }));
        } finally {
          loading = null;
        }
      })();
      return loading;
    },

    merge: (data) => set((s) => {
      const posts = new Map(s.posts.map((p) => [p.id, p]));
      (data.posts ?? []).forEach((p) => { posts.set(p.id, p); extra.add(p.id); });
      const comments = new Map(s.comments.map((c) => [c.id, c]));
      (data.comments ?? []).forEach((c) => comments.set(c.id, c));
      return {
        users: { ...s.users, ...Object.fromEntries((data.users ?? []).map((u) => [u.id, u])) },
        posts: Array.from(posts.values()).sort((a, b) => b.createdAt - a.createdAt),
        comments: Array.from(comments.values()).sort((a, b) => a.createdAt - b.createdAt),
      };
    }),

    auth: async (payload) => {
      const r = await call('/api/auth', payload);
      if (r.error) return r.error;
      await get().load();
      return null;
    },

    logout: async () => {
      await call('/api/auth', { mode: 'logout' });
      set({ meId: null, isAdmin: false, earn: null, liked: [], reposted: [], bookmarked: [], following: [], muted: [], notifications: [], conversations: [] });
    },

    /** Runs a server action, shows its toast or celebration, and resyncs. Returns false on failure. */
    act: async (action, payload = {}) => {
      const r = await call('/api/rpc', { action, ...payload });
      if (r.error) { pushToast(r.error, 'warn'); await get().load(); return false; }
      if (r.toast) pushToast(r.toast.text, r.toast.tone);
      if (r.burst) set({ burst: { id: uid(), ...r.burst } });
      await get().load();
      return true;
    },

    createPost: async (text, file) => {
      let mediaId: string | undefined;
      if (file) {
        try {
          const blob = await prepare(file);
          const res = await fetch('/api/media', { method: 'POST', headers: { 'content-type': blob.type || file.type }, body: blob });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) { pushToast(data.error ?? 'The upload failed. Try again.', 'warn'); return false; }
          mediaId = data.id;
        } catch { pushToast('The upload failed. Check your connection and try again.', 'warn'); return false; }
      }
      return get().act('post', { text, mediaId });
    },

    toggleLike: (id) => { const on = get().liked.includes(id); set((s) => ({ liked: flip(s.liked, id) })); bump(id, 'likes', on ? -1 : 1); void get().act('like', { id }); },
    toggleRepost: (id) => { const on = get().reposted.includes(id); set((s) => ({ reposted: flip(s.reposted, id) })); bump(id, 'reposts', on ? -1 : 1); void get().act('repost', { id }); },
    toggleBookmark: (id) => { set((s) => ({ bookmarked: flip(s.bookmarked, id) })); void get().act('bookmark', { id }); },
    toggleFollow: (userId) => {
      const on = get().following.includes(userId);
      set((s) => ({
        following: flip(s.following, userId),
        users: s.users[userId] ? { ...s.users, [userId]: { ...s.users[userId], followers: Math.max(0, s.users[userId].followers + (on ? -1 : 1)) } } : s.users,
      }));
      void get().act('follow', { userId });
    },
    toggleMute: (userId) => { set((s) => ({ muted: flip(s.muted, userId) })); void get().act('mute', { userId }); },

    setTheme: (theme) => { try { localStorage.setItem('yawp-theme', theme); } catch { /* private mode */ } set({ theme }); },
    toast: pushToast,
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    clearBurst: () => set({ burst: null }),
  };
});

export const useMe = () => useStore((s) => (s.meId ? s.users[s.meId] ?? null : null));
export type { Media };
