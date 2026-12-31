/** The adventure's map: what has been explored, to move and zoom. Like the inventory, it belongs to this browser. */
import type { Theme } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { Vec } from '../game/types';
import atlas from '../render/assets/sprites.json';
import sheetUrl from '../render/assets/sprites.png';
import { moved, opened, zoomed, type MapCamera, type Size } from '../render/mapCamera';
import type { MapView } from '../render/mapView';
import { slotColor } from '../render/players';
import { prompts } from '../render/prompts';
import { el } from './inventory';

/** The canvas in arena units: everything is drawn in these, whatever the size of the window. */
const SIZE: Size = { w: 880, h: 470 };
const ZOOM_STEP = 1.4;
/** Names are never smaller than this many pixels on the device. */
const SMALLEST_TEXT = 11;

const FLOORS: Record<Theme | 'none', string> = { none: '#232b3d', laser: '#43222a', blast: '#443019', grass: '#20402a' };
const WALLS: Record<Theme | 'none', string> = { none: '#8d9ab8', laser: '#d07078', blast: '#d69a55', grass: '#6fbf7c' };
const COLORS = { door: '#ffd24a', cracked: '#b9a48a', line: 'rgba(143, 163, 200, 0.45)', teleport: '#5ad1ff', arrival: '#7a879f', pad: '#1c4456', exit: '#7dff9b', text: '#e8ecf4', back: '#0b0d12' };
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export interface WorldMap {
  /** Shows the map, or hides it (null). `group`: says that the others play on. */
  show(view: MapView | null, group: boolean, touch: boolean): void;
}

