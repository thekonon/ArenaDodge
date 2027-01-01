import { describe, expect, it } from 'vitest';
import { menuView, panelAfter, type PanelPresses } from './adventureMenu';

const playing = { game: 'adventure', phase: 'playing' } as const;
const complete = { game: 'adventure', phase: 'complete' } as const;
const lost = { game: 'adventure', phase: 'lost' } as const;
const survival = { game: 'survival', phase: 'playing' } as const;

describe('Adventure menu', () => {
  it('offers to continue or start over only on the lost screen, and only with a checkpoint', () => {
    expect([menuView(false, lost, true), menuView(false, lost, false), menuView(false, complete, true), menuView(false, playing, true)]).toEqual(['choice', 'complete', 'complete', null]);
  });

  const press = (which: Partial<PanelPresses> = {}): PanelPresses => ({ menu: false, close: false, inventory: false, map: false, shop: false, ...which });

  it('opens and closes with P or Esc while playing, and stays as it is without a press', () => {
    expect(panelAfter(null, press({ menu: true }), playing)).toBe('menu');
    expect(panelAfter(null, press({ close: true }), playing)).toBe('menu');
    expect(panelAfter('menu', press({ menu: true }), playing)).toBeNull();
    expect(panelAfter('menu', press({ close: true }), playing)).toBeNull();
    expect(panelAfter('menu', press(), playing)).toBe('menu');
    expect(panelAfter(null, press(), playing)).toBeNull();
  });

  it('opens the inventory with B, closes it with B or Esc, and P goes from it to the menu', () => {
    expect(panelAfter(null, press({ inventory: true }), playing)).toBe('inventory');
    expect(panelAfter('inventory', press({ inventory: true }), playing)).toBeNull();
    expect(panelAfter('inventory', press({ close: true }), playing)).toBeNull();
    expect(panelAfter('inventory', press({ menu: true }), playing)).toBe('menu');
    expect(panelAfter('menu', press({ inventory: true }), playing)).toBe('menu');
  });

  it('opens the map with M, closes it with M or Esc, and P goes from it to the menu', () => {
    expect(panelAfter(null, press({ map: true }), playing)).toBe('map');
    expect(panelAfter('map', press({ map: true }), playing)).toBeNull();
    expect(panelAfter('map', press({ close: true }), playing)).toBeNull();
    expect(panelAfter('map', press({ menu: true }), playing)).toBe('menu');
    expect(panelAfter('map', press(), playing)).toBe('map');
    // One window at a time.
    expect(panelAfter('map', press({ inventory: true, shop: true }), playing, true)).toBe('map');
    for (const open of ['menu', 'inventory', 'shop'] as const) expect(panelAfter(open, press({ map: true }), playing, true)).toBe(open);
    for (const state of [complete, lost, survival, null]) expect(panelAfter(null, press({ map: true }), state)).toBeNull();
  });

  it("opens a shop's window with E next to one only, closes it with E, Esc or when no shop is near, and P goes from it to the menu", () => {
    expect(panelAfter(null, press({ shop: true }), playing, true)).toBe('shop');
    expect(panelAfter(null, press({ shop: true }), playing, false)).toBeNull();
    expect(panelAfter('shop', press({ shop: true }), playing, true)).toBeNull();
    expect(panelAfter('shop', press({ close: true }), playing, true)).toBeNull();
    expect(panelAfter('shop', press({ menu: true }), playing, true)).toBe('menu');
    expect(panelAfter('shop', press({ inventory: true }), playing, true)).toBe('shop');
    expect(panelAfter('shop', press(), playing, true)).toBe('shop');
    // Dead, for example.
    expect(panelAfter('shop', press(), playing, false)).toBeNull();
    for (const open of ['menu', 'inventory'] as const) expect(panelAfter(open, press({ shop: true }), playing, true)).toBe(open);
    for (const state of [complete, lost, survival, null]) expect(panelAfter('shop', press({ shop: true }), state, true)).toBeNull();
  });

  it('closes when the adventure is complete, lost or left, and never opens in Survival', () => {
    for (const state of [complete, lost, survival, null]) {
      for (const which of ['menu', 'close', 'inventory'] as const) expect(panelAfter(null, press({ [which]: true }), state)).toBeNull();
      expect(panelAfter('inventory', press(), state)).toBeNull();
    }
  });

  it('shows the menu, Leave on the complete and lost screens, or nothing', () => {
    expect(menuView(true, playing)).toBe('menu');
    expect(menuView(false, playing)).toBeNull();
    expect(menuView(false, complete)).toBe('complete');
    expect(menuView(false, lost)).toBe('complete');
    expect(menuView(true, survival)).toBeNull();
    expect(menuView(false, null)).toBeNull();
  });
});
