import type { ActionKind } from './types';

/** Everything an operator is expected to tune lives in this file or in .env. */

const pct = Number(process.env.NEXT_PUBLIC_COMMUNITY_SHARE_PCT ?? 50);

export const BRAND = {
  name: 'Yawp',
  slogan: 'Loud pays.',
  postNoun: 'yawp',
};

export const TOKEN = {
  name: 'Yawp',
  ticker: 'YAWP',
  /** Empty until the token exists. Never hard-code a guess here. */
  contractAddress: process.env.NEXT_PUBLIC_TOKEN_CA ?? '',
  chartUrl: process.env.NEXT_PUBLIC_TOKEN_CHART_URL ?? '',
  buyUrl: process.env.NEXT_PUBLIC_TOKEN_BUY_URL ?? '',
  supply: 1_000_000_000,
  /** Fill in the real allocation before publishing it, e.g. { label: 'Public liquidity', pct: 80, note: '' }. Empty hides the chart. */
  tokenomics: [] as { label: string; pct: number; note: string }[],
};

/** Flip to true only when fees are being received and paid out on-chain. Until then the app shows points, never balances. */
export const PAYOUTS_LIVE = false;

export const REWARDS = {
  /** Share of fees actually received by the project that funds the community pool. */
  communitySharePct: Math.min(100, Math.max(0, Number.isFinite(pct) ? pct : 50)),
  /** The remainder of received fees is split between these. */
  remainderSplit: [
    { label: 'Product and infrastructure', share: 0.6 },
    { label: 'Moderation and safety', share: 0.2 },
    { label: 'Treasury reserve', share: 0.2 },
  ],
  epochDays: 7,
  /** No single account can take more than this share of one epoch's pool. */
  perUserEpochCapPct: 2,
  /** Accounts under this reputation earn XP but no pool points. */
  minReputation: 30,
  actions: {
    post: { points: 20, xp: 25, dailyCap: 8, label: 'Posted a yawp' },
    comment: { points: 8, xp: 10, dailyCap: 20, label: 'Left a comment' },
    like: { points: 1, xp: 2, dailyCap: 50, label: 'Liked a yawp' },
    repost: { points: 3, xp: 5, dailyCap: 15, label: 'Reposted a yawp' },
    checkin: { points: 10, xp: 20, dailyCap: 1, label: 'Daily check-in' },
    engagement: { points: 4, xp: 6, dailyCap: 60, label: 'Someone engaged with your yawp' },
  } satisfies Record<ActionKind, { points: number; xp: number; dailyCap: number; label: string }>,
};
