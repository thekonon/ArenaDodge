/** Arena walls: when they stand, how they are laid out, and the geometry of things meeting them. */
import {
  BOSS_RADIUS,
  PATH_CELL,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
  SHOOTER_RADIUS,
  TURRET_RADIUS,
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
import { mapOf } from './maps';
import type { BuiltWall, GameState, PlaceId, Vec, Wall } from './types';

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

/**
 * Everything that blocks movement and the path grid: the map's and the wave's walls, then the walls
 * the players built. With no built walls it is `state.walls` itself; otherwise one list per pair of
 * arrays (both are replaced, never resized, when a wall comes or goes), so the path caches keyed by
 * the list stay warm. Shots, bullets and grenades meet `state.walls` only (see the built-wall rules).
 */
const blockerLists = new WeakMap<readonly Wall[], { built: readonly BuiltWall[]; list: readonly Wall[] }>();
export function blockers(state: Pick<GameState, 'walls' | 'builtWalls'>): readonly Wall[] {
  if (state.builtWalls.length === 0) return state.walls;
  const cached = blockerLists.get(state.walls);
  if (cached && cached.built === state.builtWalls) return cached.list;
  const list = [...state.walls, ...state.builtWalls];
  blockerLists.set(state.walls, { built: state.builtWalls, list });
  return list;
}

/** Everything in the arena a new wall must stay clear of: centre and radius. */
function occupants(state: GameState): { p: Vec; r: number }[] {
  const list: { p: Vec; r: number }[] = activePlayers(state).map((p) => ({ p, r: PLAYER_RADIUS }));
  for (const e of state.enemies) list.push({ p: e, r: enemyRadius(e.tier) });
  for (const sh of state.shooters) list.push({ p: sh, r: SHOOTER_RADIUS });
  if (state.boss) list.push({ p: state.boss, r: BOSS_RADIUS });
  if (state.pickup) list.push({ p: state.pickup, r: PICKUP_RADIUS });
  for (const t of state.turrets) list.push({ p: t, r: TURRET_RADIUS });
  return list;
}

/**
 * A new random layout: 4–6 horizontal or vertical bars, kept WALL_GAP from the edges and from each
 * other and WALL_CLEARANCE clear of everything in the arena. A bar with no fitting spot is left out.
 */
export function generateWalls(state: GameState): Wall[] {
  const map = mapOf(state);
  // New walls keep clear of the map's own walls and the built ones as of each other.
  const walls: Wall[] = [];
  const fixed = [...map.walls, ...state.builtWalls];
  const things = occupants(state);
  const count = WALL_MIN_COUNT + Math.floor(nextRandom(state) * (WALL_MAX_COUNT - WALL_MIN_COUNT + 1));
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < WALL_ATTEMPTS; attempt++) {
      const horizontal = nextRandom(state) < 0.5;
      const length = WALL_MIN_LENGTH + nextRandom(state) * (WALL_MAX_LENGTH - WALL_MIN_LENGTH);
      const w = horizontal ? length : WALL_THICKNESS;
      const h = horizontal ? WALL_THICKNESS : length;
      const x = WALL_GAP + nextRandom(state) * (map.width - 2 * WALL_GAP - w);
      const y = WALL_GAP + nextRandom(state) * (map.height - 2 * WALL_GAP - h);
      const wall = { x, y, w, h };
      if ([...fixed, ...walls].some((other) => gapBetween(wall, other) < WALL_GAP)) continue;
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
    // Far from the wall on one axis: at least r away, so untouched (the same answer, sooner).
    if (p.x <= wall.x - r || p.x >= wall.x + wall.w + r || p.y <= wall.y - r || p.y >= wall.y + wall.h + r) continue;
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

/** Where a way first touches a wall, and the axis on which the wall is in the way. */
export interface WallHit {
  t: number;
  axis: 'x' | 'y';
}

/**
 * The earliest fraction t of the way from a to b at which a circle of radius r touches a wall
 * (0 if it starts in one), or Infinity if it never does.
 */
export const wallHitT = (walls: readonly Wall[], a: Vec, b: Vec, r: number): number => wallHit(walls, a, b, r)?.t ?? Infinity;

/**
 * The same with the axis, or null. Each wall is grown by r on every side
 * (square corners: slightly generous there) and crossed with the slab method.
 */
export function wallHit(walls: readonly Wall[], a: Vec, b: Vec, r: number): WallHit | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  let best = Infinity;
  let axis: WallHit['axis'] = 'x';
  for (const wall of walls) {
    const loX = wall.x - r + TOUCH_SLACK;
    const hiX = wall.x + wall.w + r - TOUCH_SLACK;
    const loY = wall.y - r + TOUCH_SLACK;
    const hiY = wall.y + wall.h + r - TOUCH_SLACK;
    // The move's box misses the grown wall: no touch (the slab test below would say the same).
    if (maxX <= loX || minX >= hiX || maxY <= loY || minY >= hiY) continue;
    let enter = -Infinity;
    let exit = Infinity;
    let side: WallHit['axis'] = 'x';
    if (dx !== 0) {
      const t1 = (loX - a.x) / dx;
      const t2 = (hiX - a.x) / dx;
      enter = Math.min(t1, t2);
      exit = Math.max(t1, t2);
    }
    if (dy !== 0) {
      const t1 = (loY - a.y) / dy;
      const t2 = (hiY - a.y) / dy;
      const enterY = Math.min(t1, t2);
      if (enterY > enter) {
        enter = enterY;
        side = 'y';
      }
      exit = Math.min(exit, Math.max(t1, t2));
    }
    if (enter >= exit || exit <= 0 || enter > 1) continue;
    const t = Math.max(0, enter);
    if (t < best) {
      best = t;
      axis = side;
    }
  }
  return best === Infinity ? null : { t: best, axis };
}

/** Whether a circle of radius r can go straight from a to b without touching a wall. */
export function clearLine(walls: readonly Wall[], a: Vec, b: Vec, r = 0): boolean {
  return wallHitT(walls, a, b, r) === Infinity;
}

/** Movers sorted by size for getting around walls: every enemy and shooter, or the boss. */
export type SizeClass = 'small' | 'boss';
/** Largest radius in each class (a tier-4 enemy for `small`). */
const CLASS_RADIUS: Record<SizeClass, number> = { small: 18, boss: BOSS_RADIUS };
const DIAGONAL = Math.SQRT2;

/** The path grid over a map, or over one room of an adventure: PATH_CELL-sized cells, numbered row by row. */
interface Grid {
  /** Its top-left corner on the map. */
  x: number;
  y: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  /**
   * Bucket-queue storage for the Dijkstra, reused: the first entry of each whole-cell distance (−1:
   * none; all −1 between fields) and, per entry, its cell and the next entry of its bucket. A cell is
   * queued once per improvement, so at most once per step into it plus once as a source.
   */
  bucketHead: Int32Array;
  entryCell: Int32Array;
  entryNext: Int32Array;
}
const grids = new Map<PlaceId | string, Grid>();
function gridOf(state: Pick<GameState, 'mapId' | 'room'>): Grid {
  const { room } = state;
  const map = room ? { id: `${room.x},${room.y},${room.w},${room.h}`, width: room.w, height: room.h } : mapOf(state);
  let g = grids.get(map.id);
  if (!g) {
    const cols = Math.ceil(map.width / PATH_CELL);
    const rows = Math.ceil(map.height / PATH_CELL);
    const cells = cols * rows;
    g = {
      x: room?.x ?? 0,
      y: room?.y ?? 0,
      cols,
      rows,
      width: map.width,
      height: map.height,
      // A shortest way visits each cell at most once, at most √2 a step.
      bucketHead: new Int32Array(Math.ceil(cells * DIAGONAL) + 2).fill(-1),
      entryCell: new Int32Array(cells * 8 + 16),
      entryNext: new Int32Array(cells * 8 + 16),
    };
    grids.set(map.id, g);
  }
  return g;
}

function cellCentre(g: Grid, i: number): Vec {
  return { x: g.x + ((i % g.cols) + 0.5) * PATH_CELL, y: g.y + (Math.floor(i / g.cols) + 0.5) * PATH_CELL };
}

function cellOf(g: Grid, p: Vec): number {
  const c = Math.max(0, Math.min(g.cols - 1, Math.floor((p.x - g.x) / PATH_CELL)));
  const r = Math.max(0, Math.min(g.rows - 1, Math.floor((p.y - g.y) / PATH_CELL)));
  return r * g.cols + c;
}

/** A wall layout as text, the same for equal layouts in different arrays (memoised per array). */
const layoutKeys = new WeakMap<readonly Wall[], string>();
function layoutKey(walls: readonly Wall[]): string {
  let key = layoutKeys.get(walls);
  if (key === undefined) {
    key = walls.map((w) => `${w.x},${w.y},${w.w},${w.h}`).join(';');
    layoutKeys.set(walls, key);
  }
  return key;
}

/**
 * Which cells a mover of the class can stand in: its centre at least r from every wall and edge.
 * Cached by the layout's content, so a map's fixed walls (a new array every wave) are worked out once.
 * Few layouts are ever live at once; the cache is emptied when it grows past OPEN_CACHE_SIZE.
 */
/** Closes the cells whose centre is less than r from the wall. */
function closeAround(open: Uint8Array, wall: Wall, r: number, g: Grid): void {
  const c0 = Math.max(0, Math.floor((wall.x - g.x - r) / PATH_CELL));
  const c1 = Math.min(g.cols - 1, Math.floor((wall.x - g.x + wall.w + r) / PATH_CELL));
  const r0 = Math.max(0, Math.floor((wall.y - g.y - r) / PATH_CELL));
  const r1 = Math.min(g.rows - 1, Math.floor((wall.y - g.y + wall.h + r) / PATH_CELL));
  for (let row = r0; row <= r1; row++) {
    for (let c = c0; c <= c1; c++) {
      const i = row * g.cols + c;
      if (open[i] && distanceToRect(cellCentre(g, i), wall) < r) open[i] = 0;
    }
  }
}

const OPEN_CACHE_SIZE = 64;
const openCache = new Map<string, Uint8Array>();
function openCells(walls: readonly Wall[], cls: SizeClass, g: Grid): Uint8Array {
  const key = `${g.x},${g.y},${g.width}x${g.height}:${cls}:${layoutKey(walls)}`;
  const cached = openCache.get(key);
  if (cached) return cached;
  if (openCache.size >= OPEN_CACHE_SIZE) openCache.clear();
  const r = CLASS_RADIUS[cls];
  const open = new Uint8Array(g.cols * g.rows);
  // Clear of the edges first, row by row, then of each wall.
  const inside = (cell: number, size: number) => (cell + 0.5) * PATH_CELL >= r && (cell + 0.5) * PATH_CELL <= size - r;
  let c0 = 0;
  while (c0 < g.cols && !inside(c0, g.width)) c0++;
  let c1 = g.cols;
  while (c1 > c0 && !inside(c1 - 1, g.width)) c1--;
  for (let row = 0; row < g.rows; row++) if (inside(row, g.height)) open.fill(1, row * g.cols + c0, row * g.cols + c1);
  for (const w of walls) closeAround(open, w, r, g);
  openCache.set(key, open);
  return open;
}

/** The open cell nearest to p (its own if open), or -1 if none is within a few cells. */
function nearestOpenCell(open: Uint8Array, p: Vec, g: Grid): number {
  const home = cellOf(g, p);
  if (open[home]) return home;
  let best = -1;
  let bestD = Infinity;
  const c0 = home % g.cols;
  const r0 = Math.floor(home / g.cols);
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      const c = c0 + dc;
      const r = r0 + dr;
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || !open[r * g.cols + c]) continue;
      const q = cellCentre(g, r * g.cols + c);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = r * g.cols + c;
      }
    }
  }
  return best;
}

