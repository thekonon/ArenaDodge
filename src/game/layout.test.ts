import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { angleAt, cannonAt, cannonDotPosition, snapCannonAngle } from './layout';
import { endRun } from './shop';
import { step } from './step';
import { input, playingState, progressOf } from './testUtils';
import type { GameState, Vec } from './types';

function shopWith(cannons: number[], coins = 0): GameState {
  const s = playingState();
  s.progress = progressOf({ coins, cannons });
  endRun(s); // score 0, so coins stay as given
  return s;
}

/** Press on `from`, move to `to` while held, then release there. */
function drag(s: GameState, from: Vec, to: Vec): void {
  step(s, input({ aim: from, pointerDown: true }));
  step(s, input({ aim: to, pointerDown: true }));
  step(s, input({ aim: to, pointerDown: false }));
}

describe('Opening the cannon layout', () => {
  it('C with no cannons does nothing', () => {
    const s = shopWith([]);
    step(s, input({ layout: true }));
    expect(s.players[0]!.layoutOpen).toBe(false);
  });

  it('C with 2 cannons opens it', () => {
    const s = shopWith([180, 90]);
    step(s, input({ layout: true }));
    expect(s.players[0]!.layoutOpen).toBe(true);
  });

  it('Space while open keeps the shop open and does not start a run', () => {
    const s = shopWith([180]);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, input({ layout: true }));
    step(s, input({ action: true }));
    expect(s.phase).toBe('shop');
    expect(s.players[0]!.layoutOpen).toBe(true);
  });

  it('Esc closes it, and Space then starts the run', () => {
    const s = shopWith([180]);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, input({ layout: true }));
    step(s, input({ close: true }));
    expect(s.players[0]!.layoutOpen).toBe(false);
    step(s, input({ action: true }));
    expect(s.phase).toBe('playing');
  });

  it('C again closes it too', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    step(s, input({ layout: true }));
    expect(s.players[0]!.layoutOpen).toBe(false);
  });

  it('5, 6 and R are ignored while it is open', () => {
    const s = shopWith([180], 5000);
    step(s, input({ layout: true }));
    step(s, input({ buy5: true }));
    step(s, input({ buy6: true }));
    step(s, input({ reset: true }));
    step(s, input({ reset: true }));
    expect(s.progress).toEqual(progressOf({ coins: 5000, cannons: [180] }));
    expect(s.players[0]!.resetArmed).toBe(false);
  });

  it('dying or starting a run leaves it closed', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    endRun(s);
    expect(s.players[0]!.layoutOpen).toBe(false);
  });
});

describe('Placing cannons in the layout', () => {
  it.each([
    [98, 105],
    [97, 90],
    [5, 15],
    [356, 345],
    [352, 345],
    [7.4, 15],
    [180, 180],
  ])('snapCannonAngle(%f) is %i', (raw, snapped) => {
    expect(snapCannonAngle(raw)).toBe(snapped);
  });

  it('the dot for 90° is on the right of the ring at (630, 330), and angleAt reads it back', () => {
    const p = cannonDotPosition(90);
    expect(p.x).toBeCloseTo(630, 9);
    expect(p.y).toBeCloseTo(330, 9);
    expect(angleAt(p)).toBeCloseTo(90, 9);
    expect(angleAt(cannonDotPosition(0))).toBeCloseTo(0, 9);
  });

  it('dragging cannon 1 from 180° to the right-hand side sets 90° while held', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    step(s, input({ aim: cannonDotPosition(180), pointerDown: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: true }));
    expect(s.players[0]!.dragCannon).toBe(0);
    expect(s.progress.cannons).toEqual([90]);
  });

  it('releasing keeps the angle and saves exactly once', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    const rev = s.progressRevision;
    step(s, input({ aim: cannonDotPosition(180), pointerDown: true }));
    step(s, input({ aim: { x: 620, y: 360 }, pointerDown: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: false }));
    expect(s.progress.cannons).toEqual([90]);
    expect(s.players[0]!.dragCannon).toBeNull();
    expect(s.progressRevision).toBe(rev + 1);
  });

  it('a dot dragged just left of the aim arrow lands on 345°, never 0°', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    drag(s, cannonDotPosition(180), cannonDotPosition(356));
    expect(s.progress.cannons).toEqual([345]);
  });

  it('pressing away from every dot moves nothing and saves nothing', () => {
    const s = shopWith([180, 90]);
    step(s, input({ layout: true }));
    const rev = s.progressRevision;
    drag(s, { x: 480, y: 330 }, { x: 630, y: 330 }); // press on the centre, not a dot
    expect(s.progress.cannons).toEqual([180, 90]);
    expect(s.progressRevision).toBe(rev);
  });

  it('holding the button from before the popup opened does not grab a dot', () => {
    const s = shopWith([180]);
    step(s, input({ aim: cannonDotPosition(180), pointerDown: true }));
    step(s, input({ aim: cannonDotPosition(180), pointerDown: true, layout: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: true }));
    expect(s.progress.cannons).toEqual([180]);
  });

  it('two cannons at the same angle: the press picks cannon 1', () => {
    expect(cannonAt([90, 90], cannonDotPosition(90))).toBe(0);
    const s = shopWith([90, 90]);
    step(s, input({ layout: true }));
    drag(s, cannonDotPosition(90), cannonDotPosition(180));
    expect(s.progress.cannons).toEqual([180, 90]);
  });

  it('closing mid-drag keeps and saves the new angle', () => {
    const s = shopWith([180]);
    step(s, input({ layout: true }));
    const rev = s.progressRevision;
    step(s, input({ aim: cannonDotPosition(180), pointerDown: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: true }));
    step(s, input({ aim: { x: 630, y: 330 }, pointerDown: true, close: true }));
    expect(s.players[0]!.layoutOpen).toBe(false);
    expect(s.progress.cannons).toEqual([90]);
    expect(s.progressRevision).toBe(rev + 1);
  });
});
