'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { checkPost } from './antiabuse';
import { REWARDS } from './config';
import { ACHIEVEMENTS, DAILY_MISSIONS } from './gamification';
import { MOCK_COMMENTS, MOCK_CONVERSATIONS, MOCK_NOTIFICATIONS, MOCK_PAYOUTS, MOCK_POSTS, MOCK_REPLIES, MOCK_USERS } from './mock';
import { levelFromXp, reputationMultiplier } from './rewards';
import type { ActionKind, Burst, Comment, Conversation, Media, Notification, Payout, Post, Report, RewardEvent, Toast, User, Withdrawal } from './types';
import { extractTags, todayKey, uid } from './utils';

/**
 * Local mock backend. Every action here maps to one Supabase call (see src/lib/supabase.ts and
 * supabase/schema.sql), so swapping the persistence layer does not touch the UI.
 */

type Counters = Record<ActionKind, number> & { date: string; claimed: string[]; points: number };
const freshCounters = (): Counters => ({ date: todayKey(), post: 0, comment: 0, like: 0, repost: 0, checkin: 0, engagement: 0, claimed: [], points: 0 });

interface State {
  meId: string | null;
  users: Record<string, User>;
  posts: Post[];
  comments: Comment[];
  liked: string[]; likedEver: string[]; reposted: string[]; bookmarked: string[]; following: string[]; muted: string[];
  notifications: Notification[];
  conversations: Conversation[];
  theme: 'dark' | 'light';
  wallet: { address: string; mock: boolean } | null;
  points: number; xp: number; streak: number; lastCheckIn: string | null;
  counters: Counters;
  totals: { post: number; comment: number; like: number };
  achievements: string[];
  ledger: RewardEvent[]; payouts: Payout[]; withdrawals: Withdrawal[]; balance: number;
  reports: Report[];
  toasts: Toast[]; burst: Burst | null;

  signUp: (name: string, handle: string) => void;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'bio' | 'seed' | 'banner'>>) => void;
  createPost: (text: string, media?: Media) => boolean;
  toggleLike: (id: string) => void;
  toggleRepost: (id: string) => void;
  toggleBookmark: (id: string) => void;
  addComment: (postId: string, text: string) => boolean;
  toggleFollow: (userId: string) => void;
  toggleMute: (userId: string) => void;
  sendMessage: (userId: string, text: string) => void;
  openConversation: (id: string) => void;
  markAllRead: () => void;
  simulateEngagement: () => void;
  checkIn: () => void;
  claimMission: (id: string) => void;
  setWallet: (w: State['wallet']) => void;
  withdraw: (amount: number) => string | null;
  report: (targetType: Report['targetType'], targetId: string, reason: string) => void;
  setTheme: (t: State['theme']) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: string) => void;
  clearBurst: () => void;
  resetDemo: () => void;
}

