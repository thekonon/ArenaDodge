import { TICKS_PER_SECOND, WAVE_DURATION_TICKS, WAVE_WARNING_SECONDS } from './constants';
import type { GameState } from './types';

/** Whole seconds until the next wave starts, rounded up: 15 at the start of a wave, never 0. */
export function secondsUntilNextWave(state: GameState): number {
  return Math.ceil((WAVE_DURATION_TICKS - state.waveTicks) / TICKS_PER_SECOND);
}

/** True during the final seconds before the next wave, when the HUD shows the countdown in the warning colour. */
export function isWaveWarning(state: GameState): boolean {
  return secondsUntilNextWave(state) <= WAVE_WARNING_SECONDS;
}
