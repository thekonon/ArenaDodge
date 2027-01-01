import {
  LIFE_INVULNERABLE_TICKS,
  LIFE_MAX_LEVEL,
  LIFE_PRICES,
  CANNON_DEFAULT_ANGLES,
  CANNON_MAX,
  CANNON_PRICES,
  CANNON_SPEED_MAX_LEVEL,
  CANNON_SPEED_PRICE_STEP,
  FIRE_INTERVAL_TICKS,
  PIERCE_MAX_LEVEL,
  PIERCE_PRICE_STEP,
  PLAYER_SPEED,
  RESTORE_PRICE,
  REVIVE_PRICE,
  SPEED_PER_LEVEL,
  TICKS_PER_SECOND,
  TURRET_MAX_HELD,
  TURRET_PRICE,
  UPGRADE_MAX_LEVEL,
  UPGRADE_PRICE_STEP,
} from './constants';
import { activePlayers, isActive, maxLives, resetShopUi } from './members';
import { DEFAULT_PROGRESS } from './state';
import type { GameState, Member, Progress } from './types';

export type Upgrade = 'speed' | 'fire' | 'pierce' | 'cannon' | 'cannonSpeed' | 'life';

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
    case 'life':
      return progress.lifeLevel >= LIFE_MAX_LEVEL ? null : LIFE_PRICES[progress.lifeLevel]!;
  }
}

/** Whether an upgrade can't be bought yet because it does nothing without a cannon: Cannon Speed, unless it is at its last level. */
export function needsCannon(progress: Progress, upgrade: Upgrade): boolean {
  return upgrade === 'cannonSpeed' && progress.cannons.length === 0 && upgradeCost(progress, upgrade) !== null;
}

/** Base movement speed (no boost) at a Movement Speed level. */
export function speedAtLevel(level: number): number {
  return PLAYER_SPEED + SPEED_PER_LEVEL * level;
}

/** Bullets per second (no boost) at an Attack Speed level. */
export function fireRateAtLevel(level: number): number {
  return TICKS_PER_SECOND / (FIRE_INTERVAL_TICKS - level);
}

/** Buys the next step if there is one, it isn't waiting for a cannon and the wallet can pay. Returns whether it bought. */
export function buyUpgrade(state: GameState, upgrade: Upgrade): boolean {
  const p = state.progress;
  const cost = upgradeCost(p, upgrade);
  if (cost === null || needsCannon(p, upgrade) || p.coins < cost) return false;
  p.coins -= cost;
  if (upgrade === 'speed') p.speedLevel++;
  else if (upgrade === 'fire') p.fireLevel++;
  else if (upgrade === 'pierce') p.pierceLevel++;
  else if (upgrade === 'cannonSpeed') p.cannonSpeedLevel++;
  else if (upgrade === 'life') {
    p.lifeLevel++;
    // Bought during a paused run: everyone still in it gets the new life at once.
    if (state.paused) for (const m of activePlayers(state)) m.lives++;
  }
  // The list is replaced, never pushed to, so no copy of progress ever shares it.
  else p.cannons = [...p.cannons, CANNON_DEFAULT_ANGLES[p.cannons.length]!];
  state.progressRevision++;
  return true;
}

/** Turrets a member holds: in solo they are part of the saved progress, in a group the member's own. */
export function heldTurrets(state: GameState, m: Member): number {
  return state.mode === 'solo' ? state.progress.turrets : m.turrets;
}

/** Sets how many turrets a member holds (solo: in the saved progress, so it is saved too). */
export function setHeldTurrets(state: GameState, m: Member, count: number): void {
  if (state.mode === 'solo') {
    state.progress.turrets = count;
    state.progressRevision++;
  } else {
    m.turrets = count;
  }
}

/** Price of a turret for the member, or null when they already hold the most (MAX). */
export function turretCost(state: GameState, m: Member): number | null {
  return heldTurrets(state, m) >= TURRET_MAX_HELD ? null : TURRET_PRICE;
}

