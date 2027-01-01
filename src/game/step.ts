import { adventureTick, stepAdventure } from '../adventure/adventure';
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
import { setMap } from './mapChoice';
import { MAP_ORDER } from './maps';
import { activePlayers, isActive, resetShopUi } from './members';
import { bankScore, buyRestore, buyRevive, buyTurret, buyUpgrade, inShopScreen, resetProgress } from './shop';
import { startRun } from './state';
import { toggleTeleportMode } from './teleport';
import { updateTurretPlacement, updateTurrets } from './turrets';
import { buyWall, cancelWall, updateWallPlacement } from './builtWalls';
import { withReplayedPaths } from './walls';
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
  if (state.game === 'adventure') {
    stepAdventure(state, inputFor);
    return;
  }
  if (state.phase === 'start') {
    if (inputFor(0).action) startRun(state);
    return;
  }
  if (state.phase === 'shop' || state.paused) {
    stepShop(state, inputFor);
    return;
  }
  // P (any member's) pauses the run into the shop; this tick passes no game time.
  if (state.players.some((_, i) => inputFor(i).pause)) {
    pauseRun(state);
    return;
  }

  playTick(state, inputFor, true);
}

/**
 * One tick of the run being played. Without `outcomes` it is only the part a browser may show before the
 * server has decided: everyone and everything moves and shoots, but there are no hits on players, pickups,
 * score, waves or run ends, and no boss volley (its spread is random).
 */
function playTick(state: GameState, inputFor: InputFor, outcomes: boolean): void {
  // Boosts count down first, so a boost ends exactly 10 s after it was collected.
  updateBoosts(state);
  state.players.forEach((m, i) => {
    if (!isActive(m)) {
      // Out of the run: nothing left to place a turret with.
      if (m.placing === 'turret') m.placing = null;
      return;
    }
    const input = inputFor(i);
    movePlayer(state, input, m);
    const gun = withAutoFire(state, input, m);
    updateAim(state, gun, m);
    fire(state, gun, m);
    throwGrenade(state, gun, m);
    fireLaser(state, gun, m);
    updateTurretPlacement(state, input, m);
  });
  state.runTicks++;
  if (outcomes) advanceWave(state);
  moveEnemies(state);
  updateShooters(state);
  updateBoss(state, outcomes);
  // After everything moved and before the bullets: enemies touching a turret are gone before they can touch a player.
  updateTurrets(state);
  // Bullet hits come before player–enemy contact, so a point-blank kill saves the player this tick.
  updateBullets(state);
  // Right after the bullets: blast kills score this tick, and cleared enemies can't touch a player.
  updateGrenades(state);
  updateLaserBeams(state);
  if (!outcomes) return;
  updatePowerUps(state);
  // Score is final before collisions, so a death banks exactly the score the shop shows.
  updateScore(state);
  resolveEnemyCollisions(state);
  // Last, so both a bullet kill and a shield removing the final enemy count, and the HUD shows 3 s this frame.
  if (state.phase === 'playing') shortenClearedWave(state);
}

/**
 * Shows a run being played one tick ahead of the server, for a browser's own copy of it (see
 * `src/net/prediction.ts`): the same rules as `step`, without their outcomes. What a kill does to the
 * score, lives and waves is put back, so those stay as the server last said. Does nothing while no run
 * is being played.
 */
export function stepAhead(state: GameState, inputs: readonly InputState[]): void {
  if (state.phase !== 'playing' || state.paused) return;
  if (state.game === 'adventure') {
    // Teleports only depend on where you walk, so they show at once; the end is the server's to tell.
    adventureTick(state, (i) => inputs[i] ?? NO_INPUT, false);
    return;
  }
  const { rng, hits, bossBonus, waveTicks, teleportTo } = state;
  const lives = state.players.map((m) => [m.lives, m.killsTowardLife] as const);
  const inputFor: InputFor = (i) => inputs[i] ?? NO_INPUT;
  withReplayedPaths(() => playTick(state, inputFor, false));
  Object.assign(state, { rng, hits, bossBonus, waveTicks, teleportTo });
  state.players.forEach((m, i) => {
    [m.lives, m.killsTowardLife] = lives[i]!;
    m.pointerWasDown = inputFor(i).pointerDown;
  });
}

