import { describe, expect, it } from 'vitest';
import { setMap } from './mapChoice';
import { MAPS } from './maps';
import { createInitialState, startRun } from './state';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { endRun } from './shop';
import { step } from './step';
import { groupState, input, member, playingState, progressOf } from './testUtils';
import type { GameState } from './types';

describe('setMap', () => {
  it('is refused during a run, and while paused', () => {
    const s = playingState(1, 'divide');
    expect(setMap(s, 'ruins')).toBe(false);
    s.paused = true;
    expect(setMap(s, 'ruins')).toBe(false);
    expect(s.mapId).toBe('divide');
  });

  it('does nothing for the same map', () => {
    const s = createInitialState(1, undefined, 'solo', 'divide');
    expect(setMap(s, 'divide')).toBe(false);
    expect(s.progressRevision).toBe(0);
  });

  it('on the start screen sets the walls and the start, and a run afterwards uses the new map', () => {
    const s = createInitialState(1, undefined, 'solo', 'divide');
    expect(setMap(s, 'fortress')).toBe(true);
    expect(s.walls).toEqual(MAPS.fortress.walls);
    expect(member(s, 0)).toMatchObject(MAPS.fortress.start);
    startRun(s);
    expect(s.mapId).toBe('fortress');
    expect(s.walls).toEqual(MAPS.fortress.walls);
    expect(member(s, 0)).toMatchObject(MAPS.fortress.start);
  });

  it('in a group shop clears placed things, ready marks and popups, and bumps the revision', () => {
    const s = groupState(['Ana', 'Bo'], 1, undefined, 'divide');
    s.turrets = [{ x: 100, y: 100, hp: 20, owner: 1, cooldownTicks: 0 } as never];
    s.builtWalls = [{ x: 100, y: 100, w: 160, h: 20, hp: 10, owner: 1 }];
    member(s, 0).ready = true;
    member(s, 1).layoutOpen = true;
    member(s, 1).mapMenuOpen = true;
    const rev = s.progressRevision;
    expect(setMap(s, 'canyon')).toBe(true);
    expect(s.turrets).toEqual([]);
    expect(s.builtWalls).toEqual([]);
    expect(s.players.map((m) => [m.ready, m.layoutOpen, m.mapMenuOpen])).toEqual([
      [false, false, false],
      [false, false, false],
    ]);
    expect(s.progressRevision).toBe(rev + 1);
    for (const m of s.players) expect(Math.hypot(m.x - MAPS.canyon.start.x, m.y - MAPS.canyon.start.y)).toBeLessThan(200);
  });
});

describe('the shop map popup', () => {
  function shopAfterRun(): GameState {
    const s = playingState(1, 'divide');
    s.progress = progressOf({ coins: 5000 });
    endRun(s);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    return s;
  }

  it('solo: M then 3 switches to Ruins', () => {
    const s = shopAfterRun();
    step(s, [input({ mapMenu: true })]);
    expect(member(s, 0).mapMenuOpen).toBe(true);
    step(s, [input({ buy3: true })]);
    expect(s.mapId).toBe('ruins');
    expect(member(s, 0).mapMenuOpen).toBe(false);
    expect(s.progress.pierceLevel).toBe(0);
    startRunFromShop(s);
    expect(s.walls).toEqual(MAPS.ruins.walls);
  });

  it('1 in the popup chooses Arena and buys no Movement Speed', () => {
    const s = shopAfterRun();
    step(s, [input({ mapMenu: true })]);
    step(s, [input({ buy1: true })]);
    expect(s.mapId).toBe('classic');
    expect(s.progress.speedLevel).toBe(0);
    expect(s.progress.coins).toBe(5000);
  });

  it('M or Esc closes it without a change, and Space does not start a run while it is open', () => {
    const s = shopAfterRun();
    step(s, [input({ mapMenu: true })]);
    step(s, [input({ action: true })]);
    expect(s.phase).toBe('shop');
    step(s, [input({ mapMenu: true })]);
    expect(member(s, 0).mapMenuOpen).toBe(false);
    step(s, [input({ mapMenu: true })]);
    step(s, [input({ close: true })]);
    expect(member(s, 0).mapMenuOpen).toBe(false);
    expect(s.mapId).toBe('divide');
  });

  it('M in the pause shop does nothing', () => {
    const s = playingState(1, 'divide');
    step(s, [input({ pause: true })]);
    expect(s.paused).toBe(true);
    step(s, [input({ mapMenu: true })]);
    expect(member(s, 0).mapMenuOpen).toBe(false);
    expect(s.mapId).toBe('divide');
  });

  it("group: Bo switches the map and Ana's ready mark clears", () => {
    const s = groupState(['Ana', 'Bo'], 1, undefined, 'divide');
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, [input({ action: true }), input()]);
    expect(member(s, 0).ready).toBe(true);
    step(s, [input(), input({ mapMenu: true })]);
    step(s, [input(), input({ buy4: true })]);
    expect(s.mapId).toBe('canyon');
    expect(member(s, 0).ready).toBe(false);
    expect(s.phase).toBe('shop');
  });
});

/** Space in the solo shop, as a player would. */
function startRunFromShop(s: GameState): void {
  step(s, [input({ action: true })]);
  expect(s.phase).toBe('playing');
}