/** The steps from a cell, and what each costs: 4 straight, then 4 diagonal. */
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const STEP_COSTS = STEPS.map(([dc, dr]) => (dc !== 0 && dr !== 0 ? DIAGONAL : 1));

/** For each cell, which of the STEPS a mover may take from it (bit k: step k; diagonals need both sides open). Built once per layout and class. */
const stepCache = new WeakMap<Uint8Array, Uint8Array>();
function stepsFrom(open: Uint8Array, g: Grid): Uint8Array {
  const cached = stepCache.get(open);
  if (cached) return cached;
  const { cols, rows } = g;
  const steps = new Uint8Array(open.length);
  let c = -1;
  for (let i = 0; i < open.length; i++) {
    if (++c === cols) c = 0;
    if (!open[i]) continue;
    const right = c < cols - 1 && open[i + 1] === 1;
    const left = c > 0 && open[i - 1] === 1;
    const down = i + cols < cols * rows && open[i + cols] === 1;
    const up = i >= cols && open[i - cols] === 1;
    steps[i] =
      (right ? 1 : 0) |
      (left ? 2 : 0) |
      (down ? 4 : 0) |
      (up ? 8 : 0) |
      (right && down && open[i + cols + 1] ? 16 : 0) |
      (right && up && open[i - cols + 1] ? 32 : 0) |
      (left && down && open[i + cols - 1] ? 64 : 0) |
      (left && up && open[i - cols - 1] ? 128 : 0);
  }
  stepCache.set(open, steps);
  return steps;
}

