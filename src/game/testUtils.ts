import { addMember } from './group';
import { step } from './step';
import { createInitialState, DEFAULT_PROGRESS, startRun } from './state';
import type { Enemy, EnemyTier, GameState, InputState, MapId, Member, Progress } from './types';
import { NO_INPUT } from './types';

export function input(keys: Partial<InputState> = {}): InputState {
  return { ...NO_INPUT, ...keys };
}

/** A state already in a run, with a fixed seed, on the given map (the old single-screen arena unless told). */
export function playingState(seed = 1, mapId: MapId = 'classic'): GameState {
  const state = createInitialState(seed, DEFAULT_PROGRESS, 'solo', mapId);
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

/** A group's game in its shop with the given members (slots 1, 2, … in order). */
export function groupState(names: string[], seed = 1, progress: Progress = DEFAULT_PROGRESS, mapId: MapId = 'classic'): GameState {
  const state = createInitialState(seed, progress, 'group', mapId);
  for (const name of names) addMember(state, name);
  return state;
}

/** A group's game already in a run with `count` players. */
export function groupPlayingState(count: number, seed = 1, mapId: MapId = 'classic'): GameState {
  const state = groupState(['Ana', 'Ben', 'Cy', 'Dee'].slice(0, count), seed, DEFAULT_PROGRESS, mapId);
  startRun(state);
  return state;
}

/** Player i of the state (asserting it exists). */
export function member(state: GameState, i: number): Member {
  return state.players[i]!;
}
