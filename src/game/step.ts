import { resolveEnemyCollisions } from './collisions';
import { advanceWave, moveEnemies } from './enemies';
import { movePlayer } from './player';
import { updateBoosts, updatePowerUps } from './powerups';
import { updateScore } from './scoring';
import { fire, updateAim, updateBullets } from './shooting';
import { startRun } from './state';
import type { GameState, InputState } from './types';

/** Advances the game by one fixed tick (1/60 s). Game time only passes while playing. */
export function step(state: GameState, input: InputState): void {
  if (state.phase !== 'playing') {
    if (input.action) startRun(state);
    return;
  }

  // Boosts count down first, so a boost ends exactly 10 s after it was collected.
  updateBoosts(state);
  movePlayer(state, input);
  updateAim(state, input);
  fire(state, input);
  state.runTicks++;
  advanceWave(state);
  moveEnemies(state);
  // Bullet hits come before player–enemy contact, so a point-blank kill saves the player this tick.
  updateBullets(state);
  updatePowerUps(state);
  resolveEnemyCollisions(state);
  updateScore(state);
}
