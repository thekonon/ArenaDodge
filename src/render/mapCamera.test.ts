import { describe, expect, it } from 'vitest';
import { noise } from '../game/recordedRun';
import type { Vec, Wall } from '../game/types';
import { kept, moved, opened, overview, scaleLimits, zoomed, type MapCamera } from './mapCamera';

const size = { w: 900, h: 480 };
const rooms: Wall[] = [{ x: 0, y: 0, w: 960, h: 640 }, { x: 5000, y: 0, w: 1920, h: 1280 }, { x: 5000, y: 6000, w: 1920, h: 640 }];
const middle = { x: size.w / 2, y: size.h / 2 };
const inWindow = (c: MapCamera, p: Vec): Vec => ({ x: (p.x - c.x) * c.scale + size.w / 2, y: (p.y - c.y) * c.scale + size.h / 2 });
const visible = (c: MapCamera, r: Wall) => {
  const [a, b] = [inWindow(c, r), inWindow(c, { x: r.x + r.w, y: r.y + r.h })];
  return Math.min(b.x, size.w) - Math.max(a.x, 0) > 0 && Math.min(b.y, size.h) - Math.max(a.y, 0) > 0;
};
const entirely = (c: MapCamera, r: Wall) => {
  const [a, b] = [inWindow(c, r), inWindow(c, { x: r.x + r.w, y: r.y + r.h })];
  return a.x >= 0 && a.y >= 0 && b.x <= size.w && b.y <= size.h;
};

describe('Moving and zooming the map', () => {
  it('opens with your place in the middle, and your room large enough to recognise', () => {
    const c = opened({ x: 5300, y: 700 }, rooms, size);
    expect(inWindow(c, { x: 5300, y: 700 })).toEqual(middle);
    expect(1920 * c.scale).toBeGreaterThan(size.w / 3);
    expect(1920 * c.scale).toBeLessThan(size.w);
    expect(entirely(opened({ x: 100, y: 100 }, rooms.slice(0, 1), size), rooms[0]!)).toBe(true);
  });

  it('zoomed out all the way, everything is in the window; zoomed in, a room of one screen fills it', () => {
    let c = opened({ x: 100, y: 100 }, rooms, size);
    for (let i = 0; i < 30; i++) c = zoomed(c, 0.8, { x: 10, y: 10 }, rooms, size);
    expect(rooms.every((r) => entirely(c, r))).toBe(true);
    for (let i = 0; i < 60; i++) c = zoomed(c, 1.25, middle, rooms, size);
    expect(960 * c.scale).toBeCloseTo(size.w);
  });

  it('zooms towards the cursor', () => {
    const c = opened({ x: 5900, y: 600 }, rooms, size);
    const at = { x: 600, y: 300 };
    const z = zoomed(c, 1.2, at, rooms, size);
    const p = { x: c.x + (at.x - size.w / 2) / c.scale, y: c.y + (at.y - size.h / 2) / c.scale };
    expect(inWindow(z, p).x).toBeCloseTo(at.x);
    expect(inWindow(z, p).y).toBeCloseTo(at.y);
  });

  it('moves with the mouse', () => {
    const c = opened({ x: 5900, y: 600 }, rooms, size);
    const m = moved(c, { x: 50, y: -20 }, rooms, size);
    expect(inWindow(m, c).x).toBeCloseTo(size.w / 2 + 50);
    expect(inWindow(m, c).y).toBeCloseTo(size.h / 2 - 20);
  });

  it('always has something explored in view, however it is dragged and zoomed', () => {
    let c = opened({ x: 100, y: 100 }, rooms, size);
    for (let i = 0; i < 5000; i++) {
      c = noise(i) < 0.3 ? zoomed(c, 0.5 + noise(i + 0.5) * 1.5, { x: noise(i + 0.2) * size.w, y: noise(i + 0.3) * size.h }, rooms, size) : moved(c, { x: (noise(i + 0.1) - 0.5) * 3000, y: (noise(i + 0.7) - 0.5) * 3000 }, rooms, size);
      const { least, most } = scaleLimits(rooms, size);
      if (!rooms.some((r) => visible(c, r)) || c.scale < least - 1e-9 || c.scale > most + 1e-9) throw new Error(`step ${i}: ${JSON.stringify(c)}`);
    }
  });

  it('stays where it is when that is fine', () => {
    const c = overview(rooms, size);
    expect(kept(c, rooms, size)).toEqual(c);
  });
});
