import type { InputState } from '../game/types';

type Direction = 'up' | 'down' | 'left' | 'right';

/** Physical key codes, so WASD stays in place on non-QWERTY layouts. */
const DIRECTION_KEYS: Record<string, Direction> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};
const ACTION_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);
const NO_SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export interface Keyboard {
  /** Current held keys, plus `action` if Space/Enter was pressed since the last call. Aim comes from the mouse. */
  consume(): Omit<InputState, 'aim'>;
  dispose(): void;
}

export function createKeyboard(target: Window): Keyboard {
  const held = new Set<string>();
  let actionPressed = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (NO_SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (ACTION_KEYS.has(e.code) && !e.repeat) actionPressed = true;
    held.add(e.code);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    held.delete(e.code);
  };
  const onBlur = () => {
    held.clear();
  };

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);

  const isHeld = (dir: Direction) => {
    for (const code of held) if (DIRECTION_KEYS[code] === dir) return true;
    return false;
  };

  return {
    consume() {
      const state: Omit<InputState, 'aim'> = {
        up: isHeld('up'),
        down: isHeld('down'),
        left: isHeld('left'),
        right: isHeld('right'),
        action: actionPressed,
        fire: held.has('Space'),
      };
      actionPressed = false;
      return state;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}
