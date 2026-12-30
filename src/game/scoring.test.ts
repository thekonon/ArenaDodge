import { describe, expect, it } from 'vitest';
import { playingState, runTicks } from './testUtils';

/** A run in which enemies can't end the game, so we can measure score over time. */
function safeRun() {
  const s = playingState();
  s.players[0]!.invulnerableTicks = 1_000_000;
  return s;
}

describe('Scoring', () => {
  it('earns 6 per whole second', () => {
    const s = safeRun();
    runTicks(s, {}, 59);
    expect(s.score).toBe(0);
    runTicks(s, {}, 1);
    expect(s.score).toBe(6);
  });

  it('is 150 when wave 2 begins after surviving wave 1 (90 for time, 60 for the wave)', () => {
    const s = safeRun();
    runTicks(s, {}, 15 * 60);
    expect(s.wave).toBe(2);
    expect(s.score).toBe(150);
  });
});
