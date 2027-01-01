import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { createInitialState, startRun } from '../game/state';
import { step } from '../game/step';
import { groupState, input, progressOf } from '../game/testUtils';
import {
  CANNON_HINT_Y,
  consumableRows,
  MAP_CARD_BOXES,
  MAP_LINE_Y,
  mapLineX,
  TELEPORT_X,
  MAP_POPUP_PANEL,
  POPUP_PANEL,
  PROMPT_Y,
  RESET_Y,
  ROW_Y,
  UPGRADES_LABEL_Y,
  PLACEABLE_LABEL_Y,
  shopTapAction,
} from './shopLayout';

function soloShop(coins = 1000, cannons: number[] = []) {
  const s = createInitialState(1, progressOf({ coins, cannons }));
  s.phase = 'shop';
  s.shopTicks = SHOP_INPUT_GUARD_TICKS;
  return s;
}

describe('shop taps', () => {
  it('each row buys its upgrade', () => {
    const s = soloShop();
    expect(ROW_Y.map((y) => shopTapAction(s, undefined, { x: 300, y }))).toEqual([
      { buy1: true },
      { buy2: true },
      { buy3: true },
      { buy4: true },
      { buy5: true },
      { buy6: true },
      { buy7: true },
      { buy8: true },
    ]);
    // The price at the right end of the row counts too.
    expect(shopTapAction(s, undefined, { x: 840, y: ROW_Y[0] })).toEqual({ buy1: true });
  });

  it('a tap on a group label buys nothing', () => {
    const s = soloShop(10_000, [180]);
    for (const y of [UPGRADES_LABEL_Y, PLACEABLE_LABEL_Y]) for (const x of [120, 480, 840]) expect(shopTapAction(s, undefined, { x, y })).toEqual({});
  });

  it('a tap on a row works like its key', () => {
    const s = soloShop(150);
    step(s, input(shopTapAction(s, undefined, { x: 300, y: ROW_Y[1] })));
    expect(s.progress.speedLevel).toBe(1);
  });

  it('the cannon hint opens the layout, only when cannons are owned', () => {
    expect(shopTapAction(soloShop(0, [180]), undefined, { x: 200, y: CANNON_HINT_Y })).toEqual({ layout: true });
    expect(shopTapAction(soloShop(0, []), undefined, { x: 200, y: CANNON_HINT_Y })).toEqual({});
  });

  it('outside the open popup closes it; inside does nothing', () => {
    const s = soloShop(0, [180]);
    s.players[0]!.layoutOpen = true;
    expect(shopTapAction(s, undefined, { x: 50, y: 320 })).toEqual({ close: true });
    expect(shopTapAction(s, undefined, { x: POPUP_PANEL.x + 10, y: POPUP_PANEL.y + 10 })).toEqual({});
  });

  it('the prompt starts the next run in solo and toggles ready in a group', () => {
    const s = soloShop();
    expect(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })).toEqual({ action: true });
    const g = groupState(['Ana', 'Ben']);
    g.shopTicks = SHOP_INPUT_GUARD_TICKS;
    const tap = shopTapAction(g, 2, { x: 480, y: PROMPT_Y });
    expect(tap).toEqual({ action: true });
    step(g, [input(), input(tap)]);
    expect(g.players[1]!.ready).toBe(true);
  });

  it('a start tap during the guard keeps the shop open', () => {
    const s = soloShop();
    s.shopTicks = 12;
    step(s, input(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })));
    expect(s.phase).toBe('shop');
  });

  it('the reset hint works like R in solo and is nothing in a group', () => {
    const s = soloShop(900);
    const tap = shopTapAction(s, undefined, { x: 480, y: RESET_Y });
    expect(tap).toEqual({ reset: true });
    step(s, input(tap));
    expect(s.progress.coins).toBe(900);
    step(s, input(tap));
    expect(s.progress.coins).toBe(0);
    expect(shopTapAction(groupState(['Ana']), 1, { x: 480, y: RESET_Y })).toEqual({});
  });

  it('row 8, the prompt, the reset hint and the map line never share a tap', () => {
    const s = soloShop();
    const at = (y: number) => shopTapAction(s, undefined, { x: 480, y });
    // Neighbouring rows share their edge pixel and the upper row wins it.
    for (let y = ROW_Y[7] - 15; y <= ROW_Y[7] + 16; y++) expect(at(y)).toEqual({ buy8: true });
    expect(at(PROMPT_Y)).toEqual({ action: true });
    expect(at(RESET_Y)).toEqual({ reset: true });
    expect(at(MAP_LINE_Y)).toEqual({ mapMenu: true });
    expect(ROW_Y[7] + 16).toBeLessThan(PROMPT_Y - 20);
  });

  it('in a group the map line holds the map and the teleport setting, each with its own tap', () => {
    const g = groupState(['Ana', 'Ben']);
    g.shopTicks = SHOP_INPUT_GUARD_TICKS;
    const at = (x: number) => shopTapAction(g, 2, { x, y: MAP_LINE_Y });
    expect(at(mapLineX(g))).toEqual({ mapMenu: true });
    expect(at(TELEPORT_X)).toEqual({ teleport: true });
    // Across the whole line every tap means one thing at most, with a gap between the two.
    const kinds = Array.from({ length: 960 }, (_, x) => Object.keys(at(x)).join('+'));
    expect(kinds.filter((k, i) => k !== kinds[i - 1])).toEqual(['', 'mapMenu', '', 'teleport', '']);
    step(g, [input(), input(at(TELEPORT_X))]);
    expect(g.teleportMode).toBe(true);
    g.phase = 'playing';
    g.paused = true;
    // The pause shop's ready prompt reaches down here instead.
    expect(at(TELEPORT_X)).toEqual({ action: true });
    expect(shopTapAction(soloShop(), undefined, { x: 800, y: MAP_LINE_Y })).toEqual({});
  });

  it('a tap on Cannon Speed buys it only once a cannon is owned', () => {
    const s = soloShop();
    s.progress = progressOf({ coins: 900 });
    const tap = () => step(s, input(shopTapAction(s, undefined, { x: 500, y: ROW_Y[5] })));
    tap();
    expect([s.progress.coins, s.progress.cannonSpeedLevel]).toEqual([900, 0]);
    s.progress.cannons = [180];
    tap();
    expect([s.progress.coins, s.progress.cannonSpeedLevel]).toEqual([500, 1]);
  });

  it('the map line opens the map popup, except in the pause shop', () => {
    expect(shopTapAction(soloShop(), undefined, { x: 480, y: MAP_LINE_Y })).toEqual({ mapMenu: true });
    const paused = createInitialState(1);
    startRun(paused);
    paused.paused = true;
    for (let y = 0; y < 640; y++) expect(shopTapAction(paused, undefined, { x: 480, y })).not.toHaveProperty('mapMenu');
  });

  it('in the map popup a card chooses its map, the panel does nothing and outside closes it', () => {
    const s = soloShop();
    s.players[0]!.mapMenuOpen = true;
    const centre = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    expect(MAP_CARD_BOXES.map((b) => shopTapAction(s, undefined, centre(b)))).toEqual([
      { buy1: true },
      { buy2: true },
      { buy3: true },
      { buy4: true },
      { buy5: true },
    ]);
    expect(shopTapAction(s, undefined, { x: MAP_POPUP_PANEL.x + 10, y: MAP_POPUP_PANEL.y + 10 })).toEqual({});
    expect(shopTapAction(s, undefined, { x: 480, y: 600 })).toEqual({ close: true });
    // A card tap chooses the map and buys nothing.
    step(s, input(shopTapAction(s, undefined, centre(MAP_CARD_BOXES[4]!))));
    expect(s.mapId).toBe('fortress');
    expect(s.progress.cannonSpeedLevel).toBe(0);
    expect(s.progress.cannons).toEqual([]);
  });

  it('the map cards fit side by side inside the panel', () => {
    for (const [i, b] of MAP_CARD_BOXES.entries()) {
      expect(b.x).toBeGreaterThan(MAP_POPUP_PANEL.x);
      expect(b.x + b.w).toBeLessThan(MAP_POPUP_PANEL.x + MAP_POPUP_PANEL.w);
      if (i > 0) expect(b.x).toBeGreaterThan(MAP_CARD_BOXES[i - 1]!.x + MAP_CARD_BOXES[i - 1]!.w);
    }
  });

  it('empty space and other screens do nothing', () => {
    expect(shopTapAction(soloShop(), undefined, { x: 30, y: 30 })).toEqual({});
    expect(shopTapAction(createInitialState(1), undefined, { x: 300, y: ROW_Y[0] })).toEqual({});
  });
});

