import { afterEach, describe, expect, it } from 'vitest';
import { createMouse } from './mouse';
import { createTouch, stickReach, stickVector, TouchTracker } from './touch';

const viewport = { width: 844, height: 390 };
const R = stickReach(viewport.height); // 390 / 7 ≈ 55.7

describe('stickVector', () => {
  const base = { x: 100, y: 100 };
  it('full push at or beyond the reach', () => {
    expect(stickVector(base, { x: 100 + R, y: 100 }, R)).toEqual({ x: 1, y: 0 });
    const far = stickVector(base, { x: 100, y: 100 - 3 * R }, R);
    expect(far.x).toBeCloseTo(0, 9);
    expect(far.y).toBeCloseTo(-1, 9);
  });
  it('half push gives half strength', () => {
    expect(stickVector(base, { x: 100 + R / 2, y: 100 }, R).x).toBeCloseTo(0.5, 9);
  });
  it('nothing inside the dead zone', () => {
    expect(stickVector(base, { x: 100 + 0.09 * R, y: 100 }, R)).toEqual({ x: 0, y: 0 });
    expect(stickVector(base, base, R)).toEqual({ x: 0, y: 0 });
  });
  it('reach is a seventh of the height, at least 40 pixels', () => {
    expect(stickReach(700)).toBe(100);
    expect(stickReach(200)).toBe(40);
  });
});

describe('TouchTracker', () => {
  const tracker = () => new TouchTracker(() => viewport);

  it('works both sticks at once', () => {
    const t = tracker();
    t.down(1, 100, 300, 0);
    t.down(2, 700, 300, 0);
    t.move(1, 100 + R, 300);
    t.move(2, 700, 300 - R);
    const c = t.controls();
    expect(c.move).toEqual({ x: 1, y: 0 });
    expect(c.aimDir!.y).toBeCloseTo(-1, 9);
    expect(c.fire).toBe(true);
    const sticks = t.sticks();
    expect(sticks.move?.base).toEqual({ x: 100, y: 300 });
    expect(sticks.aim?.knob).toEqual({ x: 700, y: 300 - R });
  });

  it('ignores an extra finger on a half whose stick is taken', () => {
    const t = tracker();
    t.down(1, 100, 300, 0);
    t.move(1, 100 + R, 300);
    t.down(3, 200, 100, 0);
    t.move(3, 200, 100 + R);
    expect(t.controls().move).toEqual({ x: 1, y: 0 });
  });

  it('a resting thumb neither moves nor fires', () => {
    const t = tracker();
    t.down(1, 100, 300, 0);
    t.down(2, 700, 300, 0);
    t.move(2, 703, 300);
    const c = t.controls();
    expect(c.move).toBeNull();
    expect(c.fire).toBe(false);
    expect(c.aimDir).toBeNull();
  });

  it('releasing the aim stick stops firing and keeps the aim', () => {
    const t = tracker();
    t.down(2, 700, 300, 0);
    t.move(2, 700 - R, 300);
    expect(t.controls().fire).toBe(true);
    t.up(2, 700 - R, 300, 500);
    const c = t.controls();
    expect(c.fire).toBe(false);
    expect(c.aimDir).toEqual({ x: -1, y: 0 });
    t.resetAim();
    expect(t.controls().aimDir).toBeNull();
  });

  it('tells a tap from a drag or a long press', () => {
    const t = tracker();
    t.down(1, 400, 200, 0);
    t.up(1, 404, 203, 120);
    t.down(2, 400, 200, 1000);
    t.move(2, 460, 200);
    t.up(2, 460, 200, 1100);
    t.down(3, 400, 200, 2000);
    t.up(3, 400, 200, 2600);
    expect(t.takeTaps()).toEqual([{ x: 404, y: 203 }]);
    expect(t.takeTaps()).toEqual([]);
  });

  it('reports the first finger for popup dragging', () => {
    const t = tracker();
    expect(t.firstPointer()).toBeNull();
    t.down(5, 300, 300, 0);
    t.move(5, 320, 310);
    expect(t.firstPointer()).toEqual({ x: 320, y: 310 });
  });
});

describe('touches on buttons', () => {
  it('give no tap and no stick, so a button tap is never also a game tap', () => {
    const win = Object.assign(new EventTarget(), { innerWidth: 844, innerHeight: 390 });
    const taps: unknown[] = [];
    const touch = createTouch(win as unknown as Window, () => {}, (at) => taps.push(at));
    const pointer = (type: string, onButton: boolean) => {
      const e = Object.assign(new Event(type), { pointerType: 'touch', pointerId: 1, clientX: 700, clientY: 40 });
      if (onButton) Object.defineProperty(e, 'target', { value: { tagName: 'BUTTON' } });
      return e;
    };
    win.dispatchEvent(pointer('pointerdown', true));
    expect(touch.tracker.sticks()).toEqual({ move: null, aim: null });
    win.dispatchEvent(pointer('pointerup', true));
    expect(taps).toEqual([]);
    // The same tap off the button counts.
    win.dispatchEvent(pointer('pointerdown', false));
    win.dispatchEvent(pointer('pointerup', false));
    expect(taps).toHaveLength(1);
    touch.dispose();
  });
});

describe('mouse ignores fingers', () => {
  const saved = globalThis.window;
  afterEach(() => {
    globalThis.window = saved;
  });

  it('a touch pointer neither aims nor presses', () => {
    const win = new EventTarget();
    globalThis.window = win as unknown as Window & typeof globalThis;
    const canvas = Object.assign(new EventTarget(), {
      style: {} as CSSStyleDeclaration,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 640 }),
    });
    const mouse = createMouse(canvas as unknown as HTMLCanvasElement);
    const pointer = (type: string, pointerType: string) =>
      Object.assign(new Event(type), { pointerType, clientX: 100, clientY: 100, button: 0 });
    win.dispatchEvent(pointer('pointermove', 'touch'));
    canvas.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(mouse.aim()).toBeNull();
    expect(mouse.isDown()).toBe(false);
    win.dispatchEvent(pointer('pointermove', 'mouse'));
    canvas.dispatchEvent(pointer('pointerdown', 'mouse'));
    expect(mouse.aim()).toEqual({ x: 100, y: 100 });
    expect(mouse.isDown()).toBe(true);
    mouse.dispose();
  });
});
