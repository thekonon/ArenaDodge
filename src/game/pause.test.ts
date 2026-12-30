import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { bankScore, endRun, inShopScreen } from './shop';
import { addMember, removeMember } from './group';
import { currentFireInterval } from './shooting';
import { createInitialState, startRun } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, playingState, progressOf, runTicks } from './testUtils';
import type { GameState } from './types';

describe('Banking the score', () => {
  it('a run that ends banks only what a pause has not banked, and the shop shows the whole run', () => {
    const s = playingState(1);
    s.progress.coins = 100;
    s.score = 420;
    bankScore(s);
    expect([s.progress.coins, s.bankedScore]).toEqual([520, 420]);
    s.score = 900;
    endRun(s);
    expect(s.progress.coins).toBe(1000);
    expect(s.lastRunCoins).toBe(900);
  });

  it('banking twice at the same score adds nothing the second time', () => {
    const s = playingState(1);
    s.score = 300;
    bankScore(s);
    bankScore(s);
    expect(s.progress.coins).toBe(300);
  });

  it('a new run starts unpaused with nothing banked', () => {
    const s = playingState(1);
    s.score = 50;
    bankScore(s);
    s.paused = true;
    endRun(s);
    startRun(s);
    expect([s.paused, s.bankedScore]).toEqual([false, 0]);
  });

  it('the shop screen is the shop after a run, or a paused run', () => {
    expect(inShopScreen({ phase: 'shop', paused: false })).toBe(true);
    expect(inShopScreen({ phase: 'playing', paused: true })).toBe(true);
    expect(inShopScreen({ phase: 'playing', paused: false })).toBe(false);
    expect(inShopScreen({ phase: 'start', paused: false })).toBe(false);
  });
});

/** A Divide run 5 s in, with the player made safe so nothing ends it. */
function midRun(seed = 3): GameState {
  const s = playingState(seed, 'divide');
  member(s, 0).invulnerableTicks = 1e9;
  runTicks(s, { fire: true, aim: { x: 1300, y: 1400 } }, 300);
  return s;
}
const strip = (s: GameState) => JSON.parse(JSON.stringify({ ...s, shopTicks: 0 }));
const guard = (s: GameState) => runTicks(s, {}, SHOP_INPUT_GUARD_TICKS);

describe('Pausing into the shop', () => {
  it('P mid-run banks the score and opens the pause shop, and nothing moves while paused', () => {
    const s = midRun();
    s.progress.coins = 100;
    const score = s.score;
    expect(score).toBeGreaterThan(0);
    step(s, input({ pause: true }));
    expect([s.phase, s.paused]).toEqual(['playing', true]);
    expect(inShopScreen(s)).toBe(true);
    expect(s.progress.coins).toBe(100 + score);
    const frozen = strip(s);
    runTicks(s, { up: true, fire: true, grenade: true, laser: true, aim: { x: 0, y: 0 } }, 600);
    expect(strip(s)).toEqual(frozen);
  });

  it('the pausing tick itself passes no game time', () => {
    const s = midRun();
    const before = strip(s);
    step(s, input({ pause: true, up: true, fire: true }));
    expect({ ...strip(s), paused: false, bankedScore: before.bankedScore, progress: before.progress, progressRevision: before.progressRevision }).toEqual(before);
  });

  it('P does nothing on the start screen or in the shop after a run', () => {
    const start = createInitialState(1);
    step(start, input({ pause: true }));
    expect([start.phase, start.paused]).toEqual(['start', false]);
    const shop = midRun();
    endRun(shop);
    guard(shop);
    const coins = shop.progress.coins;
    step(shop, input({ pause: true }));
    expect([shop.phase, shop.paused, shop.progress.coins]).toEqual(['shop', false, coins]);
  });
});

describe('Shopping while paused', () => {
  it('Attack Speed bought while paused applies as soon as the run continues', () => {
    const s = midRun();
    s.progress.coins = 10_000;
    const m = member(s, 0);
    const interval = currentFireInterval(s, m);
    step(s, input({ pause: true }));
    step(s, input({ buy3: true }));
    guard(s);
    step(s, input({ action: true }));
    expect(s.paused).toBe(false);
    expect(currentFireInterval(s, m)).toBe(interval - 1);
  });

  it('a cannon bought while paused fires from then on', () => {
    const s = midRun();
    s.progress.coins = 10_000;
    step(s, input({ pause: true }));
    step(s, input({ buy5: true }));
    expect(s.progress.cannons).toHaveLength(1);
    guard(s);
    step(s, input({ pause: true }));
    expect(s.paused).toBe(false);
    // The first cannon points backwards (180°) and fires with every 5th shot at Cannon Speed 0.
    const m = member(s, 0);
    let backwards = 0;
    for (let shot = 0; shot < 5; shot++) {
      s.bullets = [];
      m.fireCooldownTicks = 0;
      step(s, input({ fire: true, aim: { x: m.x + 300, y: m.y } }));
      backwards += s.bullets.filter((b) => b.vx < 0).length;
    }
    expect(backwards).toBe(1);
  });

  it('R twice does nothing while paused', () => {
    const s = midRun();
    s.progress = progressOf({ coins: 5000, speedLevel: 2, cannons: [90] });
    step(s, input({ pause: true }));
    guard(s);
    step(s, input({ reset: true }));
    step(s, input({ reset: true }));
    expect(s.progress).toMatchObject({ coins: 5000 + s.bankedScore, speedLevel: 2, cannons: [90] });
    expect(member(s, 0).resetArmed).toBe(false);
  });
});