export function createWorldMap(stage: HTMLElement, gameCanvas: HTMLCanvasElement, actions: { onClose(): void }): WorldMap {
  const root = Object.assign(document.createElement('div'), { id: 'world-map', hidden: true });
  const title = el('h2', '', 'Map');
  const note = el('span', 'map-note', 'The others play on while you are here.');
  const canvas = document.createElement('canvas');
  const button = (label: string, name: string, className: string, onClick: () => void) => {
    const b = Object.assign(el('button', className, label), { type: 'button' });
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => {
      // Without the focus on it, the game's keys work again at once.
      b.blur();
      onClick();
    });
    return b;
  };
  const middle: Vec = { x: SIZE.w / 2, y: SIZE.h / 2 };
  const zooms = el('div', 'map-zooms');
  zooms.append(button('+', 'Zoom in', '', () => zoom(ZOOM_STEP, middle)), button('−', 'Zoom out', '', () => zoom(1 / ZOOM_STEP, middle)));
  const frame = el('div', 'map-frame');
  frame.append(canvas, zooms);
  const hint = el('span', 'map-hint');
  const top = el('div', 'map-line');
  top.append(title, note);
  const bottom = el('div', 'map-line');
  bottom.append(hint, button('Close', 'Close the map', 'map-close', actions.onClose));
  root.append(top, frame, bottom);
  stage.append(root);

  const sheet = new Image();
  sheet.src = sheetUrl;
  sheet.addEventListener('load', () => draw());

  let view: MapView | null = null;
  let camera: MapCamera | null = null;
  let drawn = '';
  /** Pixels of the page per arena unit. */
  let pixels = 1;

  const change = (next: MapCamera) => {
    camera = next;
    draw();
  };
  const zoom = (factor: number, at: Vec) => {
    if (view && camera) change(zoomed(camera, factor, at, view.floors, SIZE));
  };
  const place = (e: MouseEvent): Vec => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE.w, y: ((e.clientY - r.top) / r.height) * SIZE.h };
  };
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    // Mice send steps of about 100, touchpads many small ones.
    zoom(Math.exp(-Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 30 : 1))) / 350), place(e));
  }, { passive: false });
  let drag: { id: number; at: Vec } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (drag || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, at: place(e) };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId || !view || !camera) return;
    const at = place(e);
    const by = { x: at.x - drag.at.x, y: at.y - drag.at.y };
    drag.at = at;
    change(moved(camera, by, view.floors, SIZE));
  });
  const endDrag = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const fit = () => {
    pixels = gameCanvas.clientWidth / SCREEN_WIDTH;
    root.style.fontSize = `${pixels * 16}px`;
    const sharp = pixels * window.devicePixelRatio;
    canvas.width = Math.round(SIZE.w * sharp);
    canvas.height = Math.round(SIZE.h * sharp);
    draw();
  };
  new ResizeObserver(fit).observe(gameCanvas);

  function draw(): void {
    const ctx = canvas.getContext('2d');
    if (!ctx || !view || !camera || root.hidden) return;
    const { x, y, scale } = camera;
    const k = canvas.width / SIZE.w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = COLORS.back;
    ctx.fillRect(0, 0, SIZE.w, SIZE.h);
    const at = (p: Vec): Vec => ({ x: (p.x - x) * scale + SIZE.w / 2, y: (p.y - y) * scale + SIZE.h / 2 });
    // On whole pixels, so that no gap shows between parts of the same floor.
    const whole = (n: number) => Math.round(n * k) / k;
    const fill = (r: Vec & Size, color: string, least = 0) => {
      const a = at(r);
      const b = at({ x: r.x + r.w, y: r.y + r.h });
      const [left, upper] = [whole(a.x), whole(a.y)];
      ctx.fillStyle = color;
      ctx.fillRect(left, upper, Math.max(least, whole(b.x) - left), Math.max(least, whole(b.y) - upper));
    };
    const circle = (p: Vec, r: number) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    };
    const textSize = Math.max(14, SMALLEST_TEXT / pixels);
    /** Text with a dark edge, so that it can be read on everything. */
    const write = (text: string, p: Vec, color: string, size = textSize) => {
      ctx.font = `600 ${size}px ${FONT}`;
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = COLORS.back;
      ctx.strokeText(text, p.x, p.y);
      ctx.fillStyle = color;
      ctx.fillText(text, p.x, p.y);
    };
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2;
    for (const line of view.lines) {
      const [a, b] = [at(line.from), at(line.to)];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const f of view.floors) fill(f, FLOORS[f.theme ?? 'none']);
    for (const w of view.walls) fill(w, w.kind === 'wall' ? WALLS[w.theme ?? 'none'] : COLORS[w.kind], w.kind === 'wall' ? 1 : 2.5);
    // Marks keep their size, but don't cover a small room.
    const mark = Math.max(4, Math.min(9, scale * 45));
    for (const t of view.teleports) {
      const p = at(t);
      circle(p, mark);
      ctx.fillStyle = t.kind === 'known' ? COLORS.pad : COLORS.back;
      ctx.fill();
      ctx.strokeStyle = t.kind === 'arrival' ? COLORS.arrival : COLORS.teleport;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (t.kind === 'unknown') write('?', { x: p.x, y: p.y + 0.5 }, COLORS.door, Math.max(textSize, mark * 1.7));
    }
    const shop = atlas.frames.shop.frame;
    ctx.imageSmoothingEnabled = false;
    for (const s of view.shops) {
      const p = at(s);
      const w = mark * 3.2;
      const h = (w * shop.h) / shop.w;
      if (sheet.complete && sheet.naturalWidth > 0) ctx.drawImage(sheet, shop.x, shop.y, shop.w, shop.h, p.x - w / 2, p.y - h / 2, w, h);
    }
    if (view.exit) {
      const p = at(view.exit);
      circle(p, mark * 1.4);
      ctx.strokeStyle = COLORS.exit;
      ctx.lineWidth = 3;
      ctx.stroke();
      write('Exit', { x: p.x, y: p.y - mark * 1.4 - textSize * 0.8 }, COLORS.exit);
    }
    // A name that would cover another one is left out; zooming in brings it back.
    const written: { x: number; y: number; w: number }[] = [];
    for (const n of view.names) {
      ctx.font = `600 ${textSize}px ${FONT}`;
      const p = at(n);
      const w = ctx.measureText(n.text).width;
      if (written.some((o) => Math.abs(o.x - p.x) < (o.w + w) / 2 + 4 && Math.abs(o.y - p.y) < textSize)) continue;
      written.push({ x: p.x, y: p.y, w });
      write(n.text, { x: p.x, y: p.y - textSize * 0.75 }, COLORS.text);
    }
    for (const m of view.players) {
      const p = at(m);
      const color = slotColor(m.slot);
      const r = m.you ? 7.5 : 6;
      if (m.dead) {
        ctx.beginPath();
        for (const d of [-1, 1]) {
          ctx.moveTo(p.x - r * d, p.y - r);
          ctx.lineTo(p.x + r * d, p.y + r);
        }
        for (const [w, c] of [[7, COLORS.back], [3.5, color]] as const) {
          ctx.lineWidth = w;
          ctx.strokeStyle = c;
          ctx.stroke();
        }
      } else {
        circle(p, r);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = m.you ? '#ffffff' : COLORS.back;
        ctx.stroke();
      }
      if (!m.you) write(m.dead ? `${m.name} (dead)` : m.name, { x: p.x, y: p.y + r + textSize * 0.8 }, color);
      else if (m.dead) write('You (dead)', { x: p.x, y: p.y + r + textSize * 0.8 }, color);
    }
  }
  fit();

  return {
    show(next, group, touch) {
      if (next === null) {
        root.hidden = true;
        view = camera = drag = null;
        drawn = '';
        return;
      }
      const key = JSON.stringify([next, group, touch]);
      if (key === drawn) return;
      drawn = key;
      view = next;
      root.hidden = false;
      note.hidden = !group;
      hint.textContent = prompts(touch).mapHint;
      camera ??= opened(next.players.at(-1) ?? middle, next.floors, SIZE);
      draw();
    },
  };
}
