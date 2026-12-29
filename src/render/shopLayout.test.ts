import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { createInitialState } from '../game/state';
import { step } from '../game/step';
import { groupState, input, progressOf } from '../game/testUtils';
import { CANNON_HINT_Y, POPUP_PANEL, PROMPT_Y, RESET_Y, ROW_Y, shopTapAction } from './shopLayout';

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
    ]);
    // The price at the right end of the row counts too.
    expect(shopTapAction(s, undefined, { x: 840, y: ROW_Y[0] })).toEqual({ buy1: true });
  });

  it('a tap on a row works like its key', () => {
    const s = soloShop(150);
    step(s, input(shopTapAction(s, undefined, { x: 300, y: ROW_Y[0] })));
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

  it('empty space and other screens do nothing', () => {
    expect(shopTapAction(soloShop(), undefined, { x: 30, y: 30 })).toEqual({});
    expect(shopTapAction(createInitialState(1), undefined, { x: 300, y: ROW_Y[0] })).toEqual({});
  });
});
