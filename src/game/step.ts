import { resolveEnemyCollisions } from './collisions';
import { advanceWave, moveEnemies } from './enemies';
import { movePlayer } from './player';
import { updatePowerUps } from './powerups';
import { updateScore } from './scoring';
import { startRun } from './state';
import type { GameState, InputState } from './types';

/** Advances the game by one fixed tick (1/60 s). Game time only passes while playing. */
export function step(state: GameState, input: InputState): void {
  if (state.phase !== 'playing') {
    if (input.action) startRun(state);
    return;
  }

  movePlayer(state, input);
  state.runTicks++;
  advanceWave(state);
  moveEnemies(state);
  updatePowerUps(state);
  resolveEnemyCollisions(state);
  updateScore(state);
}
