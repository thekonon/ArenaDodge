/** Lives earned back during a run: one for every 100 kills, and one for every 5 waves passed. */
import { KILLS_PER_LIFE, WAVES_PER_LIFE } from './constants';
import { activePlayers, isActive, maxLives } from './members';
import type { GameState, Member } from './types';

/** One more life, never above the maximum (a refill at full lives is not kept). */
function gainLife(state: GameState, m: Member): void {
  m.lives = Math.min(maxLives(state), m.lives + 1);
}

/**
 * A kill by the player in slot `owner` (their gun, cannons, grenade, laser or turret removed an enemy
 * or shooter completely, or defeated the boss): every 100th gives them a life. Nobody's (undefined) or
 * a player no longer in the run: nothing.
 */
export function creditKill(state: GameState, owner: number | undefined): void {
  if (owner === undefined) return;
  const m = state.players.find((p) => p.slot === owner);
  if (!m || !isActive(m)) return;
  if (++m.killsTowardLife < KILLS_PER_LIFE) return;
  m.killsTowardLife = 0;
  gainLife(state, m);
}

/** A new wave began: every 5th one passed gives each player still in the run a life. */
export function creditWave(state: GameState): void {
  for (const m of activePlayers(state)) {
    if (++m.wavesTowardLife < WAVES_PER_LIFE) continue;
    m.wavesTowardLife = 0;
    gainLife(state, m);
  }
}
