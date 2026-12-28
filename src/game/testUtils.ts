import { step } from './step';
import { createInitialState, startRun } from './state';
import type { Enemy, EnemyTier, GameState, InputState } from './types';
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

export function runTicks(state: GameState, keys: Partial<InputState>, ticks: number): void {
  const i = input(keys);
  for (let t = 0; t < ticks; t++) step(state, i);
}