const seedUsers = () => Object.fromEntries(MOCK_USERS.map((u) => [u.id, u]));
const initial = () => ({
  meId: null as string | null,
  users: seedUsers(),
  posts: MOCK_POSTS, comments: MOCK_COMMENTS,
  liked: [] as string[], likedEver: [] as string[], reposted: [] as string[], bookmarked: [] as string[],
  following: ['u1', 'u3', 'u6'], muted: [] as string[],
  notifications: MOCK_NOTIFICATIONS, conversations: MOCK_CONVERSATIONS,
  wallet: null as State['wallet'],
  points: 0, xp: 0, streak: 0, lastCheckIn: null as string | null,
  counters: freshCounters(), totals: { post: 0, comment: 0, like: 0 },
  achievements: [] as string[],
  ledger: [] as RewardEvent[], payouts: MOCK_PAYOUTS, withdrawals: [] as Withdrawal[],
  balance: +MOCK_PAYOUTS.reduce((a, p) => a + p.amountSol, 0).toFixed(4),
  reports: [] as Report[],
  toasts: [] as Toast[], burst: null as Burst | null,
});

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const pushToast = (text: string, tone: Toast['tone'] = 'ok') => {
        const id = uid();
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
        setTimeout(() => get().dismissToast(id), 4200);
      };

      /** Grants points and XP for an action, honouring daily caps and reputation. */
      const award = (kind: ActionKind) => {
        const s = get();
        const me = s.meId ? s.users[s.meId] : null;
        if (!me) return;
        const rule = REWARDS.actions[kind];
        const c = s.counters.date === todayKey() ? { ...s.counters } : freshCounters();
        const capped = c[kind] >= rule.dailyCap;
        c[kind] += 1;
        const points = capped ? 0 : Math.round(rule.points * reputationMultiplier(me.reputation));
        const xp = capped ? 0 : rule.xp;
        c.points += points;
        grant({ kind, label: capped ? `${rule.label} (daily limit reached)` : rule.label, points, xp }, c);
      };

      const grant = (e: Pick<RewardEvent, 'kind' | 'label' | 'points' | 'xp'>, counters?: Counters) => {
        const s = get();
        const before = levelFromXp(s.xp).level;
        const xp = s.xp + e.xp;
        const after = levelFromXp(xp).level;
        const event: RewardEvent = { ...e, id: uid(), createdAt: Date.now() };
        set({
          xp, points: s.points + e.points,
          counters: counters ?? s.counters,
          ledger: e.points || e.xp ? [event, ...s.ledger].slice(0, 200) : s.ledger,
          users: s.meId ? { ...s.users, [s.meId]: { ...s.users[s.meId], level: after, points: s.points + e.points } } : s.users,
        });
        if (after > before) set({ burst: { id: uid(), title: `Level ${after}`, sub: 'You levelled up. Keep going.', amount: `+${e.xp} XP` } });
        checkAchievements();
      };

      const checkAchievements = () => {
        const s = get();
        const state = {
          postCount: s.totals.post, commentCount: s.totals.comment, likesGiven: s.totals.like, streak: s.streak,
          walletConnected: !!s.wallet, level: levelFromXp(s.xp).level, following: s.following.length,
        };
        const fresh = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.test(state));
        if (!fresh.length) return;
        set({ achievements: [...s.achievements, ...fresh.map((a) => a.id)] });
        const a = fresh[0];
        set({ burst: { id: uid(), title: a.title, sub: `Achievement unlocked: ${a.desc.toLowerCase()}.`, amount: '+50 XP' } });
        fresh.forEach((f) => grant({ kind: 'achievement', label: `Achievement: ${f.title}`, points: 0, xp: 50 }));
      };

      const bump = (id: string, key: 'likes' | 'reposts' | 'comments', by: number) =>
        set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, [key]: Math.max(0, p[key] + by) } : p)) }));

      return {
        ...initial(),
        theme: 'dark',

        signUp: (name, handle) => {
          const id = 'me';
          const me: User = {
            id, name: name.trim() || 'New voice', handle: handle.trim().replace(/[^a-z0-9_]/gi, '').toLowerCase() || 'newvoice',
            bio: 'Just got here. Warming up.', seed: Math.floor(Math.random() * 900) + 100, banner: Math.floor(Math.random() * 900),
            level: 1, reputation: 62, followers: 0, following: 3, badges: ['newcomer'], joined: todayKey(), points: 0,
          };
          set((s) => ({ meId: id, users: { ...s.users, [id]: me } }));
        },
        logout: () => set({ meId: null }),
        updateProfile: (patch) => set((s) => (s.meId ? { users: { ...s.users, [s.meId]: { ...s.users[s.meId], ...patch } } } : s)),

        createPost: (text, media) => {
          const s = get();
          if (!s.meId) return false;
          const verdict = checkPost(text, s.posts.filter((p) => p.authorId === s.meId));
          if (!verdict.ok) { pushToast(verdict.reason!, 'warn'); return false; }
          const post: Post = { id: 'p-' + uid(), authorId: s.meId, text: text.trim(), media, createdAt: Date.now(), likes: 0, reposts: 0, comments: 0, tags: extractTags(text) };
          set({ posts: [post, ...s.posts], totals: { ...s.totals, post: s.totals.post + 1 } });
          award('post');
          pushToast('Posted. Points added to this week’s tally.', 'reward');
          return true;
        },

        toggleLike: (id) => {
          const s = get();
          const on = s.liked.includes(id);
          set({ liked: on ? s.liked.filter((x) => x !== id) : [...s.liked, id] });
          bump(id, 'likes', on ? -1 : 1);
          // Only the first like on a post counts, so like/unlike cycling earns nothing.
          if (!on && !s.likedEver.includes(id)) {
            set((st) => ({ likedEver: [...st.likedEver, id], totals: { ...st.totals, like: st.totals.like + 1 } }));
            award('like');
          }
        },
        toggleRepost: (id) => {
          const s = get();
          const on = s.reposted.includes(id);
          set({ reposted: on ? s.reposted.filter((x) => x !== id) : [...s.reposted, id] });
          bump(id, 'reposts', on ? -1 : 1);
          if (!on) { award('repost'); pushToast('Reposted to your followers.'); }
        },
        toggleBookmark: (id) => set((s) => ({ bookmarked: s.bookmarked.includes(id) ? s.bookmarked.filter((x) => x !== id) : [id, ...s.bookmarked] })),

        addComment: (postId, text) => {
          const s = get();
          if (!s.meId || text.trim().length < 2) return false;
          const mine = s.comments.filter((c) => c.authorId === s.meId);
          if (mine.some((c) => c.postId === postId && c.text.trim().toLowerCase() === text.trim().toLowerCase())) {
            pushToast('You already left that comment here.', 'warn'); return false;
          }
          const c: Comment = { id: 'c-' + uid(), postId, authorId: s.meId, text: text.trim(), createdAt: Date.now(), likes: 0 };
          set({ comments: [...s.comments, c], totals: { ...s.totals, comment: s.totals.comment + 1 } });
          bump(postId, 'comments', 1);
          // Very short comments are allowed but do not earn: "meaningful" has a floor.
          if (text.trim().length >= 12) award('comment');
          return true;
        },

        toggleFollow: (userId) => {
          const s = get();
          const on = s.following.includes(userId);
          const target = s.users[userId];
          set({
            following: on ? s.following.filter((x) => x !== userId) : [...s.following, userId],
            users: { ...s.users, [userId]: { ...target, followers: target.followers + (on ? -1 : 1) } },
          });
          checkAchievements();
        },
        toggleMute: (userId) => set((s) => ({ muted: s.muted.includes(userId) ? s.muted.filter((x) => x !== userId) : [...s.muted, userId] })),

        sendMessage: (userId, text) => {
          const msg = { id: uid(), fromMe: true, text: text.trim(), createdAt: Date.now() };
          set((s) => {
            const existing = s.conversations.find((c) => c.userId === userId);
            const rest = s.conversations.filter((c) => c.userId !== userId);
            const conv: Conversation = existing ? { ...existing, messages: [...existing.messages, msg] } : { id: 'd-' + uid(), userId, unread: 0, messages: [msg] };
            return { conversations: [conv, ...rest] };
          });
          // Mock reply so the thread feels alive. Replace with a Supabase Realtime subscription.
          setTimeout(() => {
            const reply = { id: uid(), fromMe: false, text: MOCK_REPLIES[Math.floor(Math.random() * MOCK_REPLIES.length)], createdAt: Date.now() };
            set((s) => ({ conversations: s.conversations.map((c) => (c.userId === userId ? { ...c, messages: [...c.messages, reply] } : c)) }));
          }, 1600 + Math.random() * 1500);
        },
        openConversation: (id) => set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, unread: 0 } : c)) })),
        markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

        /** Stand-in for a realtime channel: another member interacts with you. */
        simulateEngagement: () => {
          const s = get();
          if (!s.meId) return;
          const others = MOCK_USERS.filter((u) => !s.muted.includes(u.id));
          const actor = others[Math.floor(Math.random() * others.length)];
          const mine = s.posts.filter((p) => p.authorId === s.meId);
          let n: Notification;
          if (mine.length && Math.random() < 0.75) {
            const post = mine[Math.floor(Math.random() * mine.length)];
            const type = Math.random() < 0.7 ? 'like' : 'repost';
            bump(post.id, type === 'like' ? 'likes' : 'reposts', 1);
            n = { id: uid(), type, actorId: actor.id, postId: post.id, text: type === 'like' ? 'liked your yawp' : 'reposted your yawp', createdAt: Date.now(), read: false };
            award('engagement');
          } else {
            n = { id: uid(), type: 'follow', actorId: actor.id, text: 'followed you', createdAt: Date.now(), read: false };
            set((st) => ({ users: { ...st.users, me: { ...st.users.me, followers: st.users.me.followers + 1 } } }));
          }
          set((st) => ({ notifications: [n, ...st.notifications].slice(0, 80) }));
          pushToast(`${actor.name} ${n.text}`);
        },

        checkIn: () => {
          const s = get();
          const today = todayKey();
          if (s.lastCheckIn === today) return;
          const yesterday = todayKey(new Date(Date.now() - 86400_000));
          const streak = s.lastCheckIn === yesterday ? s.streak + 1 : 1;
          set({ lastCheckIn: today, streak });
          award('checkin');
          set({ burst: { id: uid(), title: `${streak}-day streak`, sub: streak === 1 ? 'Streak started. Come back tomorrow to keep it.' : 'Streak kept. See you tomorrow.', amount: `+${REWARDS.actions.checkin.xp} XP` } });
        },

        claimMission: (id) => {
          const s = get();
          const m = DAILY_MISSIONS.find((x) => x.id === id);
          const c = s.counters.date === todayKey() ? s.counters : freshCounters();
          if (!m || c.claimed.includes(id) || c[m.kind] < m.target) return;
          const next = { ...c, claimed: [...c.claimed, id], points: c.points + m.points };
          grant({ kind: 'mission', label: `Mission: ${m.title}`, points: m.points, xp: m.xp }, next);
          set({ burst: { id: uid(), title: 'Mission complete', sub: m.title, amount: `+${m.xp} XP  +${m.points} pts` } });
        },

        setWallet: (wallet) => {
          const had = get().wallet?.address;
          set({ wallet });
          if (wallet && wallet.address !== had) pushToast(wallet.mock ? 'Demo wallet connected.' : 'Wallet connected.');
          checkAchievements();
        },

        withdraw: (amount) => {
          const s = get();
          if (!s.wallet) return 'Connect a wallet first.';
          if (!(amount >= REWARDS.minWithdrawSol)) return `The minimum withdrawal is ${REWARDS.minWithdrawSol} SOL.`;
          if (amount > s.balance) return 'That is more than your available balance.';
          const w: Withdrawal = { id: uid(), amountSol: amount, address: s.wallet.address, createdAt: Date.now(), status: 'simulated', ref: 'MOCK-TX-' + uid().toUpperCase() };
          set({ balance: +(s.balance - amount).toFixed(4), withdrawals: [w, ...s.withdrawals] });
          set({ burst: { id: uid(), title: 'Withdrawal simulated', sub: 'No funds moved. This prototype has no on-chain payouts yet.', amount: `${amount.toFixed(3)} SOL` } });
          return null;
        },

        report: (targetType, targetId, reason) => {
          set((s) => ({ reports: [{ id: uid(), targetType, targetId, reason, createdAt: Date.now(), status: 'open' }, ...s.reports] }));
          pushToast('Report sent to moderators.');
        },

        setTheme: (theme) => set({ theme }),
        toast: pushToast,
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        clearBurst: () => set({ burst: null }),
        resetDemo: () => set((s) => ({ ...initial(), theme: s.theme })),
      };
    },
    {
      name: 'yawp-demo-v1',
      partialize: (s) => {
        const { toasts, burst, ...rest } = s;
        // Uploaded media uses in-memory object URLs, which do not survive a reload.
        return { ...rest, posts: rest.posts.map((p) => (p.media?.url?.startsWith('blob:') ? { ...p, media: undefined } : p)) };
      },
    },
  ),
);

export const useMe = () => useStore((s) => (s.meId ? s.users[s.meId] : null));
export const todaysCounters = (c: Counters) => (c.date === todayKey() ? c : freshCounters());
