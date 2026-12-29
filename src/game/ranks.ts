/** Every RANK_STEP total score earns a rank, up to MAX_RANK; each rank adds RANK_BONUS to speed and fire rate. */
export const RANK_STEP = 20_000;
export const MAX_RANK = 10;
export const RANK_BONUS = 0.03;

/** The rank for an account's total score: min(10, floor(total / 20,000)); 0 for nonsense. */
export function rankForTotal(total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.min(MAX_RANK, Math.floor(total / RANK_STEP));
}

/** The multiplier on movement speed and fire rate at a rank: 1 + 0.03 × rank. */
export function rankFactor(rank: number): number {
  return 1 + RANK_BONUS * rank;
}
