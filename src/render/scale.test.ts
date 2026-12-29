import { describe, expect, it } from 'vitest';
import { fitZoom } from './scale';

describe('fitZoom', () => {
  it.each([
    [1920, 1080, 3],
    [1280, 720, 2],
    [960, 640, 2],
    [500, 400, 1],
    [480, 320, 1],
  ])('%i×%i gives zoom %d', (w, h, zoom) => {
    expect(fitZoom(w, h)).toBe(zoom);
  });

  it('touch mode always gets the exact fit', () => {
    expect(fitZoom(844, 390, true)).toBe(1.21875);
    expect(fitZoom(1024, 768, true)).toBeCloseTo(1024 / 480, 12);
    expect(fitZoom(1920, 1080, false)).toBe(3);
  });

  it('a window smaller than 480×320 gets the exact fit', () => {
    expect(fitZoom(400, 300)).toBeCloseTo(400 / 480, 12);
    expect(fitZoom(600, 160)).toBe(0.5);
  });
});
