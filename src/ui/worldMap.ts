/** The adventure's map: what has been explored, to move and zoom. Like the inventory, it belongs to this browser. */
import { PLATE_SIZE, type GroundKind, type Theme } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import atlas from '../render/assets/sprites.json';
import sheetUrl from '../render/assets/sprites.png';
import { moved, opened, zoomed, type MapCamera, type Size } from '../render/mapCamera';
import { FINGER_REACH, inWindow, itemAt, MOUSE_REACH, nameBox } from '../render/mapItems';
import type { ItemPlace, MapView } from '../render/mapView';
import { slotColor } from '../render/players';
import { prompts } from '../render/prompts';
import { crafterFrame, itemFrame } from '../render/sprites';
import { el } from './inventory';

/** The canvas in arena units: everything is drawn in these, whatever the size of the window. */
const SIZE: Size = { w: 880, h: 470 };
const ZOOM_STEP = 1.4;
/** Names are never smaller than this many pixels on the device. */
const SMALLEST_TEXT = 11;
/** An item's picture is never smaller than this, or it couldn't be recognised with everything in view. */
const SMALLEST_ITEM = 12;
/** Where the + and − buttons cover the canvas. */
const BUTTONS: Wall = { x: SIZE.w - 50, y: SIZE.h - 95, w: 50, h: 95 };
/** A finger that moves less than this has tapped. */
const TAP_MOVES = 8;

