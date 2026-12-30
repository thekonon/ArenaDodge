import { describe, expect, it } from 'vitest';
import { inputAim } from '../game/maps';
import { step } from '../game/step';
import { input, member, playingState } from '../game/testUtils';
import { grenadeButtonCount } from './grenadeButton';
import { laserButtonCount } from './laserButton';
import { pauseButtonShown } from './pauseButton';

describe('Touch while paused', () => {
  it('the Pause button shows during a touch run only, not while paused, not for keyboard players', () => {
    const s = playingState(1, 'divide');
    expect(pauseButtonShown(true, s)).toBe(1);
    expect(pauseButtonShown(false, s)).toBeNull();
    expect(pauseButtonShown(true, { phase: 'shop', paused: false })).toBeNull();
    expect(pauseButtonShown(true, { phase: 'start', paused: false })).toBeNull();
    expect(pauseButtonShown(true, undefined)).toBeNull();
    step(s, input({ pause: true }));
    expect(pauseButtonShown(true, s)).toBeNull();
  });

  it('the Grenade and Laser buttons hide while paused', () => {
    const s = playingState(1, 'divide');
    const m = member(s, 0);
    m.grenades = 2;
    m.lasers = 1;
    expect(grenadeButtonCount(true, s, m)).toBe(2);
    expect(laserButtonCount(true, s, m)).toBe(1);
    step(s, input({ pause: true }));
    expect(grenadeButtonCount(true, s, m)).toBeNull();
    expect(laserButtonCount(true, s, m)).toBeNull();
  });

  it('the aim stays in screen units in the pause shop, for the layout drag', () => {
    const s = playingState(1, 'divide');
    const m = member(s, 0);
    expect(inputAim(s, m, { x: 100, y: 200 })).not.toEqual({ x: 100, y: 200 });
    step(s, input({ pause: true }));
    expect(inputAim(s, m, { x: 100, y: 200 })).toEqual({ x: 100, y: 200 });
  });
});