/** The path grid's size and which of its cells a mover of the class can stand in; for tests. */
export function openCellsFor(state: GameState, cls: SizeClass): { cols: number; rows: number; open: Uint8Array } {
  const g = gridOf(state);
  return { cols: g.cols, rows: g.rows, open: openCells(blockers(state), cls, g) };
}

/** Labels the open cells by connected area (4 ways; a diagonal step needs both sides open anyway), −1 where closed. */
function areaLabels(open: Uint8Array, g: Grid): Int32Array {
  const label = new Int32Array(open.length).fill(-1);
  const queue = new Int32Array(open.length);
  let next = 0;
  for (let start = 0; start < open.length; start++) {
    if (!open[start] || label[start] !== -1) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    label[start] = next;
    while (head < tail) {
      const i = queue[head++]!;
      const c = i % g.cols;
      const neighbours = [c > 0 ? i - 1 : -1, c < g.cols - 1 ? i + 1 : -1, i - g.cols, i + g.cols];
      for (const j of neighbours) {
        if (j < 0 || j >= open.length || !open[j] || label[j] !== -1) continue;
        label[j] = next;
        queue[tail++] = j;
      }
    }
    next++;
  }
  return label;
}
const areaCache = new WeakMap<Uint8Array, Int32Array>();

/** How many separate areas the open cells form for a mover of the class (1 on a fair map); for map checks. */
export function openAreaCount(state: GameState, cls: SizeClass): number {
  const g = gridOf(state);
  const labels = areaLabels(openCells(blockers(state), cls, g), g);
  let most = -1;
  for (const l of labels) if (l > most) most = l;
  return most + 1;
}