describe('consumable rows', () => {
  it('in the shop after a run: turrets for sale, walls only when paused', () => {
    const s = soloShop(1000);
    s.progress.turrets = 1;
    const [turret, wall] = consumableRows(s, undefined);
    expect(turret).toEqual({ key: '7', name: 'Turret', have: 'held 1/2', effect: '20 HP  ·  1 shot/s', price: '300 coins', cost: 300 });
    expect(wall).toMatchObject({ key: '8', name: 'Wall', have: 'placed 0/2', price: 'pause only', cost: null });
  });

  it('MAX with 2 turrets held, and "2/2 placed" with 2 walls standing in the pause shop', () => {
    const s = createInitialState(1, progressOf({ coins: 1000, turrets: 2 }), 'solo', 'classic');
    startRun(s);
    s.paused = true;
    expect(consumableRows(s, undefined)[0]).toMatchObject({ price: 'MAX', cost: null });
    expect(consumableRows(s, undefined)[1]).toMatchObject({ price: '200 coins', cost: 200 });
    s.builtWalls = [
      { x: 100, y: 100, w: 160, h: 20, hp: 10, owner: 1 },
      { x: 100, y: 400, w: 160, h: 20, hp: 10, owner: 1 },
    ];
    expect(consumableRows(s, undefined)[1]).toMatchObject({ have: 'placed 2/2', price: '2/2 placed', cost: null });
  });

  it('in a group, each member sees their own turrets', () => {
    const g = groupState(['Ana', 'Ben']);
    g.players[1]!.turrets = 2;
    expect(consumableRows(g, 1)[0]!.have).toBe('held 0/2');
    expect(consumableRows(g, 2)[0]!.have).toBe('held 2/2');
  });

  it('while placing a wall, taps on the shop do nothing', () => {
    const s = createInitialState(1, progressOf({ coins: 1000 }), 'solo', 'classic');
    startRun(s);
    s.paused = true;
    s.players[0]!.placing = 'wall';
    expect(shopTapAction(s, undefined, { x: 300, y: ROW_Y[0] })).toEqual({});
    expect(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })).toEqual({});
  });
});
