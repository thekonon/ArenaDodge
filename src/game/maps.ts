/** Maps a run can be played on, and the camera that shows each player one screen of it. */
import { SCREEN_HEIGHT, SCREEN_WIDTH, WALL_THICKNESS } from './constants';
import { isActive } from './members';
import { theWorld } from '../adventure/theWorld';
import { roomAt, type World } from '../adventure/world';
import type { GameState, MapId, Member, PlaceId, Vec, Wall } from './types';

export interface GameMap {
  id: PlaceId;
  /** The name players see (the one-screen `classic` map is called Arena). */
  name: string;
  width: number;
  height: number;
  /** Walls that stand for the whole run. */
  walls: readonly Wall[];
  /** Players start spread around this point. */
  start: Vec;
  /** Whether random walls appear on waves 2, 5, 8, … (see `walls.ts`). */
  waveWalls: boolean;
  /** Where enemies, shooters and the boss appear: at the map's edges, or just off every player's screen. */
  spawns: 'edges' | 'offscreen';
  /** Where pickups appear: anywhere in the map, or on a player's screen. */
  pickups: 'anywhere' | 'onscreen';
}

// ---------------------------------------------------------------------------------------------
// Building blocks for map layouts. Every wall is WALL_THICKNESS (20) thick.

const T = WALL_THICKNESS;

/** A straight wall piece from (x, y), `len` long, lying or standing. */
function seg(x: number, y: number, len: number, vertical = false): Wall {
  return vertical ? { x, y, w: T, h: len } : { x, y, w: len, h: T };
}

interface Door {
  side: 'top' | 'bottom' | 'left' | 'right';
  /** Where the gap starts, from the side's top or left end. */
  at: number;
  width: number;
}
const door = (side: Door['side'], at: number, width = 140): Door => ({ side, at, width });

/** The pieces of a straight run of wall from `from` to `to` along one axis, with gaps cut out. */
function withGaps(from: number, to: number, gaps: [number, number][], make: (a: number, len: number) => Wall): Wall[] {
  const pieces: Wall[] = [];
  let a = from;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 > a) pieces.push(make(a, g0 - a));
    a = Math.max(a, g1);
  }
  if (to > a) pieces.push(make(a, to - a));
  return pieces;
}

/** A room: the four sides of the rectangle (x, y, w, h), with its doorways left open. */
function room(x: number, y: number, w: number, h: number, doors: Door[]): Wall[] {
  const gaps = (side: Door['side'], origin: number) =>
    doors.filter((d) => d.side === side).map((d): [number, number] => [origin + d.at, origin + d.at + d.width]);
  return [
    ...withGaps(x, x + w, gaps('top', x), (a, len) => seg(a, y, len)),
    ...withGaps(x, x + w, gaps('bottom', x), (a, len) => seg(a, y + h - T, len)),
    ...withGaps(y + T, y + h - T, gaps('left', y), (a, len) => seg(x, a, len, true)),
    ...withGaps(y + T, y + h - T, gaps('right', y), (a, len) => seg(x + w - T, a, len, true)),
  ];
}

/** A wall right across the map at y, with a 160-wide pass at each x. */
function bandWall(y: number, passes: number[], width: number): Wall[] {
  return withGaps(0, width, passes.map((x): [number, number] => [x, x + 160]), (a, len) => seg(a, y, len));
}

/** An alcove's two side walls, `depth` long and 180 apart inside, standing on (or hanging from) y. */
function alcove(x: number, y: number, depth: number): Wall[] {
  return [seg(x, y, depth, true), seg(x + 200, y, depth, true)];
}

/** A U-shaped bunker centred near (cx, cy), open toward `open`. */
function bunkerU(cx: number, cy: number, open: 'up' | 'down' | 'left' | 'right'): Wall[] {
  const across = 200;
  const side = 120;
  switch (open) {
    case 'up':
      return [seg(cx - across / 2, cy, across), seg(cx - across / 2, cy - side, side, true), seg(cx + across / 2 - T, cy - side, side, true)];
    case 'down':
      return [seg(cx - across / 2, cy, across), seg(cx - across / 2, cy + T, side, true), seg(cx + across / 2 - T, cy + T, side, true)];
    case 'left':
      return [seg(cx, cy - across / 2, across, true), seg(cx - side, cy - across / 2, side), seg(cx - side, cy + across / 2 - T, side)];
    case 'right':
      return [seg(cx, cy - across / 2, across, true), seg(cx + T, cy - across / 2, side), seg(cx + T, cy + across / 2 - T, side)];
  }
}

/** An L-shaped bunker: a 180 piece lying at (x, y), and a 160 piece standing at its `end`, going `dir`. */
function bunkerL(x: number, y: number, end: 'left' | 'right', dir: 'up' | 'down'): Wall[] {
  const sx = end === 'left' ? x : x + 180 - T;
  return [seg(x, y, 180), seg(sx, dir === 'up' ? y - 160 : y + T, 160, true)];
}

