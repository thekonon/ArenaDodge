/**
 * Where things are on the shop screen, in arena units. The drawing (ui.ts) and tapping
 * (`shopTapAction`) both use these numbers, so a tap always lands on what is drawn there.
 */
import { BUILT_WALL_HP, BUILT_WALL_LENGTH, BUILT_WALL_MAX, BUILT_WALL_THICKNESS, LAYOUT_CENTER, TURRET_HP, TURRET_MAX_HELD } from '../game/constants';
import { standingWalls, wallCost } from '../game/builtWalls';
import { heldTurrets, inShopScreen, outPlayers, reviveCost, turretCost } from '../game/shop';
import type { GameState, InputState, Vec } from '../game/types';
import { viewer } from './players';

/**
 * Centre line of each shop row, for keys 1 to 8: the upgrades 1–6 (a wider gap after Cannons, row 5,
 * for its layout hint), then the placeable items 7 and 8 under their own label.
 */
export const ROW_Y = [256, 288, 320, 352, 384, 426, 482, 514] as const;
/** The group labels over the upgrade rows and over the placeable rows; a tap there does nothing. */
export const UPGRADES_LABEL_Y = 234;
export const PLACEABLE_LABEL_Y = 458;
/** The upgrade rows span this width, from the key label to the price. */
export const ROW_LEFT = 100;
export const ROW_RIGHT = 860;
const ROW_HALF_HEIGHT = 16;
/** "C: cannon layout", under the Cannons row. */
export const CANNON_HINT_Y = 404;
const CANNON_HINT_BOX = { x: 160, y: CANNON_HINT_Y - 10, w: 180, h: 20 };
/** The start or ready prompt, and under it the reset hint (solo) or the ready names (group). */
export const PROMPT_Y = 552;
export const RESET_Y = 582;
/** A group's pause shop has one more group under row 8: its label, and row 9 (Revive). */
export const TEAM_LABEL_Y = 538;
export const REVIVE_ROW_Y = 562;

/** Whether the Team group is shown: only in a group's paused run. */
export const hasTeamRow = (state: Pick<GameState, 'mode' | 'paused'>): boolean => state.mode === 'group' && state.paused;

/**
 * Where the prompt and the line under it (reset hint or names) are. The Team group pushes them down
 * into the space of the map line, which a paused run doesn't show.
 */
export function promptLines(state: Pick<GameState, 'mode' | 'paused'>): { promptY: number; namesY: number } {
  return hasTeamRow(state) ? { promptY: 600, namesY: 626 } : { promptY: PROMPT_Y, namesY: RESET_Y };
}
const promptBox = (y: number) => ({ x: 200, y: y - 20, w: 560, h: 36 });
const RESET_BOX = { x: 320, y: RESET_Y - 14, w: 320, h: 28 };
/** The map line under the prompt (shop after a run only): the current map, and how to change it. */
export const MAP_LINE_Y = 612;
/** Centre of the map text: alone in solo; in a group it shares the line with the teleport setting. */
export const mapLineX = (state: Pick<GameState, 'mode'>): number => (state.mode === 'group' ? 330 : 480);
export const TELEPORT_X = 710;
const lineBox = (cx: number, w: number) => ({ x: cx - w / 2, y: MAP_LINE_Y - 14, w, h: 28 });
/** The "Choose map" popup: its panel and its five cards in a row, in `MAP_ORDER`. */
export const MAP_POPUP_PANEL = { x: 50, y: 150, w: 860, h: 330 } as const;
const CARD_W = 150;
const CARD_GAP = 17;
export const MAP_CARD_BOXES = [0, 1, 2, 3, 4].map((i) => ({
  x: MAP_POPUP_PANEL.x + (MAP_POPUP_PANEL.w - 5 * CARD_W - 4 * CARD_GAP) / 2 + i * (CARD_W + CARD_GAP),
  y: 220,
  w: CARD_W,
  h: 190,
}));
/** The cannon layout popup's panel. */
export const POPUP_PANEL = { x: LAYOUT_CENTER.x - 250, y: LAYOUT_CENTER.y - 250, w: 500, h: 540 } as const;

/** A consumable's shop row as drawn: what you have, what it is, and its price or why there is none. */
export interface ConsumableRow {
  key: string;
  name: string;
  have: string;
  effect: string;
  /** "300 coins", or the label shown instead of a price. */
  price: string;
  /** A price to compare with the wallet, or null when the label is shown. */
  cost: number | null;
}

