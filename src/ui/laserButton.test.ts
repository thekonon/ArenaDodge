import { describe, expect, it } from 'vitest';
import { playingState } from '../game/testUtils';
import { laserButtonCount, laserLabel } from './laserButton';

describe('touch Laser button', () => {
  it('is labelled Laser', () => {
    expect(laserLabel()).toBe('Laser');
  });

  it('shows only in touch mode, during a run, while you are in it and hold a laser', () => {
    const s = playingState();
    const me = s.players[0]!;
    me.lasers = 1;
    expect(laserButtonCount(true, s, me)).toBe(1);
    expect(laserButtonCount(false, s, me)).toBeNull();
    me.lasers = 0;
    expect(laserButtonCount(true, s, me)).toBeNull();
    me.lasers = 1;
    me.out = true;
    expect(laserButtonCount(true, s, me)).toBeNull();
    me.out = false;
    s.phase = 'shop';
    expect(laserButtonCount(true, s, me)).toBeNull();
    expect(laserButtonCount(true, undefined, null)).toBeNull();
  });
});
