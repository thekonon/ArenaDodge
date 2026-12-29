import { describe, expect, it } from 'vitest';
import { TICKS_PER_SECOND } from './constants';
import { rankFactor, rankForTotal } from './ranks';
import { step } from './step';
import { groupPlayingState, input, playingState, progressOf, runTicks } from './testUtils';
import type { GameState } from './types';

/** A run with no enemies, player in the centre, at the given rank. */
function quiet(rank: number, seed = 1): GameState {
  const s = playingState(seed);
  s.enemies = [];
  s.shooters = [];
  s.players[0]!.rank = rank;
  return s;
}

describe('rank from total score', () => {
  it.each([
    [0, 0],
    [19_999, 0],
    [20_000, 1],
    [45_600, 2],
    [199_999, 9],
    [250_000, 10],
    [-5, 0],
    [Number.NaN, 0],
  ])('total %d gives rank %d', (total, rank) => {
    expect(rankForTotal(total)).toBe(rank);
  });

  it('each rank adds 3%', () => {
    expect(rankFactor(0)).toBe(1);
    expect(rankFactor(10)).toBeCloseTo(1.3, 12);
  });
});

describe('rank bonus', () => {
  it('rank 10 moves 312 units in 1 s', () => {
    const s = quiet(10);
    const x = s.players[0]!.x;
    runTicks(s, { right: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.x - x).toBeCloseTo(312, 6);
  });

  it('rank 5 with Movement Speed 5 moves 414 units in 1 s', () => {
    const s = quiet(5);
    s.progress = progressOf({ speedLevel: 5 });
    s.players[0]!.x = 100;
    runTicks(s, { right: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.x - 100).toBeCloseTo(414, 6);
  });

  it('rank 10 fires 8 bullets in 1 s, and 16 with Attack Speed 5', () => {
    const s = quiet(10);
    runTicks(s, { fire: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.shotsFired).toBe(8);
    const t = quiet(10);
    t.progress = progressOf({ fireLevel: 5 });
    runTicks(t, { fire: true }, TICKS_PER_SECOND);
    expect(t.players[0]!.shotsFired).toBe(16);
  });

  it('rank 0 fires exactly as before: 6 and 12', () => {
    const s = quiet(0);
    runTicks(s, { fire: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.shotsFired).toBe(6);
    const t = quiet(0);
    t.progress = progressOf({ fireLevel: 5 });
    runTicks(t, { fire: true }, TICKS_PER_SECOND);
    expect(t.players[0]!.shotsFired).toBe(12);
  });

  it('group members keep their own rank', () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    s.shooters = [];
    s.players[0]!.rank = 10;
    const [a, b] = [s.players[0]!, s.players[1]!];
    const ax = a.x;
    const bx = b.x;
    for (let t = 0; t < TICKS_PER_SECOND; t++) step(s, [input({ right: true, fire: true }), input({ right: true, fire: true })]);
    expect(a.x - ax).toBeCloseTo(312, 6);
    expect(b.x - bx).toBeCloseTo(240, 6);
    expect(a.shotsFired).toBe(8);
    expect(b.shotsFired).toBe(6);
  });
});
