/** Arena walls: when they stand, how they are laid out, and the geometry of things meeting them. */
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_RADIUS,
  PATH_CELL,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
  SHOOTER_RADIUS,
  WALL_ATTEMPTS,
  WALL_CLEARANCE,
  WALL_EVERY_WAVES,
  WALL_FIRST_WAVE,
  WALL_GAP,
  WALL_MAX_COUNT,
  WALL_MAX_LENGTH,
  WALL_MIN_COUNT,
  WALL_MIN_LENGTH,
  WALL_THICKNESS,
} from './constants';
import { enemyRadius } from './enemies';
import { activePlayers } from './members';
import { nextRandom } from './rng';
import type { GameState, Vec, Wall } from './types';

/** Waves 2, 5, 8, 11, … have walls. */
export function isWallWave(wave: number): boolean {
  return wave >= WALL_FIRST_WAVE && wave % WALL_EVERY_WAVES === WALL_FIRST_WAVE % WALL_EVERY_WAVES;
}

/** Distance from a point to a wall's rectangle (0 inside it). */
export function distanceToRect(p: Vec, wall: Wall): number {
  const cx = Math.max(wall.x, Math.min(p.x, wall.x + wall.w));
  const cy = Math.max(wall.y, Math.min(p.y, wall.y + wall.h));
  return Math.hypot(p.x - cx, p.y - cy);
}

/** The gap between two walls' rectangles (0 when they touch or overlap). */
export function gapBetween(a: Wall, b: Wall): number {
  const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
  const dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
  return Math.hypot(dx, dy);
}

/** Everything in the arena a new wall must stay clear of: centre and radius. */
function occupants(state: GameState): { p: Vec; r: number }[] {
  const list: { p: Vec; r: number }[] = activePlayers(state).map((p) => ({ p, r: PLAYER_RADIUS }));
  for (const e of state.enemies) list.push({ p: e, r: enemyRadius(e.tier) });
  for (const sh of state.shooters) list.push({ p: sh, r: SHOOTER_RADIUS });
  if (state.boss) list.push({ p: state.boss, r: BOSS_RADIUS });
  if (state.pickup) list.push({ p: state.pickup, r: PICKUP_RADIUS });
  return list;
}

/**
 * A new random layout: 4–6 horizontal or vertical bars, kept WALL_GAP from the edges and from each
 * other and WALL_CLEARANCE clear of everything in the arena. A bar with no fitting spot is left out.
 */
export function generateWalls(state: GameState): Wall[] {
  const walls: Wall[] = [];
  const things = occupants(state);
  const count = WALL_MIN_COUNT + Math.floor(nextRandom(state) * (WALL_MAX_COUNT - WALL_MIN_COUNT + 1));
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < WALL_ATTEMPTS; attempt++) {
      const horizontal = nextRandom(state) < 0.5;
      const length = WALL_MIN_LENGTH + nextRandom(state) * (WALL_MAX_LENGTH - WALL_MIN_LENGTH);
      const w = horizontal ? length : WALL_THICKNESS;
      const h = horizontal ? WALL_THICKNESS : length;
      const x = WALL_GAP + nextRandom(state) * (ARENA_WIDTH - 2 * WALL_GAP - w);
      const y = WALL_GAP + nextRandom(state) * (ARENA_HEIGHT - 2 * WALL_GAP - h);
      const wall = { x, y, w, h };
      if (walls.some((other) => gapBetween(wall, other) < WALL_GAP)) continue;
      if (things.some(({ p, r }) => distanceToRect(p, wall) < r + WALL_CLEARANCE)) continue;
      walls.push(wall);
      break;
    }
  }
  return walls;
}

/**
 * Moves a circle of radius r at p out of every wall it overlaps, along the line from the wall's
 * closest point (or, with its centre inside, out through the nearest side). A move into a wall is
 * so undone only across the wall, which lets players slide along it.
 */
