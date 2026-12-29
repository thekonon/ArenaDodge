import { step } from './step';
import { createInitialState, DEFAULT_PROGRESS, startRun } from './state';
import type { Enemy, EnemyTier, GameState, InputState, Progress } from './types';
import { NO_INPUT } from './types';

export function input(keys: Partial<InputState> = {}): InputState {
  return { ...NO_INPUT, ...keys };
}

/** A state already in a run, with a fixed seed. */
export function playingState(seed = 1): GameState {
  const state = createInitialState(seed);
  startRun(state);
  return state;
}

/** An enemy at (x, y); tier 1 (red, one hit) unless given. */
export function enemyAt(x: number, y: number, tier: EnemyTier = 1): Enemy {
  return { x, y, tier };
}

/** Progress with the given fields and defaults for the rest. */
export function progressOf(fields: Partial<Progress>): Progress {
  return { ...DEFAULT_PROGRESS, cannons: [], ...fields };
}

export function runTicks(state: GameState, keys: Partial<InputState>, ticks: number): void {
  const i = input(keys);
  for (let t = 0; t < ticks; t++) step(state, i);
}
