import {
  CANNON_DEFAULT_ANGLES,
  CANNON_MAX,
  CANNON_PRICES,
  CANNON_SPEED_MAX_LEVEL,
  CANNON_SPEED_PRICE_STEP,
  FIRE_INTERVAL_TICKS,
  PIERCE_MAX_LEVEL,
  PIERCE_PRICE_STEP,
  PLAYER_SPEED,
  SPEED_PER_LEVEL,
  TICKS_PER_SECOND,
  UPGRADE_MAX_LEVEL,
  UPGRADE_PRICE_STEP,
} from './constants';
import { resetShopUi } from './members';
import { DEFAULT_PROGRESS } from './state';
import type { GameState, Member, Progress } from './types';

export type Upgrade = 'speed' | 'fire' | 'pierce' | 'cannon' | 'cannonSpeed';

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
    case 'cannon':
      return progress.cannons.length >= CANNON_MAX ? null : CANNON_PRICES[progress.cannons.length]!;
    case 'cannonSpeed':
      return levelPrice(progress.cannonSpeedLevel, CANNON_SPEED_MAX_LEVEL, CANNON_SPEED_PRICE_STEP);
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
  else if (upgrade === 'cannonSpeed') p.cannonSpeedLevel++;
  // The list is replaced, never pushed to, so no copy of progress ever shares it.
  else p.cannons = [...p.cannons, CANNON_DEFAULT_ANGLES[p.cannons.length]!];
  state.progressRevision++;
  return true;
}

/** Ends the run: opens the shop and banks the final (team) score into the wallet, exactly once. */
export function endRun(state: GameState): void {
  state.phase = 'shop';
  state.lastRunCoins = state.score;
  state.progress.coins += state.score;
  state.progressRevision++;
  state.shopTicks = 0;
  for (const m of state.players) resetShopUi(m);
}

/** Wipes the wallet and every upgrade, and removes every cannon. */
export function resetProgress(state: GameState, m: Member = state.players[0]!): void {
  state.progress = { ...DEFAULT_PROGRESS, cannons: [] };
  state.progressRevision++;
  m.resetArmed = false;
}