export function pushOutOfWalls(walls: readonly Wall[], p: Vec, r: number): void {
  for (const wall of walls) {
    const cx = Math.max(wall.x, Math.min(p.x, wall.x + wall.w));
    const cy = Math.max(wall.y, Math.min(p.y, wall.y + wall.h));
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d >= r) continue;
    if (d > 0) {
      p.x = cx + ((p.x - cx) / d) * r;
      p.y = cy + ((p.y - cy) / d) * r;
      continue;
    }
    const left = p.x - wall.x;
    const right = wall.x + wall.w - p.x;
    const top = p.y - wall.y;
    const bottom = wall.y + wall.h - p.y;
    const least = Math.min(left, right, top, bottom);
    if (least === left) p.x = wall.x - r;
    else if (least === right) p.x = wall.x + wall.w + r;
    else if (least === top) p.y = wall.y - r;
    else p.y = wall.y + wall.h + r;
  }
}

/** Slack so a circle resting exactly against a wall (as pushOutOfWalls leaves it) is not "in" it. */
const TOUCH_SLACK = 1e-6;

/**
 * The earliest fraction t of the way from a to b at which a circle of radius r touches a wall
 * (0 if it starts in one), or Infinity if it never does. Each wall is grown by r on every side
 * (square corners: slightly generous there) and crossed with the slab method.
 */
export function wallHitT(walls: readonly Wall[], a: Vec, b: Vec, r: number): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let best = Infinity;
  for (const wall of walls) {
    const range = [
      [a.x, dx, wall.x - r + TOUCH_SLACK, wall.x + wall.w + r - TOUCH_SLACK],
      [a.y, dy, wall.y - r + TOUCH_SLACK, wall.y + wall.h + r - TOUCH_SLACK],
    ] as const;
    let enter = -Infinity;
    let exit = Infinity;
    for (const [start, d, lo, hi] of range) {
      if (d === 0) {
        if (start <= lo || start >= hi) {
          exit = -Infinity;
          break;
        }
        continue;
      }
      const t1 = (lo - start) / d;
      const t2 = (hi - start) / d;
      enter = Math.max(enter, Math.min(t1, t2));
      exit = Math.min(exit, Math.max(t1, t2));
    }
    if (enter >= exit || exit <= 0 || enter > 1) continue;
    best = Math.min(best, Math.max(0, enter));
  }
  return best;
}

/** Whether a circle of radius r can go straight from a to b without touching a wall. */
export function clearLine(walls: readonly Wall[], a: Vec, b: Vec, r = 0): boolean {
  return wallHitT(walls, a, b, r) === Infinity;
}

/** Movers sorted by size for getting around walls: every enemy and shooter, or the boss. */
export type SizeClass = 'small' | 'boss';
/** Largest radius in each class (a tier-4 enemy for `small`). */
const CLASS_RADIUS: Record<SizeClass, number> = { small: 18, boss: BOSS_RADIUS };
const COLS = Math.ceil(ARENA_WIDTH / PATH_CELL);
const ROWS = Math.ceil(ARENA_HEIGHT / PATH_CELL);
const DIAGONAL = Math.SQRT2;

function cellCentre(i: number): Vec {
  return { x: ((i % COLS) + 0.5) * PATH_CELL, y: (Math.floor(i / COLS) + 0.5) * PATH_CELL };
}

function cellOf(p: Vec): number {
  const c = Math.max(0, Math.min(COLS - 1, Math.floor(p.x / PATH_CELL)));
  const r = Math.max(0, Math.min(ROWS - 1, Math.floor(p.y / PATH_CELL)));
  return r * COLS + c;
}

