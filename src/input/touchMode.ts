/**
 * Whether the game is in touch mode: on from the start when the main pointer is a finger, on after a
 * touch, off after a key press or a real mouse movement (a few pixels, so a stray nudge doesn't count).
 */
export type TouchModeEvent = { kind: 'touch' } | { kind: 'key' } | { kind: 'mouseMove'; distance: number };

/** Mouse movement smaller than this (CSS pixels, in one event) doesn't leave touch mode. */
export const MOUSE_MOVE_THRESHOLD = 4;

export function touchModeAfter(current: boolean, event: TouchModeEvent): boolean {
  switch (event.kind) {
    case 'touch':
      return true;
    case 'key':
      return false;
    case 'mouseMove':
      return event.distance >= MOUSE_MOVE_THRESHOLD ? false : current;
  }
}

export interface TouchMode {
  readonly on: boolean;
  /** Called whenever the mode changes. */
  onChange(listener: (on: boolean) => void): void;
}

/** Tracks touch mode from the window's events, starting from the device's main pointer. */
export function createTouchMode(target: Window): TouchMode {
  let on = target.matchMedia?.('(pointer: coarse)').matches ?? false;
  const listeners: ((on: boolean) => void)[] = [];
  const apply = (event: TouchModeEvent) => {
    const next = touchModeAfter(on, event);
    if (next === on) return;
    on = next;
    for (const l of listeners) l(on);
  };
  target.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') apply({ kind: 'touch' });
  });
  target.addEventListener('keydown', () => apply({ kind: 'key' }));
  target.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') apply({ kind: 'mouseMove', distance: Math.hypot(e.movementX ?? 0, e.movementY ?? 0) });
  });
  return {
    get on() {
      return on;
    },
    onChange(listener) {
      listeners.push(listener);
      listener(on);
    },
  };
}
