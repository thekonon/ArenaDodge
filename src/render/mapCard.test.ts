import { describe, expect, it } from 'vitest';
import { MAPS } from '../game/maps';
import { previewLayout } from './mapCard';

describe('previewLayout', () => {
  it('fits a wide map to the box width and centres it vertically, keeping the aspect', () => {
    const p = previewLayout(MAPS.canyon, { x: 10, y: 20, w: 200, h: 200 });
    expect(p.outline.w).toBeCloseTo(200);
    expect(p.outline.h).toBeCloseTo(80);
    expect(p.outline.x).toBeCloseTo(10);
    expect(p.outline.y).toBeCloseTo(80);
    expect(p.start).toEqual({ x: 10 + 500 / 24, y: 80 + 960 / 24 });
  });

  it('fits a tall box by height and scales every wall', () => {
    const p = previewLayout(MAPS.ruins, { x: 0, y: 0, w: 300, h: 100 });
    expect(p.outline.h).toBeCloseTo(100);
    expect(p.outline.w / p.outline.h).toBeCloseTo(3840 / 2560);
    expect(p.walls).toHaveLength(MAPS.ruins.walls.length);
    for (const w of p.walls) {
      expect(w.x).toBeGreaterThanOrEqual(p.outline.x - 1e-9);
      expect(w.x + w.w).toBeLessThanOrEqual(p.outline.x + p.outline.w + 1e-9);
    }
  });

  it('keeps hairline walls at least one unit wide', () => {
    const p = previewLayout(MAPS.fortress, { x: 0, y: 0, w: 40, h: 40 });
    for (const w of p.walls) expect(Math.min(w.w, w.h)).toBeGreaterThanOrEqual(1);
  });
});
