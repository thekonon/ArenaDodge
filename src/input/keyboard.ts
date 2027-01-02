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
const BUY5_KEYS = new Set(['Digit5', 'Numpad5']);
const BUY6_KEYS = new Set(['Digit6', 'Numpad6']);
const BUY7_KEYS = new Set(['Digit7', 'Numpad7']);
const BUY8_KEYS = new Set(['Digit8', 'Numpad8']);
const BUY9_KEYS = new Set(['Digit9', 'Numpad9']);
const BUY0_KEYS = new Set(['Digit0', 'Numpad0']);
const LAYOUT_KEYS = new Set(['KeyC']);
const CLOSE_KEYS = new Set(['Escape']);
const MAP_MENU_KEYS = new Set(['KeyM']);
const TELEPORT_KEYS = new Set(['KeyT']);
const RESET_KEYS = new Set(['KeyR']);
const PAUSE_KEYS = new Set(['KeyP']);
const INVENTORY_KEYS = new Set(['KeyB']);
const SHOP_KEYS = new Set(['KeyE']);
const MUTE_KEYS = new Set(['KeyN']);
const DASH_KEYS = new Set(['KeyQ']);
const SKILL_KEYS = new Set(['KeyF']);
/** An adventure's keys for gear (see `src/adventure/gear.ts`): all upgrades into the weapon, and the next weapon. */
const GEAR_KEYS: Readonly<Record<string, string>> = { KeyU: 'fit', KeyX: 'next' };
const NO_SCROLL_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Whether a key event comes from a lobby text field or button (or other form control), where the keys
 * belong to that control: typing a name with spaces must not start or play the game.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as { tagName?: unknown; isContentEditable?: unknown } | null;
  if (!el || typeof el.tagName !== 'string') return false;
  return ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(el.tagName.toUpperCase()) || el.isContentEditable === true;
}

export interface Keyboard {
  /**
   * Current held keys, plus one-tick presses since the last call. Aim, the mouse buttons (and so
   * `place`) come from the mouse; `turretTap` from the touch button.
   */
  consume(): KeyboardInput;
  /** Whether B was pressed since the last call. The inventory is this browser's own, so it is no part of the input. */
  takeInventory(): boolean;
  /** The same for E, an adventure's shop. */
  takeShop(): boolean;
  /** The same for R, an adventure's newest letter. */
  takeRead(): boolean;
  /** The same for N, which mutes and unmutes. */
  takeMute(): boolean;
  dispose(): void;
}

export type KeyboardInput = Omit<InputState, 'aim' | 'pointerDown' | 'autoFire' | 'place' | 'turretTap'>;

export function createKeyboard(target: Pick<Window, 'addEventListener' | 'removeEventListener'>): Keyboard {
  const held = new Set<string>();
  let actionPressed = false;
  let buy1Pressed = false;
  let grenadePressed = false;
  let laserPressed = false;
  let buy2Pressed = false;
  let buy3Pressed = false;
  let buy4Pressed = false;
  let buy5Pressed = false;
  let buy6Pressed = false;
  let buy7Pressed = false;
  let buy8Pressed = false;
  let buy9Pressed = false;
  let buy0Pressed = false;
  let turretPressed = false;
  let rotatePressed = false;
  let layoutPressed = false;
  let mapMenuPressed = false;
  let teleportPressed = false;
  let closePressed = false;
  let resetPressed = false;
  let pausePressed = false;
  let dashPressed = false;
  let skillPressed = false;
  let inventoryPressed = false;
  let shopPressed = false;
  let readPressed = false;
  let mutePressed = false;
  let gear: string[] = [];

  const onKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return;
    if (NO_SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (ACTION_KEYS.has(e.code)) actionPressed = true;
      const use = GEAR_KEYS[e.code];
      if (use) gear.push(use);
      // Key 1 buys Extra Life in the shop and throws a grenade during a run.
      if (BUY1_KEYS.has(e.code)) buy1Pressed = grenadePressed = true;
      // Key 2 likewise buys in the shop and fires the laser during a run.
      if (BUY2_KEYS.has(e.code)) buy2Pressed = laserPressed = true;
      // Key 3 buys Attack Speed in the shop and starts (or stops) placing a turret during a run.
      if (BUY3_KEYS.has(e.code)) buy3Pressed = turretPressed = true;
      if (BUY4_KEYS.has(e.code)) buy4Pressed = true;
      if (BUY5_KEYS.has(e.code)) buy5Pressed = true;
      if (BUY6_KEYS.has(e.code)) buy6Pressed = true;
      if (BUY7_KEYS.has(e.code)) buy7Pressed = true;
      if (BUY8_KEYS.has(e.code)) buy8Pressed = true;
      if (BUY9_KEYS.has(e.code)) buy9Pressed = true;
      if (BUY0_KEYS.has(e.code)) buy0Pressed = true;
      if (LAYOUT_KEYS.has(e.code)) layoutPressed = true;
      if (MAP_MENU_KEYS.has(e.code)) mapMenuPressed = true;
      if (TELEPORT_KEYS.has(e.code)) teleportPressed = true;
      if (CLOSE_KEYS.has(e.code)) closePressed = true;
      // R resets progress in the shop, turns a wall being placed, and opens a letter in an adventure.
      if (RESET_KEYS.has(e.code)) resetPressed = rotatePressed = readPressed = true;
      if (PAUSE_KEYS.has(e.code)) pausePressed = true;
      if (DASH_KEYS.has(e.code)) dashPressed = true;
      if (SKILL_KEYS.has(e.code)) skillPressed = true;
      if (INVENTORY_KEYS.has(e.code)) inventoryPressed = true;
      if (SHOP_KEYS.has(e.code)) shopPressed = true;
      if (MUTE_KEYS.has(e.code)) mutePressed = true;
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
      const state: KeyboardInput = {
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
        buy5: buy5Pressed,
        buy6: buy6Pressed,
        buy7: buy7Pressed,
        buy8: buy8Pressed,
        buy9: buy9Pressed,
        buy0: buy0Pressed,
        turret: turretPressed,
        rotate: rotatePressed,
        layout: layoutPressed,
        mapMenu: mapMenuPressed,
        teleport: teleportPressed,
        close: closePressed,
        reset: resetPressed,
        grenade: grenadePressed,
        laser: laserPressed,
        pause: pausePressed,
        dash: dashPressed,
        skill: skillPressed,
        ...(gear.length > 0 ? { gear } : {}),
      };
      gear = [];
      actionPressed = false;
      dashPressed = false;
      skillPressed = false;
      buy1Pressed = false;
      grenadePressed = false;
      laserPressed = false;
      buy2Pressed = false;
      buy3Pressed = false;
      buy4Pressed = false;
      buy5Pressed = false;
      buy6Pressed = false;
      buy7Pressed = false;
      buy8Pressed = false;
      buy9Pressed = false;
      buy0Pressed = false;
      turretPressed = false;
      rotatePressed = false;
      layoutPressed = false;
      mapMenuPressed = false;
      teleportPressed = false;
      closePressed = false;
      resetPressed = false;
      pausePressed = false;
      return state;
    },
    takeInventory() {
      const was = inventoryPressed;
      inventoryPressed = false;
      return was;
    },
    takeShop() {
      const was = shopPressed;
      shopPressed = false;
      return was;
    },
    takeMute() {
      const was = mutePressed;
      mutePressed = false;
      return was;
    },
    takeRead() {
      const was = readPressed;
      readPressed = false;
      return was;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    },
  };
}
