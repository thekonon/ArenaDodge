import { describe, expect, it } from 'vitest';
import { WAVE_DURATION_TICKS } from './constants';
import { advanceWave, enemyRadius, enemySpeedForWave, moveEnemies, shortenClearedWave, spawnWave } from './enemies';
import { distance } from './math';
import { createInitialState, startRun } from './state';
import { enemyAt, playingState } from './testUtils';

function finishWave(state: ReturnType<typeof playingState>): void {
  for (let t = 0; t < WAVE_DURATION_TICKS; t++) advanceWave(state);
}

describe('Timed waves', () => {
  it('wave 1 begins immediately when a run starts', () => {
    const s = playingState();
    expect(s.wave).toBe(1);
    expect(s.enemies).toHaveLength(4);
  });

  it('after 15 s of wave 2, wave 3 begins', () => {
    const s = playingState();
    s.wave = 2;
    advanceWave(s); // one tick in
    for (let t = 1; t < WAVE_DURATION_TICKS - 1; t++) advanceWave(s);
    expect(s.wave).toBe(2);
    advanceWave(s);
    expect(s.wave).toBe(3);
  });
});

describe('Wave spawning', () => {
  it('wave 3 has exactly 8 enemies', () => {
    const s = playingState();
    finishWave(s);
    finishWave(s);
    expect(s.wave).toBe(3);
    expect(s.enemies.length + s.shooters.length).toBe(8);
  });

  it('previous wave is cleared when the next starts', () => {
    const s = playingState();
    const old = [...s.enemies];
    finishWave(s);
    expect(s.enemies).toHaveLength(6);
    for (const e of old) expect(s.enemies).not.toContain(e);
  });

  it('enemies spawn on the edge and at least 200 units from the player', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = createInitialState(seed, undefined, undefined, 'classic');
      startRun(s);
      s.players[0]!.x = 14; // next to the left edge
      s.wave = 5;
      spawnWave(s);
      for (const e of s.enemies) {
        expect(distance(e, s.players[0]!)).toBeGreaterThanOrEqual(200);
        const r = enemyRadius(e.tier);
        const onEdge =
          Math.abs(e.x - r) < 1e-9 || Math.abs(e.y - r) < 1e-9 ||
          Math.abs(e.x - (960 - r)) < 1e-9 || Math.abs(e.y - (640 - r)) < 1e-9;
        expect(onEdge).toBe(true);
      }
    }
  });
});

describe('Enemies chase the player', () => {
  it('an enemy to the right moves left toward a still player', () => {
    const s = playingState();
    s.enemies = [enemyAt(780, 320)];
    moveEnemies(s);
    expect(s.enemies[0]!.x).toBeLessThan(780);
    expect(s.enemies[0]!.y).toBe(320);
  });

  it('moves exactly speed × dt per tick', () => {
    const s = playingState();
    s.enemies = [enemyAt(780, 320)];
    for (let t = 0; t < 60; t++) moveEnemies(s);
    expect(s.enemies[0]!.x).toBeCloseTo(780 - 90, 6);
  });
});

describe('Difficulty scaling', () => {
  it('wave 1 speed is 90', () => expect(enemySpeedForWave(1)).toBe(90));
  it('speed rises 15 per wave', () => expect(enemySpeedForWave(3)).toBe(120));
  it('speed is capped at 210', () => expect(enemySpeedForWave(20)).toBe(210));
});

describe('Clearing a wave early', () => {
  const S = 60;
  it('with no enemies at 5 s into a wave, 3 s remain', () => {
    const s = playingState();
    s.enemies = [];
    s.waveTicks = 5 * S;
    shortenClearedWave(s);
    expect(WAVE_DURATION_TICKS - s.waveTicks).toBe(3 * S);
  });

  it('with 2 s left the timer is unchanged', () => {
    const s = playingState();
    s.enemies = [];
    s.waveTicks = WAVE_DURATION_TICKS - 2 * S;
    shortenClearedWave(s);
    expect(s.waveTicks).toBe(WAVE_DURATION_TICKS - 2 * S);
  });

  it('with one enemy left the timer is unchanged', () => {
    const s = playingState();
    s.enemies = [enemyAt(100, 100)];
    s.waveTicks = 5 * S;
    shortenClearedWave(s);
    expect(s.waveTicks).toBe(5 * S);
  });

  it('calling it on later ticks never adds time back', () => {
    const s = playingState();
    s.enemies = [];
    s.waveTicks = 5 * S;
    shortenClearedWave(s);
    for (let t = 0; t < 100; t++) {
      advanceWave(s);
      const before = s.waveTicks;
      shortenClearedWave(s);
      expect(s.waveTicks).toBe(before);
    }
  });
});
