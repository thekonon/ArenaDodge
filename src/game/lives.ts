/** Lives earned back during a run: one for every 100 kills, and one for every 5 waves passed. */
import { KILLS_PER_LIFE_BANDS, WAVES_PER_LIFE } from './constants';
import { activePlayers, isActive, maxLives } from './members';
import type { GameState, Member } from './types';

/** The kills a life takes during `wave`: 100, then 200 from wave 20, then 400 from wave 31. */
export function killsPerLife(wave: number): number {
  let kills: number = KILLS_PER_LIFE_BANDS[0].kills;
  for (const band of KILLS_PER_LIFE_BANDS) if (wave >= band.fromWave) kills = band.kills;
  return kills;
}

/** One more life, never above the maximum (a refill at full lives is not kept). */
function gainLife(state: GameState, m: Member): void {
  m.lives = Math.min(maxLives(state), m.lives + 1);
}

/**
 * A kill by the player in slot `owner` (their gun, cannons, grenade, laser or turret removed an enemy
 * or shooter completely, or defeated the boss): reaching the current wave's kills per life gives them
 * a life and starts the count again (kills already counted carry over when that number goes up). Nobody's (undefined) or
 * a player no longer in the run: nothing.
 */
export function creditKill(state: GameState, owner: number | undefined): void {
  // An adventure has no score or lives to earn.
  if (owner === undefined || state.game === 'adventure') return;
  const m = state.players.find((p) => p.slot === owner);
  if (!m || !isActive(m)) return;
  if (++m.killsTowardLife < killsPerLife(state.wave)) return;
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