/** Buys a turret for the member from the (shared) wallet if they can hold one more. Returns whether it bought. */
export function buyTurret(state: GameState, m: Member): boolean {
  const cost = turretCost(state, m);
  if (cost === null || state.progress.coins < cost) return false;
  state.progress.coins -= cost;
  setHeldTurrets(state, m, heldTurrets(state, m) + 1);
  state.progressRevision++;
  return true;
}

/** The players who are out of the run and could be revived, the longest out first (then by slot). */
export function outPlayers(state: GameState): Member[] {
  return state.players.filter((m) => m.inRun && m.out).sort((a, b) => (a.outTick ?? 0) - (b.outTick ?? 0) || a.slot - b.slot);
}

/** Price of reviving the longest-out player, or null when no one can be: only in a group's paused run. */
export function reviveCost(state: GameState): number | null {
  return state.mode === 'group' && state.phase === 'playing' && state.paused && outPlayers(state).length > 0 ? REVIVE_PRICE : null;
}

/**
 * Revives the longest-out player from the shared wallet. They come back with one life and 2 s of
 * safety, exactly where a teammate stands (the buyer, or the lowest slot still in the run): always
 * open floor, and players don't block each other. They keep what they carried but no shield or boosts.
 */
export function buyRevive(state: GameState, buyer: Member): boolean {
  const cost = reviveCost(state);
  if (cost === null || state.progress.coins < cost) return false;
  const m = outPlayers(state)[0]!;
  const beside = isActive(buyer) ? buyer : activePlayers(state).sort((a, b) => a.slot - b.slot)[0];
  if (!beside) return false;
  state.progress.coins -= cost;
  state.progressRevision++;
  m.x = beside.x;
  m.y = beside.y;
  m.out = false;
  m.outTick = null;
  m.lives = 1;
  m.invulnerableTicks = LIFE_INVULNERABLE_TICKS;
  m.shielded = false;
  m.rapidFireTicks = 0;
  m.speedBoostTicks = 0;
  m.fireCooldownTicks = 0;
  // Back in the run, so the group waits for them too.
  m.ready = false;
  return true;
}

/** Price of all the lives the member is missing, or null when there are none to get back: only in a paused run, for someone still in it. */
export function restoreCost(state: GameState, m: Member): number | null {
  const missing = maxLives(state) - m.lives;
  return state.phase === 'playing' && state.paused && isActive(m) && missing > 0 ? RESTORE_PRICE * missing : null;
}

/** Gives the member all their missing lives from the (shared) wallet, if it can pay for every one. Returns whether it did. */
export function buyRestore(state: GameState, m: Member): boolean {
  const cost = restoreCost(state, m);
  if (cost === null || state.progress.coins < cost) return false;
  state.progress.coins -= cost;
  state.progressRevision++;
  m.lives = maxLives(state);
  return true;
}

/**
 * Banks the run's score not yet in the wallet (everything since the run started or was last paused),
 * so across any number of pauses every point is banked exactly once.
 */
export function bankScore(state: GameState): void {
  state.progress.coins += Math.max(0, state.score - state.bankedScore);
  state.bankedScore = state.score;
  state.progressRevision++;
}

/** Whether a shop screen is shown: the shop after a run, or a run paused into the shop. */
export function inShopScreen(state: Pick<GameState, 'phase' | 'paused'>): boolean {
  return state.phase === 'shop' || (state.phase === 'playing' && state.paused);
}

/** Ends the run: opens the shop and banks the final (team) score into the wallet, exactly once. */
export function endRun(state: GameState): void {
  state.phase = 'shop';
  state.paused = false;
  // The whole run's score, for the shop's line, though pausing may have banked part of it already.
  state.lastRunCoins = state.score;
  bankScore(state);
  state.shopTicks = 0;
  for (const m of state.players) resetShopUi(m);
}

/** Wipes the wallet and every upgrade, and removes every cannon and held turret. */
export function resetProgress(state: GameState, m: Member = state.players[0]!): void {
  state.progress = { ...DEFAULT_PROGRESS, cannons: [] };
  m.turrets = 0;
  state.progressRevision++;
  m.resetArmed = false;
}
