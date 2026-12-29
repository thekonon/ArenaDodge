import { describe, expect, it } from 'vitest';
import { playingState } from '../game/testUtils';
import { grenadeButtonCount, grenadeLabel } from './grenadeButton';

describe('touch Grenade button', () => {
  it('says how many grenades are left', () => {
    expect(grenadeLabel(2)).toBe('Grenade ×2');
  });

  it('shows only in touch mode, during a run, while you are in it and hold grenades', () => {
    const s = playingState();
    const me = s.players[0]!;
    me.grenades = 2;
    expect(grenadeButtonCount(true, s, me)).toBe(2);
    expect(grenadeButtonCount(false, s, me)).toBeNull();
    me.grenades = 0;
    expect(grenadeButtonCount(true, s, me)).toBeNull();
    me.grenades = 1;
    me.out = true;
    expect(grenadeButtonCount(true, s, me)).toBeNull();
    me.out = false;
    s.phase = 'shop';
    expect(grenadeButtonCount(true, s, me)).toBeNull();
    expect(grenadeButtonCount(true, undefined, null)).toBeNull();
  });
});
