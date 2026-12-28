import {
  FIRE_INTERVAL_TICKS,
  PIERCE_MAX_LEVEL,
  PIERCE_PRICE_STEP,
  PLAYER_SPEED,
  SIDE_GUN_ANGLE_STEP,
  SIDE_GUN_PRICE,
  SPEED_PER_LEVEL,
  TICKS_PER_SECOND,
  UPGRADE_MAX_LEVEL,
  UPGRADE_PRICE_STEP,
} from './constants';
import { DEFAULT_PROGRESS } from './state';
import type { GameState, Progress } from './types';

export type Upgrade = 'speed' | 'fire' | 'pierce' | 'sideGun';

function levelPrice(level: number, max: number, step: number): number | null {
  return level >= max ? null : step * (level + 1);
}

/** Price of the next step of an upgrade, or null when there is nothing left to buy (MAX / OWNED). */
export function upgradeCost(progress: Progress, upgrade: Upgrade): number | null {
  switch (upgrade) {
    case 'speed':
      return levelPrice(progress.speedLevel, UPGRADE_MAX_LEVEL, UPGRADE_PRICE_STEP);
    case 'fire':
      return levelPrice(progress.fireLevel, UPGRADE_MAX_LEVEL, UPGRADE_PRICE_STEP);
    case 'pierce':
      return levelPrice(progress.pierceLevel, PIERCE_MAX_LEVEL, PIERCE_PRICE_STEP);
    case 'sideGun':
      return progress.sideGun ? null : SIDE_GUN_PRICE;
  }
}

/** Base movement speed (no boost) at a Movement Speed level. */
export function speedAtLevel(level: number): number {
  return PLAYER_SPEED + SPEED_PER_LEVEL * level;
}

/** Bullets per second (no boost) at an Attack Speed level. */
export function fireRateAtLevel(level: number): number {
  return TICKS_PER_SECOND / (FIRE_INTERVAL_TICKS - level);
}

/** Buys the next step if there is one and the wallet can pay. Returns whether it bought. */
export function buyUpgrade(state: GameState, upgrade: Upgrade): boolean {
  const p = state.progress;
  const cost = upgradeCost(p, upgrade);
  if (cost === null || p.coins < cost) return false;
  p.coins -= cost;
  if (upgrade === 'speed') p.speedLevel++;
  else if (upgrade === 'fire') p.fireLevel++;
  else if (upgrade === 'pierce') p.pierceLevel++;
  else p.sideGun = true;
  state.progressRevision++;
  return true;
}

/**
 * Turns the Side Gun 15° clockwise (dir 1) or anticlockwise (dir −1), wrapping within 15–345 so
 * it never points along the main gun. Does nothing unless the Side Gun is owned.
 */
export function turnSideGun(state: GameState, dir: 1 | -1): void {
  const p = state.progress;
  if (!p.sideGun) return;
  const max = 360 - SIDE_GUN_ANGLE_STEP;
  let angle = p.sideAngle + dir * SIDE_GUN_ANGLE_STEP;
  if (angle > max) angle = SIDE_GUN_ANGLE_STEP;
  if (angle < SIDE_GUN_ANGLE_STEP) angle = max;
  p.sideAngle = angle;
  state.progressRevision++;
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

/** Wipes the wallet and every upgrade; the Side Gun goes back to not owned at 180°. */
export function resetProgress(state: GameState): void {
  state.progress = { ...DEFAULT_PROGRESS };
  state.progressRevision++;
  state.resetArmed = false;
}
