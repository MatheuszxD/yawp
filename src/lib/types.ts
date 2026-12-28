export type MediaType = 'image' | 'video' | 'gif';
export interface Media { type: MediaType; url: string }

export interface User {
  id: string; handle: string; name: string; bio: string; seed: number; banner: number;
  /** Optional image (small data URL). Falls back to the generated gradient avatar. */
  avatar?: string;
  level: number; reputation: number; followers: number; following: number;
  badges: string[]; joined: string; verified?: boolean;
  /** Points earned this week. */
  points: number;
}

export interface Post {
  id: string; authorId: string; text: string; media?: Media; createdAt: number;
  likes: number; reposts: number; comments: number; tags: string[];
}

export interface Comment { id: string; postId: string; authorId: string; text: string; createdAt: number }

export type NotificationType = 'like' | 'comment' | 'repost' | 'follow' | 'reward' | 'system';
export interface Notification {
  id: string; type: NotificationType; actorId?: string; postId?: string; text: string; createdAt: number; read: boolean;
}

export interface Message { id: string; fromMe: boolean; text: string; createdAt: number }
export interface Conversation { id: string; userId: string; messages: Message[]; unread: number }

export type ActionKind = 'post' | 'comment' | 'like' | 'repost' | 'checkin' | 'engagement';
export interface RewardEvent { id: string; kind: string; label: string; points: number; xp: number; createdAt: number }
export interface Toast { id: string; text: string; tone: 'ok' | 'warn' | 'reward' }
export interface Burst { id: string; title: string; sub: string; amount: string }

export interface Trend { tag: string; posts: number }
export interface Rank { userId: string; pts: number }

export interface Earn {
  xp: number; today: number; week: number; total: number;
  streak: number; checkedInToday: boolean;
  counters: Record<ActionKind, number>;
  claimed: string[]; achievements: string[];
  ledger: RewardEvent[];
  series: { day: string; points: number; engagement: number }[];
  rank: number; wallet: string | null; hasPassword: boolean;
}

/** Everything the client needs, returned by GET /api/state. */
export interface AppState {
  meId: string | null;
  isAdmin: boolean;
  users: User[]; posts: Post[]; comments: Comment[];
  liked: string[]; reposted: string[]; bookmarked: string[]; following: string[]; muted: string[];
  notifications: Notification[]; conversations: Conversation[];
  trends: Trend[]; leaderboard: { week: Rank[]; all: Rank[] };
  stats: { members: number; posts: number; pointsAwarded: number };
  earn: Earn | null;
}

export interface AdminReport {
  id: string; reason: string; status: 'open' | 'actioned' | 'dismissed'; createdAt: number; reporter: string;
  targetType: 'post' | 'user'; targetId: string;
  post?: { text: string; author: string; authorId: string; hidden: boolean };
  user?: { handle: string; suspended: boolean };
}
export interface AdminMember { id: string; handle: string; name: string; suspended: boolean; verified: boolean; isAdmin: boolean; createdAt: number; posts: number }
export interface AdminData { reports: AdminReport[]; members: AdminMember[]; hidden: { id: string; text: string; author: string }[] }
