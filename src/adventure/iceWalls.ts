/** The Frost King's walls as part of the room: while they stand they stop everything that walls stop. How he raises them is in `frostKing.ts`. */
import { TICKS_PER_SECOND } from '../game/constants';
import type { IceWall, Wall } from '../game/types';

/** Of a marked circle. Here, where no import leads back, as the Frost King's file needs it while it loads. */
export const FROST_RADIUS = 90;

export const ICE_WALL_LENGTH = 120;
export const ICE_WALL_WIDTH = 20;
/** A wall is marked for this long, stands for so long, and glows before it shatters. */
export const ICE_WALL_MARK_TICKS = TICKS_PER_SECOND;
export const ICE_WALL_STAND_TICKS = 5 * TICKS_PER_SECOND;
export const ICE_WALL_GLOW_TICKS = TICKS_PER_SECOND;
export const ICE_WALL_TICKS = ICE_WALL_MARK_TICKS + ICE_WALL_STAND_TICKS;

export const wallStands = (w: IceWall): boolean => w.ticks >= ICE_WALL_MARK_TICKS && w.ticks < ICE_WALL_TICKS;
export const wallGlows = (w: IceWall): boolean => wallStands(w) && w.ticks >= ICE_WALL_TICKS - ICE_WALL_GLOW_TICKS;

/** These walls and the ice walls that stand. */
export const withIceWalls = (walls: Wall[], ice: readonly IceWall[]): Wall[] => withMoreWalls(walls, ice.filter(wallStands));

/** Most lists kept for the same other walls: groups that play at the same time have their own. */
const MAX_LISTS = 32;
const lists = new WeakMap<readonly Wall[], Map<string, Wall[]>>();
/** These walls and some that come and go. The same ones give the same list again: ways that enemies have found belong to it (see `src/game/walls.ts`). */
export function withMoreWalls(walls: Wall[], more: readonly Wall[]): Wall[] {
  if (more.length === 0) return walls;
  let known = lists.get(walls);
  if (!known) lists.set(walls, (known = new Map()));
  const key = more.map((w) => `${w.x},${w.y},${w.w}`).join(';');
  const list = known.get(key) ?? [...walls, ...more.map(({ x, y, w, h }) => ({ x, y, w, h }))];
  // Put last again, so the one unused for longest goes first.
  known.delete(key);
  known.set(key, list);
  if (known.size > MAX_LISTS) known.delete(known.keys().next().value!);
  return list;
}
