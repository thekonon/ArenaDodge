import { resolveEnemyCollisions } from './collisions';
import { advanceWave, moveEnemies, shortenClearedWave } from './enemies';
import { movePlayer } from './player';
import { updateBoosts, updatePowerUps } from './powerups';
import { updateScore } from './scoring';
import { fire, updateAim, updateBullets } from './shooting';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { buyUpgrade, resetProgress, turnSideGun } from './shop';
import { startRun } from './state';
import type { GameState, InputState } from './types';

/** Advances the game by one fixed tick (1/60 s). Game time only passes while playing. */
export function step(state: GameState, input: InputState): void {
  if (state.phase === 'start') {
    if (input.action) startRun(state);
    return;
  }
  if (state.phase === 'shop') {
    stepShop(state, input);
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
  // Score is final before collisions, so a death banks exactly the score the shop shows.
  updateScore(state);
  resolveEnemyCollisions(state);
  // Last, so both a bullet kill and a shield removing the final enemy count, and the HUD shows 3 s this frame.
  if (state.phase === 'playing') shortenClearedWave(state);
}

/** The shop: no game time passes; only purchases, turning the Side Gun, the reset confirmation and starting the next run. */
function stepShop(state: GameState, input: InputState): void {
  state.shopTicks++;
  if (input.buy1) buyUpgrade(state, 'speed');
  if (input.buy2) buyUpgrade(state, 'fire');
  if (input.buy3) buyUpgrade(state, 'pierce');
  if (input.buy4) buyUpgrade(state, 'sideGun');
  if (input.turnLeft) turnSideGun(state, -1);
  if (input.turnRight) turnSideGun(state, 1);
  if (input.reset) {
    if (state.resetArmed) resetProgress(state);
    else state.resetArmed = true;
  }
  if (input.action && state.shopTicks >= SHOP_INPUT_GUARD_TICKS) startRun(state);
}
