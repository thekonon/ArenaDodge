/** Maps a run can be played on, and the camera that shows each player one screen of it. */
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './constants';
import { isActive } from './members';
import type { GameState, MapId, Member, Vec, Wall } from './types';

export interface GameMap {
  id: MapId;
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

export const MAPS: Readonly<Record<MapId, GameMap>> = {
  /**
   * The first real map, 3 × 3 screens: a long wall across the middle from the left edge meets a
   * vertical wall in a T; players start in the lower-left room, whose only way out is under the
   * vertical wall.
   */
  divide: {
    id: 'divide',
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
   * The old single-screen arena, exactly as it was. Not offered to players; the rule tests use it, and
   * it is the template for small maps.
   */
  classic: {
    id: 'classic',
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    walls: [],
    start: { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 },
    waveWalls: true,
    spawns: 'edges',
    pickups: 'anywhere',
  },
};

/** The map every new game is played on. */
export const DEFAULT_MAP_ID: MapId = 'divide';

/** The largest width and height of any map (for clamping positions from the network). */
export const MAX_MAP_WIDTH = Math.max(...Object.values(MAPS).map((m) => m.width));
export const MAX_MAP_HEIGHT = Math.max(...Object.values(MAPS).map((m) => m.height));

export function mapOf(state: Pick<GameState, 'mapId'>): GameMap {
  return MAPS[state.mapId];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Top-left corner of the view centred on p, stopped at the map's edges (always 0, 0 on a one-screen map). */
export function cameraFor(map: GameMap, p: Vec): Vec {
  return {
    x: clamp(p.x - SCREEN_WIDTH / 2, 0, Math.max(0, map.width - SCREEN_WIDTH)),
    y: clamp(p.y - SCREEN_HEIGHT / 2, 0, Math.max(0, map.height - SCREEN_HEIGHT)),
  };
}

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
  const at = cameraFor(mapOf(state), viewFocus(state, m));
  return { x: at.x, y: at.y, w: SCREEN_WIDTH, h: SCREEN_HEIGHT };
}

/** Whether p lies inside the rect grown by `margin` on every side (shrunk for a negative margin). */
export function inView(rect: Rect, p: Vec, margin = 0): boolean {
  return p.x >= rect.x - margin && p.x <= rect.x + rect.w + margin && p.y >= rect.y - margin && p.y <= rect.y + rect.h + margin;
}

/** The top-left corner of what a member sees: the camera on the member's view focus. */
export function cameraOf(state: GameState, m: Member): Vec {
  return cameraFor(mapOf(state), viewFocus(state, m));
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
