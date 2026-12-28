export type Phase = 'start' | 'playing' | 'gameover';

export interface Vec {
  x: number;
  y: number;
}

/** Input for one tick. `action` is true only on the tick Space/Enter was pressed. */
export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  action: boolean;
  /** Space is held (firing). Enter does not fire. */
  fire: boolean;
  /** Last known cursor position over the game, in arena units; null until the cursor has been over it. */
  aim: Vec | null;
}

export interface Player extends Vec {
  shielded: boolean;
  /** Ticks of post-shield invulnerability left. */
  invulnerableTicks: number;
  /** Ticks of Rapid Fire left; active while > 0. */
  rapidFireTicks: number;
  /** Ticks of Speed Boost left; active while > 0. */
  speedBoostTicks: number;
}

export type Enemy = Vec;

export interface Bullet extends Vec {
  /** Velocity in arena units per second, fixed when fired. */
  vx: number;
  vy: number;
}

export type PickupKind = 'shield' | 'rapidFire' | 'speed';

export interface Pickup extends Vec {
  kind: PickupKind;
  /** Ticks since the pickup appeared. */
  ageTicks: number;
}

export interface GameState {
  phase: Phase;
  /** Seeded RNG state (mulberry32). */
  rng: number;
  /** Ticks elapsed in the current run. */
  runTicks: number;
  wave: number;
  /** Ticks elapsed in the current wave. */
  waveTicks: number;
  score: number;
  player: Player;
  enemies: Enemy[];
  pickup: Pickup | null;
  /** Ticks since the last pickup spawn check. */
  pickupTimerTicks: number;
  bullets: Bullet[];
  /** Unit vector the player is aiming along. */
  aimDir: Vec;
  /** Ticks until the gun can fire again. */
  fireCooldownTicks: number;
  /** Enemies destroyed by bullets this run. */
  kills: number;
}

export const NO_INPUT: Readonly<InputState> = Object.freeze({
  up: false,
  down: false,
  left: false,
  right: false,
  action: false,
  fire: false,
  aim: null,
});
