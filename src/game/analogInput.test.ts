import { describe, expect, it } from 'vitest';
import { BOOST_DURATION_TICKS, TICKS_PER_SECOND } from './constants';
import { step } from './step';
import { groupPlayingState, input, playingState, runTicks } from './testUtils';

/** A state in a run with no enemies, so nothing interferes with moving or firing. */
function quiet() {
  const s = playingState();
  s.enemies = [];
  return s;
}

describe('movement stick', () => {
  it('full push right moves 240 units in 1 s', () => {
    const s = quiet();
    const x = s.players[0]!.x;
    runTicks(s, { move: { x: 1, y: 0 } }, TICKS_PER_SECOND);
    expect(s.players[0]!.x - x).toBeCloseTo(240, 6);
  });

  it('half push moves 120 units in 1 s', () => {
    const s = quiet();
    const x = s.players[0]!.x;
    runTicks(s, { move: { x: 0.5, y: 0 } }, TICKS_PER_SECOND);
    expect(s.players[0]!.x - x).toBeCloseTo(120, 6);
  });

  it('a push beyond full strength diagonally is not faster', () => {
    const s = quiet();
    const p = s.players[0]!;
    const start = { x: p.x, y: p.y };
    runTicks(s, { move: { x: 1.4, y: -1.4 } }, TICKS_PER_SECOND);
    expect(Math.hypot(p.x - start.x, p.y - start.y)).toBeCloseTo(240, 6);
    expect(p.x - start.x).toBeCloseTo(-(p.y - start.y), 6);
  });

  it('Speed Boost still counts: 360 units per second at full push', () => {
    const s = quiet();
    s.players[0]!.speedBoostTicks = BOOST_DURATION_TICKS;
    const x = s.players[0]!.x;
    runTicks(s, { move: { x: 1, y: 0 } }, TICKS_PER_SECOND);
    expect(s.players[0]!.x - x).toBeCloseTo(360, 6);
  });

  it('is used instead of held keys, and a zero stick leaves the keys in charge', () => {
    const s = quiet();
    const p = s.players[0]!;
    const start = { x: p.x, y: p.y };
    runTicks(s, { right: true, move: { x: 0, y: 1 } }, 10);
    expect(p.x).toBe(start.x);
    expect(p.y).toBeGreaterThan(start.y);
    const y = p.y;
    runTicks(s, { right: true, move: { x: 0, y: 0 } }, 10);
    expect(p.x).toBeGreaterThan(start.x);
    expect(p.y).toBe(y);
  });
});

describe('aim stick', () => {
  it('sets the aim whatever the cursor', () => {
    const s = quiet();
    runTicks(s, { aimDir: { x: -3, y: 3 }, aim: { x: 900, y: 0 } }, 1);
    expect(s.players[0]!.aimDir.x).toBeCloseTo(-Math.SQRT1_2, 6);
    expect(s.players[0]!.aimDir.y).toBeCloseTo(Math.SQRT1_2, 6);
  });

  it('fires 6 bullets upward in 1 s with fire held', () => {
    const s = quiet();
    runTicks(s, { aimDir: { x: 0, y: -1 }, fire: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.shotsFired).toBe(6);
    for (const b of s.bullets) {
      expect(b.vx).toBeCloseTo(0, 6);
      expect(b.vy).toBeLessThan(0);
    }
  });

  it('a zero aim stick keeps the previous aim', () => {
    const s = quiet();
    runTicks(s, { aimDir: { x: -1, y: 0 } }, 1);
    runTicks(s, { aimDir: { x: 0, y: 0 } }, 1);
    expect(s.players[0]!.aimDir).toEqual({ x: -1, y: 0 });
  });

  it('in a group, each stick moves and aims only its own player', () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    const [a, b] = [s.players[0]!, s.players[1]!];
    const bStart = { x: b.x, y: b.y };
    step(s, [input({ move: { x: 1, y: 0 }, aimDir: { x: 0, y: 1 } }), input()]);
    expect(a.aimDir).toEqual({ x: 0, y: 1 });
    expect(b.aimDir).toEqual({ x: 1, y: 0 });
    expect({ x: b.x, y: b.y }).toEqual(bStart);
  });
});