export const MAPS: Readonly<Record<MapId, GameMap>> = {
  /**
   * The first real map, 3 × 3 screens: a long wall across the middle from the left edge meets a
   * vertical wall in a T; players start in the lower-left room, whose only way out is under the
   * vertical wall.
   */
  divide: {
    id: 'divide',
    name: 'Divide',
    width: 2880,
    height: 1920,
    walls: [
      { x: 0, y: 950, w: 2040, h: 20 },
      { x: 2030, y: 560, w: 20, h: 1000 },
    ],
    start: { x: 960, y: 1440 },
    waveWalls: false,
    spawns: 'offscreen',
    pickups: 'onscreen',
  },
  /**
   * The old single-screen arena, exactly as it was, offered as "Arena". The rule tests use it too, and
   * it is the template for small maps.
   */
  classic: {
    id: 'classic',
    name: 'Arena',
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    walls: [],
    start: { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 },
    waveWalls: true,
    spawns: 'edges',
    pickups: 'anywhere',
  },
  /**
   * 4 × 4 screens: an open plaza in the middle where players start, ringed by nine ruined rooms with
   * one or two doorways (some with an inner wall for a corner to hold), and broken wall pieces in the streets.
   */
  ruins: {
    id: 'ruins',
    name: 'Ruins',
    width: 3840,
    height: 2560,
    walls: [
      ...room(260, 220, 520, 400, [door('bottom', 200), door('right', 120)]),
      seg(520, 240, 180, true),
      ...room(1600, 180, 560, 380, [door('bottom', 210), door('left', 100, 120)]),
      ...room(3000, 240, 480, 440, [door('left', 150), door('bottom', 300, 120)]),
      seg(3240, 260, 200, true),
      ...room(980, 560, 340, 320, [door('bottom', 100)]),
      ...room(240, 1060, 440, 480, [door('right', 170)]),
      ...room(3160, 1020, 460, 520, [door('left', 190), door('top', 160, 120)]),
      ...room(300, 1900, 500, 420, [door('top', 180), door('right', 250, 120)]),
      ...room(1620, 1980, 600, 380, [door('top', 120), door('top', 340)]),
      seg(1900, 2120, 220, true),
      ...room(2960, 1880, 520, 440, [door('top', 120), door('left', 260, 120)]),
      seg(1050, 1180, 160, true),
      seg(2700, 1150, 160, true),
      seg(1250, 1750, 180),
      seg(2500, 1760, 180),
      seg(2650, 700, 140),
      seg(2400, 380, 160, true),
      seg(760, 840, 140),
      seg(700, 1720, 160),
      seg(3420, 1720, 140),
      seg(1100, 2380, 160),
    ],
    start: { x: 1920, y: 1280 },
    waveWalls: false,
    spawns: 'offscreen',
    pickups: 'onscreen',
  },
  /**
   * 5 × 3 screens: three long bands split by two walls with four staggered passes each. Alcoves open
   * off the band walls into the outer bands, cave rooms sit at two far corners, and a few rocks stand
   * in the middle band, where players start near the left end.
   */
  canyon: {
    id: 'canyon',
    name: 'Canyon',
    width: 4800,
    height: 1920,
    walls: [
      ...bandWall(620, [900, 2000, 3100, 4200], 4800),
      ...bandWall(1280, [1400, 2500, 3600, 4400], 4800),
      ...[300, 1400, 2500, 3600].flatMap((x) => alcove(x, 400, 220)),
      ...[600, 2000, 3000, 4000].flatMap((x) => alcove(x, 1300, 220)),
      ...room(4320, 140, 340, 340, [door('bottom', 100)]),
      ...room(140, 1440, 340, 340, [door('top', 100)]),
      { x: 1900, y: 900, w: 80, h: 80 },
      { x: 3000, y: 760, w: 80, h: 80 },
      { x: 4000, y: 1060, w: 80, h: 80 },
    ],
    start: { x: 500, y: 960 },
    waveWalls: false,
    spawns: 'offscreen',
    pickups: 'onscreen',
  },
  /**
   * 4 × 4 screens: a walled keep in the centre, smaller than one view, with a gate in the middle of each
   * side; players start inside it. Eight small bunkers stand in the open field around it.
   */
  fortress: {
    id: 'fortress',
    name: 'Fortress',
    width: 3840,
    height: 2560,
    walls: [
      ...room(1480, 1000, 880, 560, [door('top', 360), door('bottom', 360), door('left', 200), door('right', 200)]),
      ...bunkerU(700, 560, 'down'),
      ...bunkerL(1840, 380, 'right', 'down'),
      ...bunkerU(3100, 560, 'down'),
      ...bunkerL(560, 1200, 'left', 'up'),
      ...bunkerU(3250, 1280, 'left'),
      ...bunkerU(700, 2000, 'up'),
      ...bunkerL(1840, 2160, 'left', 'down'),
      ...bunkerU(3100, 2000, 'up'),
    ],
    start: { x: 1920, y: 1280 },
    waveWalls: false,
    spawns: 'offscreen',
    pickups: 'onscreen',
  },
};