/** Answers of `splitsAreas`, per blocker list and wall rectangle. */
const splitCache = new WeakMap<readonly Wall[], Map<string, boolean>>();

/**
 * Whether adding `wall` would cut an area of the map in two for enemies or the boss: some area of
 * cells a mover of either class can reach today would no longer be one connected area. Cached per
 * blocker layout and rectangle, so a placement ghost can ask every frame.
 */
export function splitsAreas(state: GameState, wall: Wall): boolean {
  const walls = blockers(state);
  let byRect = splitCache.get(walls);
  if (!byRect) splitCache.set(walls, (byRect = new Map()));
  const key = `${wall.x},${wall.y},${wall.w},${wall.h}`;
  const cached = byRect.get(key);
  if (cached !== undefined) return cached;
  const g = gridOf(state);
  let splits = false;
  for (const cls of ['small', 'boss'] as const) {
    const open = openCells(walls, cls, g);
    let before = areaCache.get(open);
    if (!before) areaCache.set(open, (before = areaLabels(open, g)));
    const r = CLASS_RADIUS[cls];
    const after = open.slice();
    closeAround(after, wall, r, g);
    const now = areaLabels(after, g);
    // Each area of before must still be at most one area now.
    const becomes = new Map<number, number>();
    for (let i = 0; i < after.length && !splits; i++) {
      if (!after[i]) continue;
      const was = before[i]!;
      const is = now[i]!;
      const seen = becomes.get(was);
      if (seen === undefined) becomes.set(was, is);
      else if (seen !== is) splits = true;
    }
    if (splits) break;
  }
  byRect.set(key, splits);
  return splits;
}

/** How often a path field was really computed (not taken from the cache); for tests. */
export const pathFieldStats = { computed: 0 };

let fieldCache = new WeakMap<readonly Wall[], Map<string, { key: string; dist: Float64Array }>>();

/** Forgets every cached path field, so the next one is computed afresh; for tests. */
export function clearPathFieldCache(): void {
  fieldCache = new WeakMap();
  targetFields = new WeakMap();
}