/**
 * The shop, after a run or with the run paused: no game time passes. Each member handles their own keys
 * in player order (so two buys on one tick are paid one after the other). Solo starts the next run (or
 * resumes the paused one) on Space; a group starts one when every member is ready, and resumes when
 * every player still in the run is.
 */
function stepShop(state: GameState, inputFor: InputFor): void {
  state.shopTicks++;
  for (const [i, m] of state.players.entries()) {
    stepMemberShop(state, m, inputFor(i));
    if (!inShopScreen(state)) return;
  }
  if (state.mode === 'group' && allReady(state)) leaveShop(state);
}

/** Leaves the shop screen: a paused run continues where it stopped, otherwise a new run starts. */
function leaveShop(state: GameState): void {
  if (state.paused) resumeRun(state);
  else startRun(state);
}

/** Pauses the run into the shop, banking the score so far so it can be spent now. */
function pauseRun(state: GameState): void {
  bankScore(state);
  state.paused = true;
  state.shopTicks = 0;
  for (const m of state.players) {
    resetShopUi(m);
    // A turret ghost doesn't carry into the shop.
    if (m.placing === 'turret') m.placing = null;
  }
}

/** Continues the paused run exactly where it stopped; nothing of the run itself changes. */
function resumeRun(state: GameState): void {
  state.paused = false;
  for (const m of state.players) {
    resetShopUi(m);
    // Only someone who isn't in the run can still be placing a wall now: they get its price back.
    cancelWall(state, m);
  }
}

/**
 * Everyone we wait for is ready (and there is at least one), after the shop's start guard: every
 * member before a new run, only the players still in the run to resume a paused one.
 */
function allReady(state: GameState): boolean {
  const awaited = state.paused ? activePlayers(state) : state.players;
  return state.shopTicks >= SHOP_INPUT_GUARD_TICKS && awaited.length > 0 && awaited.every((m) => m.ready);
}

function stepMemberShop(state: GameState, m: Member, input: InputState): void {
  // Placing a wall takes over the screen: nothing else works until it is placed or cancelled.
  if (m.placing === 'wall') {
    updateWallPlacement(state, input, m);
    return;
  }
  // The map popup takes over likewise: 1–5 choose a map (buying nothing), M or Esc close it.
  if (m.mapMenuOpen) {
    const keys = [input.buy1, input.buy2, input.buy3, input.buy4, input.buy5];
    const chosen = keys.findIndex(Boolean);
    const id = MAP_ORDER[chosen];
    if (id) {
      setMap(state, id);
      m.mapMenuOpen = false;
    } else if (input.mapMenu || input.close) m.mapMenuOpen = false;
    return;
  }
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
  // Only in the shop after a run: a paused run keeps its map.
  if (input.mapMenu && !state.paused) {
    m.mapMenuOpen = true;
    return;
  }
  if (input.teleport) toggleTeleportMode(state);
  // Keys follow the shop's rows: upgrades 1–6, the placeable items 7 and 8, Revive 9 and Restore lives 0.
  if (input.buy1) buyUpgrade(state, 'life');
  if (input.buy2) buyUpgrade(state, 'speed');
  if (input.buy3) buyUpgrade(state, 'fire');
  if (input.buy4) buyUpgrade(state, 'pierce');
  if (input.buy5) buyUpgrade(state, 'cannon');
  if (input.buy6) buyUpgrade(state, 'cannonSpeed');
  if (input.buy7) buyTurret(state, m);
  if (input.buy9) buyRevive(state, m);
  if (input.buy0) buyRestore(state, m);
  if (input.buy8 && buyWall(state, m)) return;
  // In the pause shop P resumes as well as Space; in the shop after a run P does nothing.
  const startPressed = (input.action || (state.paused && input.pause)) && state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
  if (state.mode === 'group') {
    // No reset in a group, so no one can wipe the shared bank; Space toggles your ready mark.
    // A paused run doesn't wait for members who are out or watching, so they have no mark to set.
    if (startPressed && (!state.paused || isActive(m))) m.ready = !m.ready;
    return;
  }
  if (state.paused) {
    // No reset mid-run, so a run can't lose its upgrades halfway.
    if (startPressed) resumeRun(state);
    return;
  }
  if (input.reset) {
    if (m.resetArmed) resetProgress(state, m);
    else m.resetArmed = true;
  }
  if (startPressed) startRun(state);
}
