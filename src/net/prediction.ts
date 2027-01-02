/**
 * The browser's own copy of a group run. It starts from the server's last update, replays your inputs the
 * server hasn't used yet, and goes one tick ahead with each new one, so your character reacts at once. The
 * server stays right: every update replaces the copy. No sockets or drawing in here.
 */
import { useWallsOf } from '../adventure/items';
import { noStock } from '../adventure/recipes';
import { unpackBullets } from '../adventure/packedBullets';
import { unpackWaiting } from '../adventure/waiting';
import { stepAhead } from '../game/step';
import type { BuiltWall, GameState, InputState, Vec, Wall } from '../game/types';
import { NO_INPUT } from '../game/types';
import { followInput } from './inputs';
import { sanitizeInput, type ServerMessage } from './messages';

/** Ticks without an update after which the copy stands still instead of guessing on. */
export const MAX_TICKS_WITHOUT_UPDATE = 30;
/** Most ticks run ahead of an update. */
export const MAX_REPLAY_TICKS = 60;
/** Most inputs kept for a replay; the server has merged older ones anyway. */
const MAX_KEPT_INPUTS = 120;

export type Update = Extract<ServerMessage, { t: 'snap' }>;

/** What a tick did to the copy, for the smoothing. */
export interface TickResult {
  /** An update arrived since the last tick: the copy as it was going on without it (null: nothing to compare with). */
  corrected: GameState | null;
  /** Every update that arrived since the last tick, oldest first: when it was made, and where everyone was. */
  arrived: { at: number; mapId: GameState['mapId']; players: Map<number, Vec> }[];
}

export interface Prediction {
  /** Starts anew, for a group just joined. */
  reset(): void;
  /** Takes an update from the server. */
  receive(update: Update): void;
  /** Your input for one tick: moves the copy on, and returns the message for the server. */
  tick(input: InputState): { n: number; seen?: number; input: InputState } & TickResult;
  /** The run as your screen should show it (before smoothing), or null before the first update. */
  readonly state: GameState | null;
  readonly you: number;
}

const sameRect = (a: Wall, b: Wall) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/**
 * Keeps the wall lists of `old` in `next` where they are the same walls. The path caches belong to the
 * list objects (see `src/game/walls.ts`), so new objects would mean computing every path again.
 */
function keepWallLists(old: GameState, next: GameState): void {
  if (old.walls.length === next.walls.length && next.walls.every((w, i) => sameRect(w, old.walls[i]!))) next.walls = old.walls;
  const same = (w: BuiltWall, i: number) => sameRect(w, old.builtWalls[i]!) && w.owner === old.builtWalls[i]!.owner;
  if (old.builtWalls.length === next.builtWalls.length && next.builtWalls.every(same)) {
    next.builtWalls.forEach((w, i) => (old.builtWalls[i]!.hp = w.hp));
    next.builtWalls = old.builtWalls;
  }
}

const inRun = (s: GameState | null): s is GameState => s !== null && s.phase === 'playing' && !s.paused;

export function createPrediction(): Prediction {
  let state: GameState | null = null;
  let you = 0;
  /** The newest update not worked in yet. Only the newest counts, so a burst after a stall costs one replay. */
  let waiting: Update | null = null;
  let arrived: TickResult['arrived'] = [];
  /** Your inputs the server hasn't used yet, as the game uses them. */
  let unused: { n: number; input: InputState }[] = [];
  let last: InputState = NO_INPUT;
  let n = 0;
  let seen: number | undefined;
  let ticksSinceUpdate = 0;

  const advance = (s: GameState, input: InputState) => stepAhead(s, s.players.map((m) => (m.slot === you ? input : NO_INPUT)));

  return {
    get state() {
      return state;
    },
    get you() {
      return you;
    },
    reset() {
      state = waiting = null;
      arrived = [];
      unused = [];
      last = NO_INPUT;
      n = 0;
      seen = undefined;
      ticksSinceUpdate = 0;
    },
    receive(update) {
      waiting = update;
      you = update.you;
      seen = update.at;
      arrived.push({ at: update.at, mapId: update.state.mapId, players: new Map(update.state.players.map((m) => [m.slot, { x: m.x, y: m.y }])) });
      // A hidden tab goes on receiving without ticking: only the latest matter.
      if (arrived.length > 30) arrived.shift();
    },
    tick(raw) {
      // Exactly what the server will make of it, so both sides step with the same numbers.
      const input = sanitizeInput(raw);
      last = followInput(last, input);
      n++;
      unused.push({ n, input: last });
      if (unused.length > MAX_KEPT_INPUTS) unused.shift();
      if (state && ++ticksSinceUpdate <= MAX_TICKS_WITHOUT_UPDATE) advance(state, last);

      let corrected: GameState | null = null;
      if (waiting) {
        const { ack } = waiting;
        const { waiting: asleep, shots, ...sent } = waiting.state;
        const next: GameState = { ...sent, bullets: shots ? unpackBullets(shots) : sent.bullets, rng: 0, away: [], explored: waiting.state.explored ?? [], playerWaves: waiting.state.playerWaves ?? [], thrown: waiting.state.thrown ?? [], botShots: waiting.state.botShots ?? [], stabs: waiting.state.stabs ?? [], cracks: waiting.state.cracks ?? [], frost: waiting.state.frost ?? [], iceWalls: waiting.state.iceWalls ?? [], puzzles: waiting.state.puzzles ?? [], levers: waiting.state.levers ?? [], stock: waiting.state.stock ?? noStock() };
        waiting = null;
        ticksSinceUpdate = 0;
        unpackWaiting(next, asleep);
        if (next.game === 'adventure') useWallsOf(next);
        else if (state) keepWallLists(state, next);
        unused = unused.filter((u) => u.n > ack);
        for (const u of unused.slice(0, MAX_REPLAY_TICKS)) advance(next, u.input);
        if (inRun(state) && inRun(next)) corrected = state;
        state = next;
      }
      const result = { n, input, corrected, arrived, ...(seen === undefined ? {} : { seen }) };
      arrived = [];
      return result;
    },
  };
}
