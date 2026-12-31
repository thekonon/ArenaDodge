/**
 * What the players of an adventure have seen. Each room is divided into cells; one is explored once its centre
 * was in a living player's view. The state has a string for each room: '' while nobody has entered it, otherwise
 * a hexadecimal digit for every 4 cells, row by row.
 */
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import { cameraIn } from '../game/maps';
import { activePlayers } from '../game/members';
import type { GameState, Vec, Wall } from '../game/types';
import { theWorld } from './theWorld';
import { inRoomArea } from './world';

export const EXPLORE_CELL = 160;

type Explored = Pick<GameState, 'explored'>;

export const cellsAcross = (room: Wall): number => Math.ceil(room.w / EXPLORE_CELL);
export const cellsDown = (room: Wall): number => Math.ceil(room.h / EXPLORE_CELL);

const has = (seen: string, cell: number): boolean => (parseInt(seen[cell >> 2] ?? '0', 16) & (1 << (cell & 3))) !== 0;

/** Whether this cell of a room (by number) is explored. */
export const cellExplored = (state: Explored, index: number, room: Wall, column: number, row: number): boolean =>
  has(state.explored[index] ?? '', row * cellsAcross(room) + column);

/** Whether somebody has been in the room. */
export const roomExplored = (state: Explored, index: number): boolean => !!state.explored[index];

/** Whether the place in the room is explored. */
export const placeExplored = (state: Explored, index: number, room: Wall, p: Vec): boolean =>
  cellExplored(state, index, room, Math.min(cellsAcross(room) - 1, Math.floor((p.x - room.x) / EXPLORE_CELL)), Math.min(cellsDown(room) - 1, Math.floor((p.y - room.y) / EXPLORE_CELL)));

/** The cells (first and last) whose centres lie between two places along a side; the last cell may be cut off by the edge. */
function cellsBetween(from: number, to: number, side: number): [number, number] {
  const centre = (cell: number) => (cell * EXPLORE_CELL + Math.min(side, (cell + 1) * EXPLORE_CELL)) / 2;
  let first = Math.max(0, Math.floor(from / EXPLORE_CELL));
  let last = Math.min(Math.ceil(side / EXPLORE_CELL) - 1, Math.floor(to / EXPLORE_CELL));
  if (centre(first) < from) first++;
  if (centre(last) > to) last--;
  return [first, last];
}

/** Adds what the living players see now. The strings are replaced, never the list's own changed, since copies of the state may share it. */
export function explore(state: GameState): void {
  const world = theWorld();
  if (!world) return;
  for (const m of activePlayers(state)) {
    const index = world.rooms.findIndex((r) => inRoomArea(r, m));
    const room = world.rooms[index];
    if (!room) continue;
    const at = cameraIn(room, m);
    const [left, right] = cellsBetween(at.x - room.x, at.x - room.x + SCREEN_WIDTH, room.w);
    const [top, bottom] = cellsBetween(at.y - room.y, at.y - room.y + SCREEN_HEIGHT, room.h);
    const across = cellsAcross(room);
    const seen = state.explored[index] ?? '';
    let digits: number[] | null = null;
    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const cell = row * across + column;
        if (has(seen, cell)) continue;
        digits ??= Array.from({ length: Math.ceil((across * cellsDown(room)) / 4) }, (_, i) => parseInt(seen[i] ?? '0', 16));
        digits[cell >> 2]! |= 1 << (cell & 3);
      }
    }
    if (digits) state.explored = world.rooms.map((_, i) => (i === index ? digits.map((d) => d.toString(16)).join('') : (state.explored[i] ?? '')));
  }
}