/** Remembered fields: to each single target cell, and to the nearest of several (by their cells). */
interface FieldMemory {
  single: Map<string, Float64Array>;
  nearest: Map<string, Float64Array>;
}
/** Most fields remembered per layout and class: enough for a replay of a second with four players. */
const REMEMBERED_SINGLE = 32;
const REMEMBERED_NEAREST = 16;
/** Fewer in very large rooms, so a layout's fields together have at most about this many cells. */
const REMEMBERED_CELLS = 2_000_000;
/** In a room of an adventure nobody walks further than this to a target: it bounds the work however large the room is. */
export const ROOM_WALK_LIMIT = 1500;
/** Further in a fight room, and in arenas on Medium and Hard: whoever stays away would never have to face its enemies, and could never leave either. */
export const FIGHT_WALK_LIMIT = 4000;
const walkLimit = ({ room, walkFar }: GameState): number => (!room ? Infinity : room.waves || walkFar ? FIGHT_WALK_LIMIT : ROOM_WALK_LIMIT);
let targetFields = new WeakMap<readonly Wall[], Map<string, FieldMemory>>();
let replaying = false;

/**
 * Runs `tick` remembering the paths to every single target. A browser replays the same second of a run
 * over and over (see `src/net/prediction.ts`), where the usual cache, which keeps the latest field only,
 * would compute each one again. The distances are the same.
 */
export function withReplayedPaths(tick: () => void): void {
  replaying = true;
  try {
    tick();
  } finally {
    replaying = false;
  }
}

/** The entry for the key, made if missing; the one unused for longest goes when there are too many. */
function remember(fields: Map<string, Float64Array>, key: string, most: number, make: () => Float64Array): Float64Array {
  const dist = fields.get(key) ?? make();
  // Put last again: a map keeps its entries in the order they were added.
  fields.delete(key);
  fields.set(key, dist);
  if (fields.size > most) fields.delete(fields.keys().next().value!);
  return dist;
}

/** The field to the nearest of the source cells, put together from the remembered field of each. */
function rememberedField(memory: FieldMemory, sources: readonly number[], g: Grid, open: Uint8Array, limit: number): Float64Array {
  const cells = [...new Set(sources)].sort((a, b) => a - b);
  const room = Math.max(4, Math.floor(REMEMBERED_CELLS / open.length));
  const single = (cell: number) => remember(memory.single, String(cell), Math.min(REMEMBERED_SINGLE, room), () => computeField([cell], g, open, limit));
  if (cells.length === 1) return single(cells[0]!);
  return remember(memory.nearest, cells.join(','), Math.min(REMEMBERED_NEAREST, room), () => {
    const nearest = new Float64Array(g.cols * g.rows).fill(Infinity);
    for (const cell of cells) {
      const dist = single(cell);
      for (let i = 0; i < nearest.length; i++) if (dist[i]! < nearest[i]!) nearest[i] = dist[i]!;
    }
    return nearest;
  });
}

/**
 * For every cell, the walking distance (in cells) to the nearest target (active player or turret) for
 * a mover of the class, around the walls; Infinity where none can be reached. A multi-source Dijkstra
 * from the targets' cells, kept until the walls change or a target moves into another cell (the field
 * depends only on those cells), so it runs at most once per class per tick, and far less on a big map.
 */
export function pathField(state: GameState, cls: SizeClass): Float64Array {
  const g = gridOf(state);
  const walls = blockers(state);
  const open = openCells(walls, cls, g);
  const sources = [...activePlayers(state), ...state.turrets].map((p) => nearestOpenCell(open, p, g));
  const key = sources.join(',');
  // Groups of different difficulties can be in the same room.
  const slot = `${g.cols}x${g.rows}:${cls}:${walkLimit(state)}`;
  // Groups in the same room share its wall list, so one remembered field would be theirs in turn.
  if (replaying || state.room) {
    let bySlot = targetFields.get(walls);
    if (!bySlot) targetFields.set(walls, (bySlot = new Map()));
    let memory = bySlot.get(slot);
    if (!memory) bySlot.set(slot, (memory = { single: new Map(), nearest: new Map() }));
    return rememberedField(memory, sources, g, open, walkLimit(state) / PATH_CELL);
  }
  let byKey = fieldCache.get(walls);
  if (!byKey) fieldCache.set(walls, (byKey = new Map()));
  const cached = byKey.get(slot);
  if (cached && cached.key === key) return cached.dist;
  const dist = computeField(sources, g, open);
  byKey.set(slot, { key, dist });
  return dist;
}