describe('Resuming the run', () => {
  for (const key of ['pause', 'action'] as const) {
    it(`${key === 'pause' ? 'P' : 'Space/Enter'} continues the same run, after the 0.5 s guard`, () => {
      const s = midRun();
      const before = strip(s);
      step(s, input({ pause: true }));
      runTicks(s, {}, 10);
      step(s, input({ [key]: true }));
      expect(s.paused).toBe(true);
      guard(s);
      step(s, input({ [key]: true }));
      expect(s.paused).toBe(false);
      expect({ ...strip(s), bankedScore: before.bankedScore, progress: before.progress, progressRevision: before.progressRevision }).toEqual(before);
      // And the run goes on from there.
      step(s, input());
      expect(s.runTicks).toBe(before.runTicks + 1);
    });
  }

  it('several pauses and a death bank every point exactly once', () => {
    const s = midRun();
    s.progress.coins = 0;
    for (let k = 0; k < 3; k++) {
      step(s, input({ pause: true }));
      guard(s);
      step(s, input({ pause: true }));
      runTicks(s, { fire: true, aim: { x: 1300, y: 1400 } }, 200);
    }
    const final = s.score;
    member(s, 0).invulnerableTicks = 0;
    s.enemies = [enemyAt(member(s, 0).x, member(s, 0).y)];
    step(s, input());
    expect(s.phase).toBe('shop');
    expect(s.progress.coins).toBe(final);
    expect(s.lastRunCoins).toBe(final);
  });
});

describe('Pausing a group run', () => {
  const groupRun = () => {
    const s = groupPlayingState(3, 2, 'divide');
    for (const m of s.players) m.invulnerableTicks = 1e9;
    for (let t = 0; t < 300; t++) step(s, [input({ fire: true }), input(), input()]);
    return s;
  };

  const pausedPastGuard = (s: GameState) => {
    step(s, [input({ pause: true })]);
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, [input()]);
  };

  it("any member's P pauses the run for everyone and banks the team score into the shared wallet", () => {
    const s = groupRun();
    s.progress.coins = 0;
    const score = s.score;
    step(s, [input(), input(), input({ pause: true })]);
    expect(s.paused).toBe(true);
    expect(s.progress.coins).toBe(score);
  });

  it('the run continues when every player still in it is ready, without the one who is out', () => {
    const s = groupRun();
    member(s, 1).out = true;
    step(s, [input({ pause: true }), input(), input()]);
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, [input(), input(), input()]);
    // Ana gets ready; Ben is out, so his press sets no mark, and Cy is still awaited.
    step(s, [input({ pause: true }), input({ action: true }), input()]);
    expect(s.paused).toBe(true);
    expect(s.players.map((m) => m.ready)).toEqual([true, false, false]);
    const ticks = s.runTicks;
    step(s, [input(), input(), input({ action: true })]);
    expect(s.paused).toBe(false);
    expect(s.runTicks).toBe(ticks);
    expect(s.players.every((m) => !m.ready)).toBe(true);
  });

  it('does not wait for a member who joined during the run and watches', () => {
    const s = groupRun();
    addMember(s, 'Dee');
    pausedPastGuard(s);
    step(s, [input({ action: true }), input({ action: true }), input({ action: true }), input()]);
    expect(s.paused).toBe(false);
  });

  it('continues when the last player it waited for leaves', () => {
    const s = groupRun();
    member(s, 1).out = true;
    pausedPastGuard(s);
    step(s, [input({ action: true }), input(), input()]);
    expect(s.paused).toBe(true);
    removeMember(s, 3);
    step(s, [input(), input()]);
    expect([s.phase, s.paused]).toEqual(['playing', false]);
  });

  it('after the run, the next one still waits for everyone', () => {
    const s = groupRun();
    member(s, 1).out = true;
    endRun(s);
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, [input(), input(), input()]);
    step(s, [input({ action: true }), input(), input({ action: true })]);
    expect(s.phase).toBe('shop');
    step(s, [input(), input({ action: true }), input()]);
    expect(s.phase).toBe('playing');
  });

  it('a wall a player who is out was placing is refunded when the run continues', () => {
    const s = groupRun();
    member(s, 1).out = true;
    pausedPastGuard(s);
    s.progress.coins = 500;
    step(s, [input(), input({ buy8: true }), input()]);
    expect([member(s, 1).placing, s.progress.coins]).toEqual(['wall', 300]);
    step(s, [input({ action: true }), input(), input({ action: true })]);
    expect([s.paused, member(s, 1).placing, s.progress.coins]).toEqual([false, null, 500]);
    expect(s.builtWalls).toEqual([]);
  });

  it('ready presses in the first 0.5 s do not count', () => {
    const s = groupRun();
    step(s, [input({ pause: true }), input(), input()]);
    step(s, [input({ action: true }), input({ action: true }), input({ pause: true })]);
    expect(s.players.some((m) => m.ready)).toBe(false);
  });
});
