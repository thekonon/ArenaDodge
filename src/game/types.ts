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
}

export interface Player extends Vec {
  shielded: boolean;
  /** Ticks of post-shield invulnerability left. */
  invulnerableTicks: number;
}

export type Enemy = Vec;

export interface Pickup extends Vec {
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
}

export const NO_INPUT: Readonly<InputState> = Object.freeze({
  up: false,
  down: false,
  left: false,
  right: false,
  action: false,
});