/** Which cells a mover of the class can stand in: its centre at least r from every wall and edge. */
const openCache = new WeakMap<readonly Wall[], Partial<Record<SizeClass, Uint8Array>>>();
function openCells(walls: readonly Wall[], cls: SizeClass): Uint8Array {
  let byClass = openCache.get(walls);
  if (!byClass) openCache.set(walls, (byClass = {}));
  const cached = byClass[cls];
  if (cached) return cached;
  const r = CLASS_RADIUS[cls];
  const open = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < open.length; i++) {
    const p = cellCentre(i);
    const inside = p.x >= r && p.y >= r && p.x <= ARENA_WIDTH - r && p.y <= ARENA_HEIGHT - r;
    open[i] = inside && walls.every((w) => distanceToRect(p, w) >= r) ? 1 : 0;
  }
  byClass[cls] = open;
  return open;
}

/** The open cell nearest to p (its own if open), or -1 if none is within a few cells. */
function nearestOpenCell(open: Uint8Array, p: Vec): number {
  const home = cellOf(p);
  if (open[home]) return home;
  let best = -1;
  let bestD = Infinity;
  const c0 = home % COLS;
  const r0 = Math.floor(home / COLS);
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      const c = c0 + dc;
      const r = r0 + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || !open[r * COLS + c]) continue;
      const q = cellCentre(r * COLS + c);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = r * COLS + c;
      }
    }
  }
  return best;
}

/**
 * For each cell, the cells a mover may step to from it (4 straight, plus diagonals with both sides
 * open) and what each step costs: a flat list per cell, `first[i]` to `first[i + 1]`, built once per
 * layout and class.
 */
interface StepGraph {
  first: Int32Array;
  to: Int32Array;
  cost: Float64Array;
}
const graphCache = new WeakMap<Uint8Array, StepGraph>();
function stepGraph(open: Uint8Array): StepGraph {
  const cached = graphCache.get(open);
  if (cached) return cached;
  const first = new Int32Array(open.length + 1);
  const to: number[] = [];
  const cost: number[] = [];
  const at = (c: number, r: number) => (c < 0 || r < 0 || c >= COLS || r >= ROWS || !open[r * COLS + c] ? -1 : r * COLS + c);
  for (let i = 0; i < open.length; i++) {
    first[i] = to.length;
    if (!open[i]) continue;
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = at(c + dc, r + dr);
      if (j >= 0) to.push(j), cost.push(1);
    }
    for (const [dc, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const j = at(c + dc, r + dr);
      if (j >= 0 && at(c + dc, r) >= 0 && at(c, r + dr) >= 0) to.push(j), cost.push(DIAGONAL);
    }
  }
  first[open.length] = to.length;
  const graph = { first, to: Int32Array.from(to), cost: Float64Array.from(cost) };
  graphCache.set(open, graph);
  return graph;
}

/** How often a path field was really computed (not taken from the cache); for tests. */
export const pathFieldStats = { computed: 0 };

const fieldCache = new WeakMap<readonly Wall[], Partial<Record<SizeClass, { key: string; dist: Float64Array }>>>();
/** Binary-heap storage for the Dijkstra, reused (a cell can be queued once per improvement). */
const heapCell = new Int32Array(COLS * ROWS * 8 + 16);
const heapDist = new Float64Array(COLS * ROWS * 8 + 16);

/**
 * For every cell, the walking distance (in cells) to the nearest active player for a mover of the
 * class, around the walls; Infinity where none can be reached. A multi-source Dijkstra, kept until
 * the walls or a player's position change, so it runs at most once per class per tick.
 */
