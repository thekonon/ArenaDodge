import { TICKS_PER_SECOND, WAVE_DURATION_TICKS, WAVE_WARNING_SECONDS } from './constants';
import type { GameState, PickupKind } from './types';

/** Whole seconds until the next wave starts, rounded up: 15 at the start of a wave, never 0. */
export function secondsUntilNextWave(state: GameState): number {
  return Math.ceil((WAVE_DURATION_TICKS - state.waveTicks) / TICKS_PER_SECOND);
}

export interface ActiveBoost {
  kind: Exclude<PickupKind, 'shield'>;
  /** Whole seconds remaining, rounded up. */
  seconds: number;
}

/** Active boosts for the HUD, in a fixed order (Rapid Fire, then Speed Boost). */
export function activeBoosts(state: GameState): ActiveBoost[] {
  const boosts: ActiveBoost[] = [];
  const p = state.player;
  if (p.rapidFireTicks > 0) boosts.push({ kind: 'rapidFire', seconds: Math.ceil(p.rapidFireTicks / TICKS_PER_SECOND) });
  if (p.speedBoostTicks > 0) boosts.push({ kind: 'speed', seconds: Math.ceil(p.speedBoostTicks / TICKS_PER_SECOND) });
  return boosts;
}

/** The boss's health for the HUD bar, or null when no boss is alive. */
export function bossHealth(state: GameState): { hp: number; max: number } | null {
  return state.boss ? { hp: state.boss.hp, max: state.boss.maxHp } : null;
}

/** True during the final seconds before the next wave, when the HUD shows the countdown in the warning colour. */
export function isWaveWarning(state: GameState): boolean {
  return secondsUntilNextWave(state) <= WAVE_WARNING_SECONDS;
}