/** `limit`: cells further away than this stay Infinity. */
function computeField(sources: readonly number[], g: Grid, open: Uint8Array, limit = Infinity): Float64Array {
  pathFieldStats.computed++;
  const { bucketHead, entryCell, entryNext } = g;
  const steps = stepsFrom(open, g);
  const offsets = STEPS.map(([dc, dr]) => dr * g.cols + dc);
  const dist = new Float64Array(g.cols * g.rows).fill(Infinity);
  // A bucket queue (Dial's algorithm) by whole cells of distance. Every step costs at least 1, so a
  // cell taken from bucket b can only improve cells in later buckets: everything in a bucket is final
  // when it is reached, and the distances are exactly those of a heap-based Dijkstra.
  let entries = 0;
  let lastBucket = 0;
  const push = (d: number, i: number) => {
    const b = Math.floor(d);
    entryCell[entries] = i;
    entryNext[entries] = bucketHead[b]!;
    bucketHead[b] = entries++;
    if (b > lastBucket) lastBucket = b;
  };
  for (const i of sources) {
    if (i >= 0 && dist[i]! > 0) {
      dist[i] = 0;
      push(0, i);
    }
  }
  const done = new Uint8Array(g.cols * g.rows);
  for (let b = 0; b <= lastBucket; b++) {
    for (let e = bucketHead[b]!; e !== -1; e = entryNext[e]!) {
      const i = entryCell[e]!;
      if (done[i]) continue;
      done[i] = 1;
      const d = dist[i]!;
      const from = steps[i]!;
      for (let k = 0; k < 8; k++) {
        if (!(from & (1 << k))) continue;
        const j = i + offsets[k]!;
        const nd = d + STEP_COSTS[k]!;
        if (nd < dist[j]! && nd <= limit) {
          dist[j] = nd;
          push(nd, j);
        }
      }
    }
    bucketHead[b] = -1;
  }
  return dist;
}

/**
 * The walking distance from p to the nearest target (active player or turret) for a mover of the class, round the walls,
 * in arena units (measured on the path grid: from p's cell); Infinity where no way is known.
 */
export function walkDistance(state: GameState, p: Vec, cls: SizeClass): number {
  const g = gridOf(state);
  return pathField(state, cls)[cellOf(g, p)]! * PATH_CELL;
}

/** The share of their speed that Frost rounds leave enemies, and the bosses of arenas. */
const SLOW_FACTOR = 0.6;
const SLOW_BOSS_FACTOR = 0.8;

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
 * by the way around. Then out of any wall it is pressed against. In a room of an adventure it stands
 * still while there is no way within its `walkLimit`. Slowed by Frost rounds, it makes a shorter step.
 */
export function chaseStep(state: GameState, mover: Vec & { slow?: number; dealt?: number }, r: number, cls: SizeClass, target: Vec, fullStep: number): void {
  const step = mover.slow ? fullStep * (mover.dealt === undefined ? SLOW_FACTOR : SLOW_BOSS_FACTOR) : fullStep;
  const walls = blockers(state);
  if (walls.length === 0 || clearLine(walls, mover, target, r)) {
    if (Math.hypot(target.x - mover.x, target.y - mover.y) > walkLimit(state)) return;
    stepToward(mover, target, step);
  } else {
    const next = nextWaypoint(state, mover, r, cls);
    if (next === 'no way' && state.room) return;
    stepToward(mover, next === 'no way' || next === null ? target : next, step);
  }
  pushOutOfWalls(walls, mover, r);
}

/**
 * The centre of the cell next to the mover with the shortest way to a player, preferring cells it
 * can go straight to; null if it already stands where the way ends.
 */
function nextWaypoint(state: GameState, mover: Vec, r: number, cls: SizeClass): Vec | null | 'no way' {
  const g = gridOf(state);
  const dist = pathField(state, cls);
  const walls = blockers(state);
  const open = openCells(walls, cls, g);
  const home = cellOf(g, mover);
  const c0 = home % g.cols;
  const r0 = Math.floor(home / g.cols);
  let best: Vec | null = null;
  let bestD = Infinity;
  let fallback: Vec | null = null;
  let fallbackD = Infinity;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = c0 + dc;
      const row = r0 + dr;
      if (c < 0 || row < 0 || c >= g.cols || row >= g.rows) continue;
      const i = row * g.cols + c;
      const d = dist[i]!;
      if (!open[i] || d === Infinity) continue;
      const centre = cellCentre(g, i);
      if (d < fallbackD) {
        fallbackD = d;
        fallback = centre;
      }
      if (d < bestD && clearLine(walls, mover, centre, r)) {
        bestD = d;
        best = centre;
      }
    }
  }
  const chosen = best ?? fallback;
  if (!chosen) return 'no way';
  const chosenD = best ? bestD : fallbackD;
  // At the end of the way (the player's own cell) the last stretch is straight at the player.
  return chosenD > 0 ? chosen : null;
}
