import { describe, expect, it } from 'vitest';
import { groupPlayingState, playingState } from '../game/testUtils';
import { turretButtonCount, turretLabel } from './turretButton';
import { wallButtonsShown } from './wallButtons';

describe('touch Turret button', () => {
  it('says how many turrets are held', () => {
    expect(turretLabel(2)).toBe('Turret ×2');
  });

  it('shows only in touch mode, during a run (not paused), while you are in it and hold turrets', () => {
    const s = playingState();
    const me = s.players[0]!;
    s.progress.turrets = 2;
    expect(turretButtonCount(true, s, me)).toBe(2);
    expect(turretButtonCount(false, s, me)).toBeNull();
    s.paused = true;
    expect(turretButtonCount(true, s, me)).toBeNull();
    s.paused = false;
    me.out = true;
    expect(turretButtonCount(true, s, me)).toBeNull();
    me.out = false;
    s.progress.turrets = 0;
    expect(turretButtonCount(true, s, me)).toBeNull();
    expect(turretButtonCount(true, undefined, null)).toBeNull();
  });

  it("in a group it counts the member's own turrets", () => {
    const s = groupPlayingState(2);
    s.players[1]!.turrets = 1;
    expect(turretButtonCount(true, s, s.players[0])).toBeNull();
    expect(turretButtonCount(true, s, s.players[1])).toBe(1);
  });
});

describe('touch Rotate and Cancel buttons', () => {
  it('show only in touch mode while you place a wall over the paused run', () => {
    const s = playingState();
    const me = s.players[0]!;
    s.paused = true;
    expect(wallButtonsShown(true, s, me)).toBeNull();
    me.placing = 'wall';
    expect(wallButtonsShown(true, s, me)).toBe(1);
    expect(wallButtonsShown(false, s, me)).toBeNull();
    s.paused = false;
    expect(wallButtonsShown(true, s, me)).toBeNull();
  });
});
