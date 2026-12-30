/**
 * Where things are on the shop screen, in arena units. The drawing (ui.ts) and tapping
 * (`shopTapAction`) both use these numbers, so a tap always lands on what is drawn there.
 */
import { LAYOUT_CENTER } from '../game/constants';
import { inShopScreen } from '../game/shop';
import type { GameState, InputState, Vec } from '../game/types';
import { viewer } from './players';

/** Centre line of each upgrade row, for keys 1 to 5. */
export const ROW_Y = [256, 298, 340, 382, 432] as const;
/** The upgrade rows span this width, from the key label to the price. */
export const ROW_LEFT = 100;
export const ROW_RIGHT = 860;
const ROW_HALF_HEIGHT = 18;
/** "C: cannon layout", under the Cannons row. */
export const CANNON_HINT_Y = 405;
const CANNON_HINT_BOX = { x: 160, y: CANNON_HINT_Y - 10, w: 180, h: 20 };
/** The start or ready prompt, and under it the reset hint (solo) or the ready names (group). */
export const PROMPT_Y = 500;
export const RESET_Y = 540;
const PROMPT_BOX = { x: 200, y: PROMPT_Y - 22, w: 560, h: 44 };
const RESET_BOX = { x: 320, y: RESET_Y - 14, w: 320, h: 28 };
/** The cannon layout popup's panel. */
export const POPUP_PANEL = { x: LAYOUT_CENTER.x - 250, y: LAYOUT_CENTER.y - 250, w: 500, h: 540 } as const;

const inBox = (p: Vec, b: { x: number; y: number; w: number; h: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

const BUY_KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5'] as const;

/**
 * The key a tap (or click) at `point` stands for in the shop seen by player `you`, as input flags:
 * a row buys it, the cannon hint opens the popup, a tap outside the open popup closes it, the prompt
 * starts or toggles ready, and the reset hint resets (solo). Empty when the tap hits nothing.
 */
export function shopTapAction(state: GameState, you: number | undefined, point: Vec): Partial<InputState> {
  if (!inShopScreen(state)) return {};
  const me = viewer(state, you);
  if (me?.layoutOpen) return inBox(point, POPUP_PANEL) ? {} : { close: true };
  if (state.progress.cannons.length > 0 && inBox(point, CANNON_HINT_BOX)) return { layout: true };
  if (point.x >= ROW_LEFT && point.x <= ROW_RIGHT) {
    const row = ROW_Y.findIndex((y) => Math.abs(point.y - y) <= ROW_HALF_HEIGHT);
    if (row >= 0) return { [BUY_KEYS[row]!]: true };
  }
  if (inBox(point, PROMPT_BOX)) return { action: true };
  // No reset hint in a group or in the pause shop, so nothing to tap there.
  if (state.mode === 'solo' && !state.paused && inBox(point, RESET_BOX)) return { reset: true };
  return {};
}
