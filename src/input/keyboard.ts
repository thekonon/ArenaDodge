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
const BUY1_KEYS = new Set(['Digit1', 'Numpad1']);
const BUY2_KEYS = new Set(['Digit2', 'Numpad2']);
const BUY3_KEYS = new Set(['Digit3', 'Numpad3']);
const BUY4_KEYS = new Set(['Digit4', 'Numpad4']);
const TURN_LEFT_KEYS = new Set(['KeyQ']);
const TURN_RIGHT_KEYS = new Set(['KeyE']);
const RESET_KEYS = new Set(['KeyR']);
const NO_SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export interface Keyboard {
  /** Current held keys, plus `action` if Space/Enter was pressed since the last call. Aim comes from the mouse. */
  consume(): Omit<InputState, 'aim'>;
  dispose(): void;
}

export function createKeyboard(target: Window): Keyboard {
  const held = new Set<string>();
  let actionPressed = false;
  let buy1Pressed = false;
  let buy2Pressed = false;
  let buy3Pressed = false;
  let buy4Pressed = false;
  let turnLeftPressed = false;
  let turnRightPressed = false;
  let resetPressed = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (NO_SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (ACTION_KEYS.has(e.code)) actionPressed = true;
      if (BUY1_KEYS.has(e.code)) buy1Pressed = true;
      if (BUY2_KEYS.has(e.code)) buy2Pressed = true;
      if (BUY3_KEYS.has(e.code)) buy3Pressed = true;
      if (BUY4_KEYS.has(e.code)) buy4Pressed = true;
      if (TURN_LEFT_KEYS.has(e.code)) turnLeftPressed = true;
      if (TURN_RIGHT_KEYS.has(e.code)) turnRightPressed = true;
      if (RESET_KEYS.has(e.code)) resetPressed = true;
    }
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
        buy1: buy1Pressed,
        buy2: buy2Pressed,
        buy3: buy3Pressed,
        buy4: buy4Pressed,
        turnLeft: turnLeftPressed,
        turnRight: turnRightPressed,
        reset: resetPressed,
      };
      actionPressed = false;
      buy1Pressed = false;
      buy2Pressed = false;
      buy3Pressed = false;
      buy4Pressed = false;
      turnLeftPressed = false;
      turnRightPressed = false;
      resetPressed = false;
      return state;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}
