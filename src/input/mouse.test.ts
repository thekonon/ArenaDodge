import { describe, expect, it } from 'vitest';
import { createMouse } from './mouse';

function pointer(type: string, button: number, pointerType = 'mouse'): Event {
  const e = new Event(type, { cancelable: true });
  Object.defineProperties(e, {
    button: { value: button },
    pointerType: { value: pointerType },
    clientX: { value: 10 },
    clientY: { value: 10 },
  });
  return e;
}

function setup() {
  const page = new EventTarget();
  const canvas = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 640 }) as DOMRect,
    style: { cursor: '' },
  });
  return { page, canvas, mouse: createMouse(canvas as never, page as never) };
}

describe('mouse', () => {
  it('a right-click is one rotate press, and not the primary button', () => {
    const { canvas, mouse } = setup();
    canvas.dispatchEvent(pointer('pointerdown', 2));
    expect(mouse.isDown()).toBe(false);
    expect(mouse.takeRightClick()).toBe(true);
    expect(mouse.takeRightClick()).toBe(false);
  });

  it('a left press holds the primary button and is no right-click', () => {
    const { canvas, mouse } = setup();
    canvas.dispatchEvent(pointer('pointerdown', 0));
    expect(mouse.isDown()).toBe(true);
    expect(mouse.takeRightClick()).toBe(false);
    expect(mouse.aim()).toEqual({ x: 10, y: 10 });
  });

  it('a finger is never a right-click', () => {
    const { canvas, mouse } = setup();
    canvas.dispatchEvent(pointer('pointerdown', 2, 'touch'));
    expect(mouse.takeRightClick()).toBe(false);
  });

  it('there is no browser menu over the game', () => {
    const { canvas } = setup();
    const e = new Event('contextmenu', { cancelable: true });
    canvas.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });
});