const FLOORS: Record<Theme | 'none', string> = { none: '#232b3d', laser: '#43222a', blast: '#443019', grass: '#20402a', frost: '#2a3d50', fort: '#3d3722', lava: '#351c1c' };
const WALLS: Record<Theme | 'none', string> = { none: '#8d9ab8', laser: '#d07078', blast: '#d69a55', grass: '#6fbf7c', frost: '#b9dcf0', fort: '#c9b67c', lava: '#b08a84' };
const GROUND: Record<GroundKind, string> = { snow: '#8494aa', ice: '#2f6ea3', 'thin-ice': '#4f93a8', lava: '#e0561a', water: '#2f8fc0' };
const COLORS = { door: '#ffd24a', cracked: '#b9a48a', gate: '#ff9f43', block: '#a8b4cf', line: 'rgba(143, 163, 200, 0.45)', teleport: '#5ad1ff', portal: '#c38bff', boss: '#ff8a1f', arrival: '#7a879f', pad: '#1c4456', exit: '#7dff9b', text: '#e8ecf4', back: '#0b0d12', under: 'rgba(11, 13, 18, 0.7)', label: 'rgba(11, 13, 18, 0.94)' };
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
  let drag: { id: number; at: Vec; from: Vec; far: boolean } | null = null;
  /** Where the mouse points without a button held, and the place on the map of the item that was tapped. */
  let mouse: Vec | null = null;
  let tapped: Vec | null = null;
  const named = (): ItemPlace | undefined => {
    if (!view || !camera) return undefined;
    if (mouse) return itemAt(view.items, mouse, camera, SIZE, MOUSE_REACH);
    return view.items.find((i) => i.x === tapped?.x && i.y === tapped.y);
  };
  const point = (at: Vec | null) => {
    const before = named();
    mouse = at;
    if (named() !== before) draw();
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (drag || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const at = place(e);
    drag = { id: e.pointerId, at, from: at, far: false };
    if (e.pointerType === 'mouse') tapped = null;
    point(null);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag && e.pointerType === 'mouse') point(place(e));
    if (drag?.id !== e.pointerId || !view || !camera) return;
    const at = place(e);
    drag.far ||= Math.hypot(at.x - drag.from.x, at.y - drag.from.y) >= TAP_MOVES;
    const by = { x: at.x - drag.at.x, y: at.y - drag.at.y };
    drag.at = at;
    change(moved(camera, by, view.floors, SIZE));
  });
  const endDrag = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const tap = !drag.far;
    endDrag(e);
    if (e.pointerType === 'mouse') point(place(e));
    else if (tap && view && camera) {
      const item = itemAt(view.items, place(e), camera, SIZE, FINGER_REACH);
      tapped = item ? { x: item.x, y: item.y } : null;
      draw();
    }
  });
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') point(null);
  });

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
    const { scale } = camera;
    const shown = camera;
    const k = canvas.width / SIZE.w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = COLORS.back;
    ctx.fillRect(0, 0, SIZE.w, SIZE.h);
    const at = (p: Vec): Vec => inWindow(p, shown, SIZE);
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
    for (const g of view.ground) {
      fill(g, GROUND[g.kind]);
      // Breaking ice with the lines of its plates, where they aren't too close together.
      if (g.kind !== 'thin-ice' || scale * PLATE_SIZE < 5) continue;
      ctx.strokeStyle = COLORS.back;
      ctx.lineWidth = 0.75;
      const [a, b] = [at(g), at({ x: g.x + g.w, y: g.y + g.h })];
      ctx.beginPath();
      for (let x = a.x; x <= b.x + 0.1; x += scale * PLATE_SIZE) ctx.moveTo(x, a.y), ctx.lineTo(x, b.y);
      for (let y = a.y; y <= b.y + 0.1; y += scale * PLATE_SIZE) ctx.moveTo(a.x, y), ctx.lineTo(b.x, y);
      ctx.stroke();
    }
    for (const w of view.walls) fill(w, w.kind === 'wall' ? WALLS[w.theme ?? 'none'] : COLORS[w.kind], w.kind === 'wall' ? 1 : 2.5);
    // Marks keep their size, but don't cover a small room.
    const mark = Math.max(4, Math.min(9, scale * 45));
    for (const t of view.teleports) {
      const p = at(t);
      circle(p, mark);
      ctx.fillStyle = t.kind === 'known' ? COLORS.pad : COLORS.back;
      ctx.fill();
      ctx.strokeStyle = t.boss ? COLORS.boss : t.portal ? COLORS.portal : t.kind === 'arrival' ? COLORS.arrival : COLORS.teleport;
      ctx.lineWidth = t.portal || t.boss ? 3 : 2;
      ctx.stroke();
      if (t.boss || t.kind === 'unknown') write(t.boss ? '!' : '?', { x: p.x, y: p.y + 0.5 }, COLORS.door, Math.max(textSize, mark * 1.7));
    }
    const ready = sheet.complete && sheet.naturalWidth > 0;
    ctx.imageSmoothingEnabled = false;
    for (const [places, { frame: f }] of [[view.volcanoes, atlas.frames.volcano], [view.shops, atlas.frames.shop], ...view.craftsmen.map((c) => [[c], atlas.frames[crafterFrame(c.role)]] as const)] as const) {
      for (const p of places.map(at)) {
        const w = mark * 3.2;
        const h = (w * f.h) / f.w;
        if (ready) ctx.drawImage(sheet, f.x, f.y, f.w, f.h, p.x - w / 2, p.y - h / 2, w, h);
      }
    }
    const picture = Math.max(SMALLEST_ITEM, mark * 2.4);
    for (const i of view.items) {
      const p = at(i);
      // On a dark disc, so that it stands out on every floor.
      circle(p, picture * 0.68);
      ctx.fillStyle = COLORS.under;
      ctx.fill();
      const f = atlas.frames[itemFrame(i.kind)].frame;
      if (ready) ctx.drawImage(sheet, f.x, f.y, f.w, f.h, whole(p.x - picture / 2), whole(p.y - picture / 2), picture, picture);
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
    const item = named();
    if (item) {
      ctx.font = `600 ${textSize}px ${FONT}`;
      const line = textSize * 1.3;
      const size = { w: Math.max(...item.names.map((n) => ctx.measureText(n).width)) + 14, h: item.names.length * line + 6 };
      const box = nameBox(at(item), picture, size, SIZE, BUTTONS);
      ctx.fillStyle = COLORS.label;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = COLORS.door;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      item.names.forEach((n, i) => write(n, { x: box.x + box.w / 2, y: box.y + 3 + line * (i + 0.5) }, COLORS.text));
    }
  }
  fit();

  return {
    show(next, group, touch) {
      if (next === null) {
        root.hidden = true;
        view = camera = drag = mouse = tapped = null;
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