/** The order maps are offered in; keys 1–5 in the shop's map popup follow it. */
export const MAP_ORDER: readonly MapId[] = ['classic', 'divide', 'ruins', 'canyon', 'fortress'];

/** Whether untrusted data (network, storage) names a map. */
export function isMapId(value: unknown): value is MapId {
  return typeof value === 'string' && (MAP_ORDER as readonly string[]).includes(value);
}

/** A map's size in screens: "1 screen", "3 × 3 screens", … */
export function mapSizeLabel(map: GameMap): string {
  const across = Math.round(map.width / SCREEN_WIDTH);
  const down = Math.round(map.height / SCREEN_HEIGHT);
  return across === 1 && down === 1 ? '1 screen' : `${across} × ${down} screens`;
}

/** The map every new game is played on. */
export const DEFAULT_MAP_ID: MapId = 'divide';

const LARGEST = {
  width: Math.max(...Object.values(MAPS).map((m) => m.width)),
  height: Math.max(...Object.values(MAPS).map((m) => m.height)),
};

/** The largest width and height of any map or the adventure's world (for clamping positions from the network). */
export function maxMapSize(): { width: number; height: number } {
  const world = theWorld();
  return { width: Math.max(LARGEST.width, world?.width ?? 0), height: Math.max(LARGEST.height, world?.height ?? 0) };
}

/** The adventure's world as one big map; the same object for the same world. */
const worldMaps = new WeakMap<World, GameMap>();
function worldMap(): GameMap {
  const world = theWorld();
  if (!world) throw new Error('The adventure world has mistakes');
  let map = worldMaps.get(world);
  if (!map) {
    const { width, height, walls, start } = world;
    map = { id: 'world', name: 'Adventure', width, height, walls, start, waveWalls: false, spawns: 'offscreen', pickups: 'onscreen' };
    worldMaps.set(world, map);
  }
  return map;
}

export function mapOf(state: Pick<GameState, 'mapId'>): GameMap {
  return state.mapId === 'world' ? worldMap() : MAPS[state.mapId];
}

/** What bounds things at p: the room it is in during an adventure, otherwise the whole map. */
export function areaAt(state: Pick<GameState, 'mapId'>, p: Vec): Rect {
  const world = state.mapId === 'world' ? theWorld() : null;
  const room = world && roomAt(world, p);
  if (room) return room;
  const map = mapOf(state);
  return { x: 0, y: 0, w: map.width, h: map.height };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Top-left corner of the view centred on p, stopped at the area's edges (always 0, 0 on a one-screen map). */
export function cameraIn(area: Rect, p: Vec): Vec {
  return {
    x: clamp(p.x - SCREEN_WIDTH / 2, area.x, area.x + Math.max(0, area.w - SCREEN_WIDTH)),
    y: clamp(p.y - SCREEN_HEIGHT / 2, area.y, area.y + Math.max(0, area.h - SCREEN_HEIGHT)),
  };
}

/** The same for a whole map. */
export const cameraFor = (map: GameMap, p: Vec): Vec => cameraIn({ x: 0, y: 0, w: map.width, h: map.height }, p);

/** Whose view a member sees: their own while in the run, else the first teammate still in it, else their own. */
export function viewFocus(state: GameState, m: Member): Member {
  if (isActive(m)) return m;
  return state.players.find(isActive) ?? m;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of the map a member sees. */
export function viewOf(state: GameState, m: Member): Rect {
  const at = cameraOf(state, m);
  return { x: at.x, y: at.y, w: SCREEN_WIDTH, h: SCREEN_HEIGHT };
}

/** Whether p lies inside the rect grown by `margin` on every side (shrunk for a negative margin). */
export function inView(rect: Rect, p: Vec, margin = 0): boolean {
  return p.x >= rect.x - margin && p.x <= rect.x + rect.w + margin && p.y >= rect.y - margin && p.y <= rect.y + rect.h + margin;
}

/** The top-left corner of what a member sees: the camera on the member's view focus. */
export function cameraOf(state: GameState, m: Member): Vec {
  const focus = viewFocus(state, m);
  return cameraIn(areaAt(state, focus), focus);
}

/** A screen position (0–SCREEN_WIDTH × 0–SCREEN_HEIGHT) as the map position under it. */
export function toMapAim(aim: Vec | null, camera: Vec): Vec | null {
  return aim && { x: aim.x + camera.x, y: aim.y + camera.y };
}

/**
 * The aim a member's input should carry: during a run, and while placing a wall over the paused run,
 * the map position under the cursor; otherwise (shop, pause shop, start screen) the screen position as
 * it is, since the shop's popups are laid out on screen.
 */
export function inputAim(state: GameState, m: Member | undefined, aim: Vec | null): Vec | null {
  const onMap = state.phase === 'playing' && (!state.paused || m?.placing === 'wall');
  return onMap && m ? toMapAim(aim, cameraOf(state, m)) : aim;
}
