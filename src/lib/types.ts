export type MediaType = 'image' | 'video' | 'gif';
export interface Media { type: MediaType; seed?: number; url?: string }

export interface User {
  id: string; handle: string; name: string; bio: string; seed: number; banner: number;
  level: number; reputation: number; followers: number; following: number;
  badges: string[]; joined: string; verified?: boolean; points: number;
  /** Optional image URL. Falls back to the generated gradient avatar. */
  avatar?: string;
}

export interface Post {
  id: string; authorId: string; text: string; media?: Media; createdAt: number;
  likes: number; reposts: number; comments: number; tags: string[];
}

export interface Comment { id: string; postId: string; authorId: string; text: string; createdAt: number; likes: number }

export type NotificationType = 'like' | 'comment' | 'repost' | 'follow' | 'reward' | 'system';
export interface Notification {
  id: string; type: NotificationType; actorId?: string; postId?: string; text: string; createdAt: number; read: boolean;
}

export interface Message { id: string; fromMe: boolean; text: string; createdAt: number }
export interface Conversation { id: string; userId: string; messages: Message[]; unread: number }

export type ActionKind = 'post' | 'comment' | 'like' | 'repost' | 'checkin' | 'engagement';
export interface RewardEvent { id: string; kind: ActionKind | 'mission' | 'achievement'; label: string; points: number; xp: number; createdAt: number }
export interface Payout { id: string; epoch: number; amountSol: number; points: number; createdAt: number; ref: string }
export interface Withdrawal { id: string; amountSol: number; address: string; createdAt: number; status: 'simulated'; ref: string }
export interface Report { id: string; targetType: 'post' | 'user'; targetId: string; reason: string; createdAt: number; status: 'open' }
export interface Toast { id: string; text: string; tone: 'ok' | 'warn' | 'reward' }
export interface Burst { id: string; title: string; sub: string; amount: string }
