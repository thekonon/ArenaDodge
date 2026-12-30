/**
 * When a group with no one in it is removed: 5 minutes after it became empty, a span that goes on
 * counting across a server restart (the time it became empty is saved with the group).
 */

export const EMPTY_GROUP_GRACE_MS = 5 * 60_000;

/** Whether a group empty since `emptySince` (epoch ms; null while someone is in it) is due for removal. */
export function isExpired(emptySince: number | null, now: number, graceMs = EMPTY_GROUP_GRACE_MS): boolean {
  return emptySince !== null && now - emptySince >= graceMs;
}

/**
 * Since when a group loaded at start-up has been empty (nobody is connected after a restart): its saved
 * time, or `now` when it was saved with players in it, before this rule, or with a bad or future time.
 */
export function loadedEmptySince(saved: unknown, now: number): number {
  return typeof saved === 'number' && Number.isFinite(saved) && saved <= now ? saved : now;
}
