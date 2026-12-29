import { describe, expect, it } from 'vitest';
import { MAX_GROUP_PLAYERS, SHOP_INPUT_GUARD_TICKS } from './constants';
import { addMember, removeMember } from './group';
import { cannonDotPosition } from './layout';
import { step } from './step';
import { groupPlayingState, groupState, input, member, progressOf } from './testUtils';
import type { GameState, InputState } from './types';

/** A group's shop with the start guard already over. */
function openShop(names: string[], coins = 0): GameState {
  const s = groupState(names, 1, progressOf({ coins }));
  s.shopTicks = SHOP_INPUT_GUARD_TICKS;
  return s;
}

const none = (s: GameState): InputState[] => s.players.map(() => input());

function press(s: GameState, i: number, keys: Partial<InputState>): void {
  const inputs = none(s);
  inputs[i] = input(keys);
  step(s, inputs);
}

describe('group shop', () => {
  it('starts in the shop with no run played', () => {
    const s = groupState(['Ana']);
    expect(s.mode).toBe('group');
    expect(s.phase).toBe('shop');
  });

  it('lets any member buy from the shared wallet', () => {
    const s = openShop(['Ana', 'Ben'], 400);
    press(s, 1, { buy1: true });
    expect(s.progress.speedLevel).toBe(1);
    expect(s.progress.coins).toBe(250);
  });

  it('two buys on the same tick with money for one buy exactly one level', () => {
    const s = openShop(['Ana', 'Ben'], 150);
    step(s, [input({ buy1: true }), input({ buy1: true })]);
    expect(s.progress.speedLevel).toBe(1);
    expect(s.progress.coins).toBe(0);
  });

  it('does not start until every member is ready', () => {
    const s = openShop(['Ana', 'Ben', 'Cy']);
    press(s, 0, { action: true });
    press(s, 1, { action: true });
    expect(s.phase).toBe('shop');
    expect(member(s, 0).ready && member(s, 1).ready).toBe(true);
    press(s, 2, { action: true });
    expect(s.phase).toBe('playing');
    expect(s.runPlayerCount).toBe(3);
  });

  it('Space again takes the ready mark back', () => {
    const s = openShop(['Ana', 'Ben']);
    press(s, 0, { action: true });
    press(s, 0, { action: true });
    expect(member(s, 0).ready).toBe(false);
  });

  it('ignores ready presses during the first 0.5 seconds', () => {
    const s = groupState(['Ana']);
    s.shopTicks = 10;
    press(s, 0, { action: true });
    expect(s.phase).toBe('shop');
    expect(member(s, 0).ready).toBe(false);
  });

  it('never resets the shared bank', () => {
    const s = openShop(['Ana'], 900);
    s.progress.fireLevel = 2;
    press(s, 0, { reset: true });
    press(s, 0, { reset: true });
    expect(s.progress.coins).toBe(900);
    expect(s.progress.fireLevel).toBe(2);
    expect(member(s, 0).resetArmed).toBe(false);
  });

  it('gives each member their own cannon layout popup over the shared layout', () => {
    const s = openShop(['Ana', 'Ben']);
    s.progress.cannons = [90];
    press(s, 1, { layout: true });
    expect(member(s, 1).layoutOpen).toBe(true);
    expect(member(s, 0).layoutOpen).toBe(false);
    // Ana can still get ready while Ben's popup is open; Ben's Space is ignored inside the popup.
    press(s, 1, { action: true });
    expect(member(s, 1).ready).toBe(false);
    // Ben drags the cannon from 90° to 180°.
    const dot = cannonDotPosition(90);
    press(s, 1, { pointerDown: true, aim: dot });
    press(s, 1, { pointerDown: true, aim: cannonDotPosition(180) });
    press(s, 1, { pointerDown: false, aim: cannonDotPosition(180) });
    expect(s.progress.cannons).toEqual([180]);
  });
});

describe('joining and leaving', () => {
  it('puts new members in the lowest free slot, up to 4', () => {
    const s = groupState(['Ana', 'Ben', 'Cy']);
    removeMember(s, 2);
    expect(addMember(s, 'Dee')?.slot).toBe(2);
    expect(addMember(s, 'Eve')?.slot).toBe(4);
    expect(s.players).toHaveLength(MAX_GROUP_PLAYERS);
    expect(addMember(s, 'Fay')).toBeNull();
  });

  it('a member who joins during a run watches until the next one', () => {
    const s = groupPlayingState(1);
    const late = addMember(s, 'Ben')!;
    expect(late.inRun).toBe(false);
    s.enemies = [];
    const at = { x: late.x, y: late.y };
    step(s, [input(), input({ right: true, fire: true })]);
    expect({ x: late.x, y: late.y }).toEqual(at);
    expect(s.bullets).toHaveLength(0);
    // The run ends; in the next run they play.
    member(s, 0).out = true;
    s.enemies = [];
    removeMember(s, 99); // any removal re-checks the run; nobody is active
    expect(s.phase).toBe('shop');
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, [input({ action: true }), input({ action: true })]);
    expect(s.phase).toBe('playing');
    expect(late.inRun).toBe(true);
    expect(s.runPlayerCount).toBe(2);
  });

  it('a member who leaves the shop is no longer waited for', () => {
    const s = openShop(['Ana', 'Ben']);
    press(s, 0, { action: true });
    removeMember(s, 2);
    step(s, [input()]);
    expect(s.phase).toBe('playing');
    expect(s.runPlayerCount).toBe(1);
  });

  it('leaving mid-run: the run goes on while someone plays', () => {
    const s = groupPlayingState(2);
    removeMember(s, 1);
    expect(s.phase).toBe('playing');
    expect(s.players.map((m) => m.name)).toEqual(['Ben']);
  });

  it('when everyone leaves mid-run, the run ends and is banked', () => {
    const s = groupPlayingState(2);
    s.score = 700;
    removeMember(s, 1);
    removeMember(s, 2);
    expect(s.phase).toBe('shop');
    expect(s.progress.coins).toBe(700);
  });
});
