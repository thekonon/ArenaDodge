import { updateBoss } from './boss';
import { resolveEnemyCollisions } from './collisions';
import { advanceWave, moveEnemies, shortenClearedWave } from './enemies';
import { throwGrenade, updateGrenades } from './grenades';
import { fireLaser, updateLaserBeams } from './laser';
import { movePlayer } from './player';
import { updateBoosts, updatePowerUps } from './powerups';
import { updateScore } from './scoring';
import { updateShooters } from './shooters';
import { fire, updateAim, updateBullets, withAutoFire } from './shooting';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { closeLayout, openLayout, updateLayoutPointer } from './layout';
import { isActive } from './members';
import { buyUpgrade, resetProgress } from './shop';
import { startRun } from './state';
import type { GameState, InputState, Member } from './types';
import { NO_INPUT } from './types';

type InputFor = (index: number) => InputState;

/**
 * Advances the game by one fixed tick (1/60 s). Game time only passes while playing. `inputs` holds
 * one input per entry of `state.players`, in the same order (a single input is player 0's in solo);
 * a missing one counts as no keys pressed.
 */
export function step(state: GameState, inputs: InputState | readonly InputState[]): void {
  const list = (Array.isArray(inputs) ? inputs : [inputs]) as readonly InputState[];
  const inputFor: InputFor = (i) => list[i] ?? NO_INPUT;
  const players = [...state.players];
  stepPhase(state, inputFor);
  // Remembered every tick, so the popup can tell a fresh mouse press from a held button.
  players.forEach((m, i) => (m.pointerWasDown = inputFor(i).pointerDown));
}

function stepPhase(state: GameState, inputFor: InputFor): void {
  if (state.phase === 'start') {
    if (inputFor(0).action) startRun(state);
    return;
  }
  if (state.phase === 'shop') {
    stepShop(state, inputFor);
    return;
  }

  // Boosts count down first, so a boost ends exactly 10 s after it was collected.
  updateBoosts(state);
  state.players.forEach((m, i) => {
    if (!isActive(m)) return;
    const input = inputFor(i);
    movePlayer(state, input, m);
    const gun = withAutoFire(state, input, m);
    updateAim(state, gun, m);
    fire(state, gun, m);
    throwGrenade(state, gun, m);
    fireLaser(state, gun, m);
  });
  state.runTicks++;
  advanceWave(state);
  moveEnemies(state);
  updateShooters(state);
  updateBoss(state);
  // Bullet hits come before player–enemy contact, so a point-blank kill saves the player this tick.
  updateBullets(state);
  // Right after the bullets: blast kills score this tick, and cleared enemies can't touch a player.
  updateGrenades(state);
  updateLaserBeams(state);
  updatePowerUps(state);
  // Score is final before collisions, so a death banks exactly the score the shop shows.
  updateScore(state);
  resolveEnemyCollisions(state);
  // Last, so both a bullet kill and a shield removing the final enemy count, and the HUD shows 3 s this frame.
  if (state.phase === 'playing') shortenClearedWave(state);
}

/**
 * The shop: no game time passes. Each member handles their own keys in player order (so two buys on
 * one tick are paid one after the other). Solo starts the next run on Space; a group starts it when
 * every member is ready.
 */
function stepShop(state: GameState, inputFor: InputFor): void {
  state.shopTicks++;
  for (const [i, m] of state.players.entries()) {
    stepMemberShop(state, m, inputFor(i));
    if (state.phase !== 'shop') return;
  }
  if (state.mode === 'group' && allReady(state)) startRun(state);
}

/** Every member is ready (and there is at least one), after the shop's start guard. */
function allReady(state: GameState): boolean {
  return state.shopTicks >= SHOP_INPUT_GUARD_TICKS && state.players.length > 0 && state.players.every((m) => m.ready);
}

function stepMemberShop(state: GameState, m: Member, input: InputState): void {
  // The cannon layout popup takes over: only closing it and dragging work, so Space can't start a run.
  if (m.layoutOpen) {
    if (input.layout || input.close) closeLayout(state, m);
    else updateLayoutPointer(state, input, m);
    return;
  }
  if (input.layout) {
    openLayout(state, m);
    if (m.layoutOpen) return;
  }
  if (input.buy1) buyUpgrade(state, 'speed');
  if (input.buy2) buyUpgrade(state, 'fire');
  if (input.buy3) buyUpgrade(state, 'pierce');
  if (input.buy4) buyUpgrade(state, 'cannon');
  if (input.buy5) buyUpgrade(state, 'cannonSpeed');
  const startPressed = input.action && state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
  if (state.mode === 'group') {
    // No reset in a group, so no one can wipe the shared bank; Space toggles your ready mark.
    if (startPressed) m.ready = !m.ready;
    return;
  }
  if (input.reset) {
    if (m.resetArmed) resetProgress(state, m);
    else m.resetArmed = true;
  }
  if (startPressed) startRun(state);
}
