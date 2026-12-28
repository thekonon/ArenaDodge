import { describe, expect, it } from 'vitest';
import { WAVE_DURATION_TICKS } from './constants';
import { advanceWave } from './enemies';
import { isWaveWarning, secondsUntilNextWave } from './hud';
import { playingState } from './testUtils';

describe('HUD next-wave countdown', () => {
  it('shows 15 at the start of a wave', () => {
    expect(secondsUntilNextWave(playingState())).toBe(15);
  });

  it('rounds up: 8 after 7.5 s', () => {
    const s = playingState();
    s.waveTicks = 450;
    expect(secondsUntilNextWave(s)).toBe(8);
  });

  it('shows 1 in the final second, never 0', () => {
    const s = playingState();
    s.waveTicks = 870;
    expect(secondsUntilNextWave(s)).toBe(1);
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    expect(secondsUntilNextWave(s)).toBe(1);
  });

  it('is in the warning colour with 3 s left', () => {
    const s = playingState();
    s.waveTicks = WAVE_DURATION_TICKS - 3 * 60;
    expect(secondsUntilNextWave(s)).toBe(3);
    expect(isWaveWarning(s)).toBe(true);
  });

  it('is in the normal colour with 4 s left', () => {
    const s = playingState();
    s.waveTicks = WAVE_DURATION_TICKS - 4 * 60;
    expect(secondsUntilNextWave(s)).toBe(4);
    expect(isWaveWarning(s)).toBe(false);
  });

  it('restarts at 15 when wave 3 begins', () => {
    const s = playingState();
    s.wave = 2;
    for (let t = 0; t < WAVE_DURATION_TICKS; t++) advanceWave(s);
    expect(s.wave).toBe(3);
    expect(secondsUntilNextWave(s)).toBe(15);
  });
});
