/** Moving and zooming the map: which place of it is in the middle of the window, and how large it is drawn. */
import { SCREEN_WIDTH } from '../game/constants';
import type { Vec, Wall } from '../game/types';

export interface MapCamera extends Vec {
  /** Window units per unit of the map. */
  scale: number;
}
export interface Size {
  w: number;
  h: number;
}

/** Free space around everything when zoomed out all the way, and how much of something explored always stays in view. */
const MARGIN = 45;
const KEPT_IN_VIEW = 60;
/** How wide the map is when it is opened: almost three large rooms. */
const OPEN_WIDTH = 5600;

/** At the smallest scale all that is explored fits, and little is never drawn larger than when the map opens. The largest one shows a room of one screen. */
export function scaleLimits(floors: readonly Wall[], size: Size): { least: number; most: number } {
  const most = size.w / SCREEN_WIDTH;
  if (floors.length === 0) return { least: size.w / OPEN_WIDTH, most };
  const left = Math.min(...floors.map((f) => f.x));
  const top = Math.min(...floors.map((f) => f.y));
  const w = Math.max(...floors.map((f) => f.x + f.w)) - left;
  const h = Math.max(...floors.map((f) => f.y + f.h)) - top;
  return { least: Math.min(size.w / OPEN_WIDTH, (size.w - 2 * MARGIN) / w, (size.h - 2 * MARGIN) / h), most };
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The nearest camera that keeps to the limits and has something explored in view. */
export function kept(camera: MapCamera, floors: readonly Wall[], size: Size): MapCamera {
  const { least, most } = scaleLimits(floors, size);
  const scale = clamp(camera.scale, least, most);
  const beyond = { x: (size.w / 2 - KEPT_IN_VIEW) / scale, y: (size.h / 2 - KEPT_IN_VIEW) / scale };
  let best: Vec = camera;
  let least2 = Infinity;
  for (const f of floors) {
    const p = { x: clamp(camera.x, f.x - beyond.x, f.x + f.w + beyond.x), y: clamp(camera.y, f.y - beyond.y, f.y + f.h + beyond.y) };
    const d = Math.hypot(p.x - camera.x, p.y - camera.y);
    if (d < least2) [best, least2] = [p, d];
  }
  return { x: best.x, y: best.y, scale };
}

/** Just opened: with this place in the middle. */
export const opened = (at: Vec, floors: readonly Wall[], size: Size): MapCamera => kept({ x: at.x, y: at.y, scale: size.w / OPEN_WIDTH }, floors, size);

/** Everything explored in the window. */
export function overview(floors: readonly Wall[], size: Size): MapCamera {
  const left = Math.min(...floors.map((f) => f.x));
  const right = Math.max(...floors.map((f) => f.x + f.w));
  const top = Math.min(...floors.map((f) => f.y));
  const bottom = Math.max(...floors.map((f) => f.y + f.h));
  return { x: (left + right) / 2, y: (top + bottom) / 2, scale: scaleLimits(floors, size).least };
}

/** Dragged by so much of the window. */
export const moved = (camera: MapCamera, by: Vec, floors: readonly Wall[], size: Size): MapCamera =>
  kept({ ...camera, x: camera.x - by.x / camera.scale, y: camera.y - by.y / camera.scale }, floors, size);

/** Zoomed so that what is at this place of the window stays there. At the smallest scale all that is explored is in view. */
export function zoomed(camera: MapCamera, factor: number, at: Vec, floors: readonly Wall[], size: Size): MapCamera {
  const { least, most } = scaleLimits(floors, size);
  const scale = clamp(camera.scale * factor, least, most);
  if (scale === least && floors.length > 0) return overview(floors, size);
  const by = 1 / camera.scale - 1 / scale;
  return kept({ x: camera.x + (at.x - size.w / 2) * by, y: camera.y + (at.y - size.h / 2) * by, scale }, floors, size);
}
