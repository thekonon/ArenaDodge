import { describe, expect, it } from 'vitest';
import { LIFE_INVULNERABLE_TICKS, REVIVE_PRICE, SHOP_INPUT_GUARD_TICKS } from './constants';
import { resolveEnemyCollisions } from './collisions';
import { addMember } from './group';
import { endRun } from './shop';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, playingState } from './testUtils';
import type { GameState, InputState } from './types';

/** A paused run of Ana, Ben and Cy; `out` maps player index to the tick they went out on. */
function paused(coins: number, out: Record<number, number>): GameState {
  const s = groupPlayingState(3);
  s.enemies = [];
  for (const [i, tick] of Object.entries(out)) Object.assign(member(s, Number(i)), { out: true, outTick: tick, x: 50, y: 50 });
  step(s, [input({ pause: true })]);
  for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, []);
  s.progress.coins = coins;
  return s;
}
/** One tick with the given keys pressed by player `i`. */
const press = (s: GameState, i: number, keys: Partial<InputState>) => step(s, s.players.map((_, j) => input(i === j ? keys : {})));
const outs = (s: GameState) => s.players.map((m) => m.out);

describe('Reviving a teammate', () => {
  it('9 brings back the player who is out for 10,000 coins', () => {
    const s = paused(12_000, { 2: 5 });
    press(s, 0, { buy9: true });
    expect(outs(s)).toEqual([false, false, false]);
    expect(s.progress.coins).toBe(2_000);
    expect(s.paused).toBe(true);
  });

  it('the longest out comes back first, and lower slots on a tie', () => {
    const s = paused(15_000, { 1: 900, 2: 400 });
    press(s, 0, { buy9: true });
    expect(outs(s)).toEqual([false, true, false]);
    expect(s.progress.coins).toBe(5_000);
    const tie = paused(15_000, { 1: 400, 2: 400 });
    press(tie, 0, { buy9: true });
    expect(outs(tie)).toEqual([false, false, true]);
  });

  it('being hit records when, so the order is right in a real run', () => {
    const s = groupPlayingState(3);
    for (const [i, tick] of [[2, 100], [1, 200]] as const) {
      s.runTicks = tick;
      const m = member(s, i);
      Object.assign(m, { x: 100 * i, y: 100 });
      s.enemies = [enemyAt(m.x, m.y)];
      resolveEnemyCollisions(s);
    }
    expect(s.players.map((m) => m.outTick)).toEqual([null, 200, 100]);
  });

  it('a player who is out can revive themselves', () => {
    const s = paused(REVIVE_PRICE, { 2: 5 });
    press(s, 2, { buy9: true });
    expect(member(s, 2).out).toBe(false);
    expect(s.progress.coins).toBe(0);
    // Beside the lowest slot still in the run, as the buyer has no place in it.
    expect([member(s, 2).x, member(s, 2).y]).toEqual([member(s, 0).x, member(s, 0).y]);
  });

  it('nothing with 9,999 coins, or with nobody out', () => {
    const poor = paused(9_999, { 2: 5 });
    press(poor, 0, { buy9: true });
    expect([member(poor, 2).out, poor.progress.coins]).toEqual([true, 9_999]);
    const all = paused(50_000, {});
    press(all, 0, { buy9: true });
    expect(all.progress.coins).toBe(50_000);
  });

  it('two members pressing at once for one player pay once', () => {
    const s = paused(25_000, { 2: 5 });
    step(s, [input({ buy9: true }), input({ buy9: true }), input()]);
    expect(outs(s)).toEqual([false, false, false]);
    expect(s.progress.coins).toBe(15_000);
  });

  it('a member who only watches is not revived', () => {
    const s = paused(50_000, {});
    addMember(s, 'Dee');
    press(s, 0, { buy9: true });
    expect([member(s, 3).inRun, s.progress.coins]).toEqual([false, 50_000]);
  });

  it('nothing in the shop after a run, in solo, or with the cannon layout open', () => {
    const after = groupPlayingState(2);
    member(after, 1).out = true;
    endRun(after);
    after.progress.coins = 50_000;
    press(after, 0, { buy9: true });
    expect(after.progress.coins).toBe(50_000);

    const solo = playingState();
    step(solo, input({ pause: true }));
    solo.progress.coins = 50_000;
    step(solo, input({ buy9: true }));
    expect(solo.progress.coins).toBe(50_000);

    const layout = paused(50_000, { 2: 5 });
    member(layout, 0).layoutOpen = true;
    press(layout, 0, { buy9: true });
    expect(member(layout, 2).out).toBe(true);
  });
});

describe('Coming back after a revive', () => {
  it('one life, where the buyer stands, keeping what they carried but no shield or boosts', () => {
    const s = paused(20_000, { 2: 5 });
    s.progress.lifeLevel = 2;
    Object.assign(member(s, 1), { x: 300, y: 200 });
    Object.assign(member(s, 2), { shielded: true, rapidFireTicks: 50, speedBoostTicks: 50, grenades: 2, lasers: 1, turrets: 1 });
    press(s, 1, { buy9: true });
    expect(member(s, 2)).toMatchObject({
      x: 300, y: 200, lives: 1, out: false, outTick: null, ready: false,
      shielded: false, rapidFireTicks: 0, speedBoostTicks: 0, grenades: 2, lasers: 1, turrets: 1,
    });
  });

  it('the group waits for them, then they play on, unhurt for 2 seconds', () => {
    const s = paused(20_000, { 2: 5 });
    press(s, 0, { action: true });
    press(s, 1, { buy9: true });
    press(s, 1, { action: true });
    for (let t = 0; t < 60; t++) step(s, []);
    expect(s.paused).toBe(true);
    expect(member(s, 2).invulnerableTicks).toBe(LIFE_INVULNERABLE_TICKS);
    press(s, 2, { action: true });
    expect(s.paused).toBe(false);
    const cy = member(s, 2);
    const x = cy.x;
    const hitCy = () => {
      s.enemies = [enemyAt(cy.x, cy.y)];
      press(s, 2, { right: true });
    };
    for (const i of [0, 1]) Object.assign(member(s, i), { invulnerableTicks: 1e9 });
    for (let t = 0; t < 60; t++) hitCy();
    expect(cy.out).toBe(false);
    expect(cy.x).toBeGreaterThan(x);
    for (let t = 0; t < 70; t++) hitCy();
    expect(cy.out).toBe(true);
  });

  it('the run goes on while only the revived player is left', () => {
    const s = paused(20_000, { 2: 5 });
    press(s, 0, { buy9: true });
    for (let i = 0; i < 3; i++) press(s, i, { action: true });
    for (const i of [0, 1]) member(s, i).out = true;
    step(s, []);
    expect([s.phase, s.paused]).toEqual(['playing', false]);
  });
});
