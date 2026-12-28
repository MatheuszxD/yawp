import { MOCK_EPOCH, REWARDS } from './config';

/**
 * Rewards model
 * -------------
 * pool(epoch)   = fees actually received by the project in the epoch × communitySharePct
 * share(user)   = user points ÷ all points in the epoch, capped at perUserEpochCapPct
 * payout(user)  = pool × share
 *
 * Nothing is promised in advance. If no fees arrive, the pool is zero and so is every payout.
 */

export const poolFor = (feesReceivedSol: number, sharePct = REWARDS.communitySharePct) =>
  Math.max(0, feesReceivedSol) * (sharePct / 100);

export function estimatePayout(userPoints: number, totalPoints: number, poolSol: number) {
  if (totalPoints <= 0 || poolSol <= 0 || userPoints <= 0) return 0;
  const share = Math.min(userPoints / totalPoints, REWARDS.perUserEpochCapPct / 100);
  return poolSol * share;
}

/** Reputation scales points: below the floor you earn nothing from the pool, at 100 you earn full rate. */
export function reputationMultiplier(reputation: number) {
  if (reputation < REWARDS.minReputation) return 0;
  return Math.min(1, 0.5 + (reputation - REWARDS.minReputation) / (2 * (100 - REWARDS.minReputation)));
}

export const xpForLevel = (level: number) => 120 * (level - 1) ** 2;
export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 120)) + 1;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, base, next, progress: (xp - base) / (next - base) };
}

export const currentPoolSol = () => poolFor(MOCK_EPOCH.feesReceivedSol);
export const solPerPoint = () => currentPoolSol() / MOCK_EPOCH.totalPoints;
