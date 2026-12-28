import {
  FIRE_INTERVAL_TICKS,
  PLAYER_SPEED,
  SPEED_PER_LEVEL,
  TICKS_PER_SECOND,
  UPGRADE_MAX_LEVEL,
  UPGRADE_PRICE_STEP,
} from './constants';
import { DEFAULT_PROGRESS } from './state';
import type { GameState } from './types';

export type Upgrade = 'speed' | 'fire';

/** Price of the next level from `level`, or null when the upgrade is maxed. */
export function upgradeCost(level: number): number | null {
  return level >= UPGRADE_MAX_LEVEL ? null : UPGRADE_PRICE_STEP * (level + 1);
}

/** Base movement speed (no boost) at a Movement Speed level. */
export function speedAtLevel(level: number): number {
  return PLAYER_SPEED + SPEED_PER_LEVEL * level;
}

/** Bullets per second (no boost) at an Attack Speed level. */
export function fireRateAtLevel(level: number): number {
  return TICKS_PER_SECOND / (FIRE_INTERVAL_TICKS - level);
}

function levelOf(state: GameState, upgrade: Upgrade): number {
  return upgrade === 'speed' ? state.progress.speedLevel : state.progress.fireLevel;
}

/** Buys the next level if it isn't maxed and the wallet can pay. Returns whether it bought. */
export function buyUpgrade(state: GameState, upgrade: Upgrade): boolean {
  const cost = upgradeCost(levelOf(state, upgrade));
  if (cost === null || state.progress.coins < cost) return false;
  state.progress.coins -= cost;
  if (upgrade === 'speed') state.progress.speedLevel++;
  else state.progress.fireLevel++;
  state.progressRevision++;
  return true;
}

/** Ends the run: opens the shop and banks the final score into the wallet, exactly once. */
export function endRun(state: GameState): void {
  state.phase = 'shop';
  state.lastRunCoins = state.score;
  state.progress.coins += state.score;
  state.progressRevision++;
  state.shopTicks = 0;
  state.resetArmed = false;
}

/** Wipes the wallet and both upgrade levels. */
export function resetProgress(state: GameState): void {
  state.progress = { ...DEFAULT_PROGRESS };
  state.progressRevision++;
  state.resetArmed = false;
}