export function pathField(state: GameState, cls: SizeClass): Float64Array {
  const players = activePlayers(state);
  const key = players.map((p) => `${p.x},${p.y}`).join(';');
  let byClass = fieldCache.get(state.walls);
  if (!byClass) fieldCache.set(state.walls, (byClass = {}));
  const cached = byClass[cls];
  if (cached && cached.key === key) return cached.dist;

  pathFieldStats.computed++;
  const open = openCells(state.walls, cls);
  const { first, to, cost } = stepGraph(open);
  const dist = new Float64Array(COLS * ROWS).fill(Infinity);
  let size = 0;
  const push = (d: number, i: number) => {
    let k = size++;
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (heapDist[parent]! <= d) break;
      heapDist[k] = heapDist[parent]!;
      heapCell[k] = heapCell[parent]!;
      k = parent;
    }
    heapDist[k] = d;
    heapCell[k] = i;
  };
  const popInto = (): number => {
    const top = heapCell[0]!;
    const d = heapDist[--size]!;
    const i = heapCell[size]!;
    let k = 0;
    for (;;) {
      const l = 2 * k + 1;
      if (l >= size) break;
      const m = l + 1 < size && heapDist[l + 1]! < heapDist[l]! ? l + 1 : l;
      if (heapDist[m]! >= d) break;
      heapDist[k] = heapDist[m]!;
      heapCell[k] = heapCell[m]!;
      k = m;
    }
    heapDist[k] = d;
    heapCell[k] = i;
    return top;
  };
  for (const p of players) {
    const i = nearestOpenCell(open, p);
    if (i >= 0 && dist[i]! > 0) {
      dist[i] = 0;
      push(0, i);
    }
  }
  const done = new Uint8Array(COLS * ROWS);
  while (size > 0) {
    const i = popInto();
    if (done[i]) continue;
    done[i] = 1;
    const d = dist[i]!;
    for (let e = first[i]!; e < first[i + 1]!; e++) {
      const j = to[e]!;
      const nd = d + cost[e]!;
      if (nd < dist[j]!) {
        dist[j] = nd;
        push(nd, j);
      }
    }
  }
  byClass[cls] = { key, dist };
  return dist;
}

/** Moves p by `step` toward `to`, landing on it if it is that close. */
function stepToward(p: Vec, to: Vec, step: number): void {
  const dx = to.x - p.x;
  const dy = to.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= step) {
    p.x = to.x;
    p.y = to.y;
  } else {
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
  }
}

/**
 * One tick of chasing `target` for a mover of radius r: straight at it when nothing is in the way
 * (always so on a wave without walls), otherwise along the path field toward the nearest player
 * by the way around. Then out of any wall it is pressed against.
 */
export function chaseStep(state: GameState, mover: Vec, r: number, cls: SizeClass, target: Vec, step: number): void {
  if (state.walls.length === 0 || clearLine(state.walls, mover, target, r)) {
    stepToward(mover, target, step);
  } else {
    stepToward(mover, nextWaypoint(state, mover, r, cls) ?? target, step);
  }
  pushOutOfWalls(state.walls, mover, r);
}

/**
 * The centre of the cell next to the mover with the shortest way to a player, preferring cells it
 * can go straight to; null if it already stands where the way ends or no way is known.
 */
function nextWaypoint(state: GameState, mover: Vec, r: number, cls: SizeClass): Vec | null {
  const dist = pathField(state, cls);
  const open = openCells(state.walls, cls);
  const home = cellOf(mover);
  const c0 = home % COLS;
  const r0 = Math.floor(home / COLS);
  let best: Vec | null = null;
  let bestD = Infinity;
  let fallback: Vec | null = null;
  let fallbackD = Infinity;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = c0 + dc;
      const row = r0 + dr;
      if (c < 0 || row < 0 || c >= COLS || row >= ROWS) continue;
      const i = row * COLS + c;
      const d = dist[i]!;
      if (!open[i] || d === Infinity) continue;
      const centre = cellCentre(i);
      if (d < fallbackD) {
        fallbackD = d;
        fallback = centre;
      }
      if (d < bestD && clearLine(state.walls, mover, centre, r)) {
        bestD = d;
        best = centre;
      }
    }
  }
  const chosen = best ?? fallback;
  const chosenD = best ? bestD : fallbackD;
  // At the end of the way (the player's own cell) the last stretch is straight at the player.
  return chosen && chosenD > 0 ? chosen : null;
}
