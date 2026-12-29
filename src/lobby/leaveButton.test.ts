import { describe, expect, it } from 'vitest';
import { createInitialState } from '../game/state';
import { groupPlayingState, groupState } from '../game/testUtils';
import { canLeave } from './leaveButton';

describe('canLeave', () => {
  it('is offered in the group shop', () => {
    expect(canLeave(true, groupState(['Ana', 'Ben']), 2)).toBe(true);
  });

  it('is not offered while your cannon layout popup is open', () => {
    const s = groupState(['Ana', 'Ben']);
    s.players[1]!.layoutOpen = true;
    expect(canLeave(true, s, 2)).toBe(false);
    // Another member's popup doesn't matter.
    expect(canLeave(true, s, 1)).toBe(true);
  });

  it('is not offered during a run', () => {
    expect(canLeave(true, groupPlayingState(2), 1)).toBe(false);
  });

  it('is not offered in solo, even in the shop', () => {
    const solo = createInitialState(1);
    solo.phase = 'shop';
    expect(canLeave(false, solo, undefined)).toBe(false);
  });

  it('is not offered before the first snapshot arrives', () => {
    expect(canLeave(true, null, 1)).toBe(false);
  });
});
