/**
 * A map's card: its name, its size in screens and a small preview drawn to scale. Shared by the
 * lobby (a canvas in each card button) and the shop's "Choose map" popup (on the UI canvas).
 */
import { mapSizeLabel, type GameMap } from '../game/maps';
import type { Vec, Wall } from '../game/types';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PreviewLayout {
  outline: Box;
  walls: Box[];
  start: Vec;
}

/** The map scaled to fit `box` with its aspect kept, centred in it. */
export function previewLayout(map: Pick<GameMap, 'width' | 'height' | 'walls' | 'start'>, box: Box): PreviewLayout {
  const k = Math.min(box.w / map.width, box.h / map.height);
  const w = map.width * k;
  const h = map.height * k;
  const x0 = box.x + (box.w - w) / 2;
  const y0 = box.y + (box.h - h) / 2;
  const scaled = (r: Wall): Box => ({ x: x0 + r.x * k, y: y0 + r.y * k, w: Math.max(1, r.w * k), h: Math.max(1, r.h * k) });
  return {
    outline: { x: x0, y: y0, w, h },
    walls: map.walls.map(scaled),
    start: { x: x0 + map.start.x * k, y: y0 + map.start.y * k },
  };
}

const CARD = {
  panel: '#141824',
  border: '#3a4560',
  selected: '#5ad1ff',
  floor: '#0d1018',
  wall: '#8a94a8',
  start: '#5ad1ff',
  text: '#e8ecf4',
  dim: '#8a94a8',
};
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * Draws a card in `box`: a dark panel, the preview, the name and the size, with a cyan border when
 * selected. `key` (such as "1") is shown before the name; `minFont` is the smallest text size allowed.
 */
export function drawMapCard(ctx: CanvasRenderingContext2D, map: GameMap, box: Box, selected: boolean, key = '', minFont = 0): void {
  const pad = Math.max(4, box.w * 0.06);
  const nameSize = Math.max(minFont, box.w * 0.105);
  const sizeSize = Math.max(minFont, box.w * 0.075);
  ctx.fillStyle = CARD.panel;
  ctx.strokeStyle = selected ? CARD.selected : CARD.border;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, Math.min(10, box.w * 0.07));
  ctx.fill();
  ctx.stroke();

  const textSpace = nameSize * 1.3 + sizeSize * 1.4 + pad;
  const p = previewLayout(map, { x: box.x + pad, y: box.y + pad, w: box.w - 2 * pad, h: box.h - 2 * pad - textSpace });
  ctx.fillStyle = CARD.floor;
  ctx.fillRect(p.outline.x, p.outline.y, p.outline.w, p.outline.h);
  ctx.strokeStyle = CARD.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(p.outline.x, p.outline.y, p.outline.w, p.outline.h);
  ctx.fillStyle = CARD.wall;
  for (const w of p.walls) ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.fillStyle = CARD.start;
  ctx.beginPath();
  ctx.arc(p.start.x, p.start.y, Math.max(2, box.w * 0.025), 0, Math.PI * 2);
  ctx.fill();

  const cx = box.x + box.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${nameSize}px ${FONT}`;
  ctx.fillStyle = selected ? CARD.selected : CARD.text;
  ctx.fillText(key ? `[${key}] ${map.name}` : map.name, cx, box.y + box.h - pad - sizeSize * 1.4 - nameSize * 0.6);
  ctx.font = `600 ${sizeSize}px ${FONT}`;
  ctx.fillStyle = CARD.dim;
  ctx.fillText(mapSizeLabel(map), cx, box.y + box.h - pad - sizeSize * 0.6);
}
