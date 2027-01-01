import { describe, expect, it } from 'vitest';
import type { MapCamera } from './mapCamera';
import { FINGER_REACH, inWindow, itemAt, MOUSE_REACH, nameBox } from './mapItems';

const SIZE = { w: 880, h: 470 };
const BUTTONS = { x: 830, y: 375, w: 50, h: 95 };

describe('Which item is meant', () => {
  const items = [{ x: 1000, y: 1000, n: 'a' }, { x: 1100, y: 1000, n: 'b' }];

  it.each([0.05, 0.16, 0.92])('the nearest within reach, at scale %f', (scale) => {
    const camera: MapCamera = { x: 1000, y: 1000, scale };
    const [a, b] = items.map((i) => inWindow(i, camera, SIZE));
    expect(a).toEqual({ x: 440, y: 235 });
    expect(b!.x).toBeCloseTo(440 + 100 * scale);
    for (const reach of [MOUSE_REACH, FINGER_REACH]) {
      // On the side away from the other one.
      expect(itemAt(items, { x: a!.x - reach + 0.01, y: a!.y }, camera, SIZE, reach)?.n).toBe('a');
      expect(itemAt(items, { x: a!.x - reach - 0.01, y: a!.y }, camera, SIZE, reach)).toBeUndefined();
      expect(itemAt(items, { x: b!.x + 1, y: b!.y }, camera, SIZE, reach)?.n).toBe('b');
      expect(itemAt(items, { x: a!.x - 1, y: a!.y }, camera, SIZE, reach)?.n).toBe('a');
    }
    expect(itemAt([], a!, camera, SIZE, FINGER_REACH)).toBeUndefined();
  });

  it('a finger reaches further than the mouse', () => {
    const camera: MapCamera = { x: 1000, y: 1000, scale: 0.16 };
    const beside = { x: 420, y: 235 };
    expect(itemAt(items, beside, camera, SIZE, MOUSE_REACH)).toBeUndefined();
    expect(itemAt(items, beside, camera, SIZE, FINGER_REACH)?.n).toBe('a');
  });
});

describe('Where the name goes', () => {
  const box = { w: 120, h: 24 };

  it('above the picture, or below at the top', () => {
    expect(nameBox({ x: 400, y: 200 }, 20, box, SIZE, BUTTONS)).toEqual({ x: 340, y: 162, ...box });
    expect(nameBox({ x: 400, y: 20 }, 20, box, SIZE, BUTTONS)).toEqual({ x: 340, y: 34, ...box });
  });

  it('is all in the window and never under the buttons or over the picture, wherever that is', () => {
    for (const size of [box, { w: 260, h: 90 }]) {
      for (let x = 0; x <= SIZE.w; x += 10) {
        for (let y = 0; y <= SIZE.h; y += 10) {
          const b = nameBox({ x, y }, 20, size, SIZE, BUTTONS);
          expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= SIZE.w && b.y + b.h <= SIZE.h, `${x},${y}`).toBe(true);
          expect(b.x + b.w > BUTTONS.x && b.y + b.h > BUTTONS.y, `${x},${y} under the buttons`).toBe(false);
          expect(b.y + b.h > y - 10 && b.y < y + 10, `${x},${y} over the picture`).toBe(false);
        }
      }
    }
  });
});
