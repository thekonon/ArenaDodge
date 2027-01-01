/** An adventure as it is saved (see `server/adventures.ts`), and back. */
import { isObject } from '../game/objects';
import { step } from '../game/step';
import type { Difficulty, GameState } from '../game/types';
import { createAdventure, roomTitle } from './adventure';
import { everyone } from './away';
import { parseDifficulty } from './difficulty';
import { useWallsOf } from './items';
import { ARRIVAL_SAFETY_TICKS } from './lives';
import { worldPrint } from './theWorld';
import { packWaiting, unpackWaiting, type Waiting } from './waiting';

/**
 * Raise this when a saved adventure would no longer go on rightly: when the state or its members get or lose a field
 * (a test notices), or a field, or the number of a kind of item, means something else than before.
 */
export const SAVE_VERSION = 3;

/** `world`: whose rooms the numbers in the state belong to. */
export interface SavedAdventure {
  version: number;
  world: string;
  state: Omit<GameState, 'walls'> & { waiting: Waiting };
}

/** What a start screen says about one. */
export interface SaveSummary {
  version: number;
  world: string;
  difficulty: Difficulty;
  /** The room of the (first) player. */
  room: string;
  seconds: number;
}

/** Plain data, independent of the running game once turned into text. */
export function packAdventure(state: GameState): SavedAdventure {
  const { walls: _walls, ...rest } = state;
  return { version: SAVE_VERSION, world: worldPrint(), state: { ...rest, ...packWaiting(state) } };
}

/** Whether a save is from this game and its rooms. */
export const isUsable = (save: Pick<SavedAdventure, 'version' | 'world'>): boolean => save.version === SAVE_VERSION && save.world === worldPrint();

export const summaryOf = (state: GameState): SaveSummary => ({
  version: SAVE_VERSION,
  world: worldPrint(),
  difficulty: state.difficulty,
  room: roomTitle(everyone(state)[0] ?? { x: -1, y: -1 }),
  seconds: Math.floor(state.runTicks / 60),
});

/** A solo adventure goes on: with the rank the player has now, and safe as after a teleport. */
export function resume(state: GameState, rank: number): GameState {
  const m = state.players[0]!;
  m.rank = rank;
  m.invulnerableTicks = Math.max(m.invulnerableTicks, ARRIVAL_SAFETY_TICKS);
  return state;
}

const sameKind = (a: unknown, b: unknown): boolean => a === null || b === null || (typeof a === typeof b && Array.isArray(a) === Array.isArray(b));
/** Whether everything in `like` is in `raw`, of the same kind. */
const hasAll = (raw: unknown, like: object): boolean => isObject(raw) && Object.entries(like).every(([k, v]) => raw[k] !== undefined && sameKind(raw[k], v));

/** The adventure of a save, or null when it isn't a usable one. */
export function unpackAdventure(raw: unknown): GameState | null {
  if (!isObject(raw) || !isObject(raw.state) || !isUsable(raw as unknown as SavedAdventure)) return null;
  const { waiting, ...saved } = raw.state as unknown as SavedAdventure['state'];
  const fresh = createAdventure(0, undefined, 'solo', parseDifficulty(saved.difficulty));
  const { walls: _walls, ...like } = fresh;
  if (!hasAll(saved, like) || saved.game !== 'adventure' || !isObject(waiting)) return null;
  const members = [...saved.players, ...saved.away.map((a) => a?.member)];
  if (!members.every((m) => hasAll(m, fresh.players[0]!))) return null;
  const state: GameState = { ...saved, walls: [] };
  try {
    unpackWaiting(state, waiting);
    useWallsOf(state);
    // What is wrong further inside shows when it is played.
    const trial = structuredClone(state);
    trial.players = everyone(trial);
    trial.phase = 'playing';
    step(trial, []);
  } catch {
    return null;
  }
  return state;
}

const text = (raw: unknown, max: number): raw is string => typeof raw === 'string' && raw.length <= max;

/** A summary from a browser or a file, or null. */
export function parseSummary(raw: unknown): SaveSummary | null {
  if (!isObject(raw)) return null;
  const { version, world, difficulty, room, seconds } = raw;
  if (!Number.isSafeInteger(version) || !text(world, 64) || !text(room, 60) || !Number.isSafeInteger(seconds) || (seconds as number) < 0) return null;
  return { version: version as number, world, difficulty: parseDifficulty(difficulty), room, seconds: seconds as number };
}
