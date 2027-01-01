/** Items on the map's window: which one is meant by pointing or tapping, and where its name goes. */
import type { Vec, Wall } from '../game/types';
import type { MapCamera, Size } from './mapCamera';

/** How far from a picture's middle it can be meant, in units of the window. A finger is less exact. */
export const MOUSE_REACH = 14;
export const FINGER_REACH = 26;

/** Where a place of the map is in the window. */
export const inWindow = (p: Vec, camera: MapCamera, size: Size): Vec => ({ x: (p.x - camera.x) * camera.scale + size.w / 2, y: (p.y - camera.y) * camera.scale + size.h / 2 });

/** The one nearest to a place of the window and within reach, or undefined. */
export function itemAt<T extends Vec>(items: readonly T[], at: Vec, camera: MapCamera, size: Size, reach: number): T | undefined {
  let best: T | undefined;
  let least = reach;
  for (const item of items) {
    const p = inWindow(item, camera, size);
    const d = Math.hypot(p.x - at.x, p.y - at.y);
    // The later of two is drawn on top.
    if (d <= least) [best, least] = [item, d];
  }
  return best;
}

/** Free space between a picture and its name, and between the name and the edge. */
const GAP = 4;

/** Where a box of this size goes that names the picture at `p`: above it, or below where there is no room, all in the window and not under `covered`. */
export function nameBox(p: Vec, picture: number, box: Size, size: Size, covered: Wall): Wall {
  const above = p.y - picture / 2 - GAP - box.h;
  const y = above >= GAP ? above : p.y + picture / 2 + GAP;
  const beside = y + box.h > covered.y && y < covered.y + covered.h;
  const right = beside ? Math.min(size.w, covered.x) : size.w;
  return { x: Math.max(GAP, Math.min(right - GAP - box.w, p.x - box.w / 2)), y, w: box.w, h: box.h };
}
