import { describe, expect, it } from 'vitest';
import { enemyAt, groupPlayingState, member } from '../game/testUtils';
import type { GameState, Vec } from '../game/types';
import type { TickResult } from '../net/prediction';
import { createSmoothing, TEAMMATE_DELAY_MS } from './smoothing';

const quiet: TickResult = { corrected: null, arrived: [] };

/** The same run with things moved; `before` is what the browser had, the result what the server says. */
function moved(before: GameState, change: (s: GameState) => void): GameState {
  const now = structuredClone(before);
  change(now);
  return now;
}

describe('Corrections', () => {
  it('a 10-unit difference starts where it was drawn and is gone after about 200 ms', () => {
    const before = groupPlayingState(1);
    const x = member(before, 0).x;
    const now = moved(before, (s) => void (member(s, 0).x += 10));
    const copy = structuredClone(now);
    const sm = createSmoothing();
    const xs = [sm.show(now, 1, { corrected: before, arrived: [] })];
    for (let t = 1; t < 14; t++) xs.push(sm.show(now, 1, quiet));
    const drawn = xs.map((s) => member(s, 0).x - x);
    expect(drawn[0]).toBeGreaterThan(0);
    expect(drawn[0]).toBeLessThan(3);
    for (let i = 1; i < drawn.length; i++) expect(drawn[i]!).toBeGreaterThan(drawn[i - 1]!);
    expect(drawn[11]).toBeGreaterThan(9.5);
    // Only for drawing: the state itself stays as it is.
    expect(now).toEqual(copy);
  });

  it('a second correction goes on from where the first is drawn', () => {
    const a = groupPlayingState(1);
    const b = moved(a, (s) => void (member(s, 0).x += 20));
    const c = moved(b, (s) => void (member(s, 0).x -= 20));
    const sm = createSmoothing();
    const first = member(sm.show(b, 1, { corrected: a, arrived: [] }), 0).x;
    const second = member(sm.show(c, 1, { corrected: b, arrived: [] }), 0).x;
    expect(Math.abs(second - first)).toBeLessThan(2);
  });

  it('above 100 units, or on another map, it is shown at once', () => {
    const before = groupPlayingState(1);
    const far = moved(before, (s) => void (member(s, 0).x += 101));
    expect(member(createSmoothing().show(far, 1, { corrected: before, arrived: [] }), 0).x).toBe(member(far, 0).x);
    const other = moved(before, (s) => {
      s.mapId = 'ruins';
      member(s, 0).x += 20;
    });
    expect(member(createSmoothing().show(other, 1, { corrected: before, arrived: [] }), 0).x).toBe(member(other, 0).x);
  });

  it('enemies, shooters and the boss glide too, each from the nearest one before', () => {
    const before = groupPlayingState(1);
    before.enemies = [enemyAt(100, 100), enemyAt(140, 100), enemyAt(500, 500)];
    before.shooters = [{ x: 300, y: 300, hp: 3, shotTicks: 9 }];
    before.boss = { x: 700, y: 200, hp: 5, maxHp: 50, shotTicks: 9 };
    // The first enemy is gone, so the list positions shift; one is new, far from any other.
    const now = moved(before, (s) => {
      s.enemies = [enemyAt(144, 100), enemyAt(504, 500), enemyAt(900, 600)];
      s.shooters[0]!.y += 8;
      s.boss!.x -= 8;
    });
    const s = createSmoothing().show(now, 1, { corrected: before, arrived: [] });
    const near = (v: number, from: number, to: number) => expect(Math.abs(v - from)).toBeLessThan(Math.abs(v - to));
    near(s.enemies[0]!.x, 140, 144);
    near(s.enemies[1]!.x, 500, 504);
    expect(s.enemies[2]).toEqual(now.enemies[2]);
    near(s.shooters[0]!.y, 300, 308);
    near(s.boss!.x, 700, 692);
  });

  it('without corrections, and in the shop, everything is drawn where it is', () => {
    const s = groupPlayingState(1);
    expect(createSmoothing().show(s, 1, quiet)).toEqual(s);
    s.paused = true;
    expect(createSmoothing().show(s, 1, quiet)).toBe(s);
  });
});

describe('Teammates', () => {
  /** Ben runs right at 4 units a tick; updates every third tick arrive with the given extra ticks of delay. */
  function watch(jitter: (k: number) => number, jumpAt = Infinity): number[] {
    const s = groupPlayingState(2);
    const sm = createSmoothing();
    const xs: number[] = [];
    const posts: { due: number; at: number; pos: Vec }[] = [];
    for (let t = 0; t < 180; t++) {
      const x = 100 + 4 * t + (t >= jumpAt ? 300 : 0);
      if (t % 3 === 0) posts.push({ due: Math.max(t + 4 + jitter(t / 3), posts.at(-1)?.due ?? 0), at: Math.round((t * 1000) / 60), pos: { x, y: 200 } });
      const arrived = posts.filter((p) => p.due === t).map((p) => ({ at: p.at, mapId: s.mapId, players: new Map([[2, p.pos]]) }));
      if (arrived.length) Object.assign(member(s, 1), arrived.at(-1)!.players.get(2));
      xs.push(member(sm.show(s, 1, { corrected: null, arrived }), 1).x);
    }
    return xs;
  }

  it('move evenly between updates, about 100 ms behind them', () => {
    const xs = watch(() => 0);
    const steps = xs.slice(61).map((x, i) => x - xs[60 + i]!);
    for (const step of steps) expect(step).toBeCloseTo(4, 0);
    // Four ticks on the way and TEAMMATE_DELAY_MS behind.
    const behind = (100 + 4 * 179 - xs[179]!) / 4;
    expect(behind).toBeGreaterThan(4 + (TEAMMATE_DELAY_MS * 60) / 1000 - 1);
    expect(behind).toBeLessThan(4 + (TEAMMATE_DELAY_MS * 60) / 1000 + 3);
  });

  it('never step back or stop on an uneven connection', () => {
    const xs = watch((k) => k % 3);
    const steps = xs.slice(61).map((x, i) => x - xs[60 + i]!);
    expect(Math.min(...steps)).toBeGreaterThan(2);
    expect(Math.max(...steps)).toBeLessThan(6);
  });

  it('jump at once over a big distance', () => {
    const xs = watch(() => 0, 90);
    const steps = xs.slice(61).map((x, i) => x - xs[60 + i]!);
    expect(steps.filter((s) => s > 20)).toHaveLength(1);
  });
});
