import { describe, expect, it } from 'vitest';
import { menuView, panelAfter, type PanelPresses } from './adventureMenu';

const playing = { game: 'adventure', phase: 'playing' } as const;
const complete = { game: 'adventure', phase: 'complete' } as const;
const lost = { game: 'adventure', phase: 'lost' } as const;
const survival = { game: 'survival', phase: 'playing' } as const;

describe('Adventure menu', () => {
  const press = (which: Partial<PanelPresses> = {}): PanelPresses => ({ menu: false, close: false, inventory: false, ...which });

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