/** Rows 7 (Turret) and 8 (Wall) of the shop, the placeable items, for the player in slot `you`. */
export function consumableRows(state: GameState, you: number | undefined): ConsumableRow[] {
  const me = viewer(state, you);
  const turretPrice = me ? turretCost(state, me) : null;
  const wallPrice = me ? wallCost(state, me) : 'pauseOnly';
  return [
    {
      key: '7',
      name: 'Turret',
      have: `held ${me ? heldTurrets(state, me) : 0}/${TURRET_MAX_HELD}`,
      effect: `${TURRET_HP} HP  ·  1 shot/s`,
      price: turretPrice === null ? 'MAX' : `${turretPrice} coins`,
      cost: turretPrice,
    },
    {
      key: '8',
      name: 'Wall',
      have: `placed ${me ? standingWalls(state, me) : 0}/${BUILT_WALL_MAX}`,
      effect: `${BUILT_WALL_LENGTH} × ${BUILT_WALL_THICKNESS}  ·  ${BUILT_WALL_HP} HP`,
      price: wallPrice === 'pauseOnly' ? 'pause only' : wallPrice === 'max' ? `${BUILT_WALL_MAX}/${BUILT_WALL_MAX} placed` : `${wallPrice} coins`,
      cost: typeof wallPrice === 'number' ? wallPrice : null,
    },
  ];
}

/** Row 9 (Revive) of a group's pause shop: whom it would bring back, or that nobody is out. */
export function reviveRow(state: GameState): ConsumableRow {
  const out = outPlayers(state);
  const cost = reviveCost(state);
  return {
    key: '9',
    name: out[0] ? `Revive ${out[0].name}` : 'Revive',
    have: `${out.length} out`,
    effect: 'back with 1 life',
    price: cost === null ? 'nobody is out' : `${cost} coins`,
    cost,
  };
}

const inBox = (p: Vec, b: { x: number; y: number; w: number; h: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

const BUY_KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'buy6', 'buy7', 'buy8'] as const;

/**
 * The key a tap (or click) at `point` stands for in the shop seen by player `you`, as input flags:
 * a row buys it, the cannon hint opens the popup, a tap outside the open popup closes it, the prompt
 * starts or toggles ready, the reset hint resets (solo), the map line opens the map popup, where
 * a card chooses that map, and the teleport setting beside it (group) switches. Empty when the tap hits nothing.
 */
export function shopTapAction(state: GameState, you: number | undefined, point: Vec): Partial<InputState> {
  // Anywhere on an adventure's complete or lost screen plays it again.
  if (state.phase === 'complete' || state.phase === 'lost') return { action: true };
  if (!inShopScreen(state)) return {};
  const me = viewer(state, you);
  // Placing a wall covers the shop: a tap there is the finger placing it (see main.ts), not a row.
  if (me?.placing === 'wall') return {};
  if (me?.mapMenuOpen) {
    const card = MAP_CARD_BOXES.findIndex((b) => inBox(point, b));
    if (card >= 0) return { [BUY_KEYS[card]!]: true };
    return inBox(point, MAP_POPUP_PANEL) ? {} : { close: true };
  }
  if (me?.layoutOpen) return inBox(point, POPUP_PANEL) ? {} : { close: true };
  if (!state.paused && inBox(point, lineBox(mapLineX(state), 440))) return { mapMenu: true };
  if (!state.paused && state.mode === 'group' && inBox(point, lineBox(TELEPORT_X, 280))) return { teleport: true };
  if (state.progress.cannons.length > 0 && inBox(point, CANNON_HINT_BOX)) return { layout: true };
  if (point.x >= ROW_LEFT && point.x <= ROW_RIGHT) {
    const row = ROW_Y.findIndex((y) => Math.abs(point.y - y) <= ROW_HALF_HEIGHT);
    if (row >= 0) return { [BUY_KEYS[row]!]: true };
    if (hasTeamRow(state) && Math.abs(point.y - REVIVE_ROW_Y) <= ROW_HALF_HEIGHT) return { buy9: true };
  }
  if (inBox(point, promptBox(promptLines(state).promptY))) return { action: true };
  // No reset hint in a group or in the pause shop, so nothing to tap there.
  if (state.mode === 'solo' && !state.paused && inBox(point, RESET_BOX)) return { reset: true };
  return {};
}
