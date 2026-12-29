import { SCORE_PER_HIT, SCORE_PER_SECOND, SCORE_PER_WAVE, TICKS_PER_SECOND } from './constants';
import type { GameState } from './types';

/** Score = 10 per whole second survived + 100 per wave completed + 25 per bullet hit (enemy tier or boss health) + boss kill bonuses. */
export function updateScore(state: GameState): void {
  const wholeSeconds = Math.floor(state.runTicks / TICKS_PER_SECOND);
  state.score =
    wholeSeconds * SCORE_PER_SECOND + (state.wave - 1) * SCORE_PER_WAVE + state.hits * SCORE_PER_HIT + state.bossBonus;
}
