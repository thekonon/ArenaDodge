import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';
import { spawnWave } from './enemies';
import type { GameState, Progress } from './types';

export const DEFAULT_PROGRESS: Readonly<Progress> = Object.freeze({
  coins: 0,
  speedLevel: 0,
  fireLevel: 0,
  pierceLevel: 0,
  cannonSpeedLevel: 0,
  // Frozen too: the cannon list is only ever replaced, never changed in place.
  cannons: Object.freeze([]) as unknown as number[],
});

export function createInitialState(seed: number, progress: Progress = DEFAULT_PROGRESS): GameState {
  return {
    phase: 'start',
    rng: seed | 0,
    runTicks: 0,
    wave: 1,
    waveTicks: 0,
    score: 0,
    player: {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      shielded: false,
      invulnerableTicks: 0,
      rapidFireTicks: 0,
      speedBoostTicks: 0,
    },
    enemies: [],
    boss: null,
    bossShots: [],
    bossBonus: 0,
    pickup: null,
    pickupTimerTicks: 0,
    bullets: [],
    aimDir: { x: 1, y: 0 },
    fireCooldownTicks: 0,
    shotsFired: 0,
    hits: 0,
    progress: { ...progress, cannons: [...progress.cannons] },
    progressRevision: 0,
    lastRunCoins: 0,
    shopTicks: 0,
    resetArmed: false,
    layoutOpen: false,
    dragCannon: null,
    dragChanged: false,
    pointerWasDown: false,
  };
}

/** Resets everything except the RNG and long-term progress, and begins wave 1. */
export function startRun(state: GameState): void {
  state.phase = 'playing';
  state.runTicks = 0;
  state.wave = 1;
  state.waveTicks = 0;
  state.score = 0;
  state.player.x = ARENA_WIDTH / 2;
  state.player.y = ARENA_HEIGHT / 2;
  state.player.shielded = false;
  state.player.invulnerableTicks = 0;
  state.player.rapidFireTicks = 0;
  state.player.speedBoostTicks = 0;
  state.enemies = [];
  state.boss = null;
  state.bossShots = [];
  state.bossBonus = 0;
  state.pickup = null;
  state.pickupTimerTicks = 0;
  state.bullets = [];
  state.aimDir = { x: 1, y: 0 };
  state.fireCooldownTicks = 0;
  state.shotsFired = 0;
  state.hits = 0;
  state.resetArmed = false;
  state.layoutOpen = false;
  state.dragCannon = null;
  state.dragChanged = false;
  spawnWave(state);
}
