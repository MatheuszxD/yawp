import type { ActionKind } from './types';

export interface Mission { id: string; title: string; kind: ActionKind; target: number; xp: number; points: number }

export const DAILY_MISSIONS: Mission[] = [
  { id: 'm-checkin', title: 'Check in today', kind: 'checkin', target: 1, xp: 20, points: 5 },
  { id: 'm-post', title: 'Post one yawp', kind: 'post', target: 1, xp: 40, points: 15 },
  { id: 'm-comment', title: 'Leave three comments', kind: 'comment', target: 3, xp: 45, points: 15 },
  { id: 'm-like', title: 'Like five yawps', kind: 'like', target: 5, xp: 25, points: 5 },
  { id: 'm-repost', title: 'Repost something worth hearing', kind: 'repost', target: 1, xp: 20, points: 5 },
];

export interface AchievementState {
  postCount: number; commentCount: number; likesGiven: number; streak: number; walletConnected: boolean; level: number; following: number;
}
export interface Achievement { id: string; title: string; desc: string; icon: string; test: (s: AchievementState) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-yawp', title: 'First yawp', desc: 'Post for the first time', icon: 'megaphone', test: (s) => s.postCount >= 1 },
  { id: 'chorus', title: 'Chorus', desc: 'Post ten yawps', icon: 'audio', test: (s) => s.postCount >= 10 },
  { id: 'good-listener', title: 'Good listener', desc: 'Leave five comments', icon: 'ear', test: (s) => s.commentCount >= 5 },
  { id: 'generous', title: 'Generous', desc: 'Like twenty-five yawps', icon: 'heart', test: (s) => s.likesGiven >= 25 },
  { id: 'streak-3', title: 'Warm throat', desc: 'Keep a three-day streak', icon: 'flame', test: (s) => s.streak >= 3 },
  { id: 'streak-7', title: 'Full voice', desc: 'Keep a seven-day streak', icon: 'zap', test: (s) => s.streak >= 7 },
  { id: 'plugged-in', title: 'Plugged in', desc: 'Connect a Solana wallet', icon: 'wallet', test: (s) => s.walletConnected },
  { id: 'crowd', title: 'Found your crowd', desc: 'Follow five people', icon: 'users', test: (s) => s.following >= 5 },
  { id: 'level-5', title: 'Loud', desc: 'Reach level 5', icon: 'trophy', test: (s) => s.level >= 5 },
];

export const BADGES: Record<string, { label: string; tone: 'yolk' | 'shout' | 'mint' }> = {
  og: { label: 'Day one', tone: 'yolk' },
  top10: { label: 'Top 10', tone: 'shout' },
  streak30: { label: '30-day streak', tone: 'mint' },
  mod: { label: 'Community mod', tone: 'mint' },
  builder: { label: 'Builder', tone: 'yolk' },
  newcomer: { label: 'New voice', tone: 'shout' },
};

export const COMMUNITY_MILESTONES = [
  { label: '10,000 members', current: 8420, target: 10000, reward: 'Everyone active that week gets the Ten Thousand badge' },
  { label: '1M yawps posted', current: 612000, target: 1000000, reward: 'One-off bonus epoch from the community reserve' },
  { label: '500 SOL paid to members', current: 287, target: 500, reward: 'Member vote on the next feature' },
];

export const WEEKLY_COMPETITION = {
  title: 'Best explainer of the week',
  brief: 'Explain one thing you know well in a single yawp. Most bookmarked wins.',
  prize: 'Bonus share of the weekly pool, split across the top 25',
  endsInHours: 61,
  tag: 'explainit',
};
