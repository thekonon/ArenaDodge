import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember } from '../game/group';
import { createInitialState } from '../game/state';
import { groupPlayingState, groupState } from '../game/testUtils';
import { playerLines, readyPrompt, slotColor, slotHue, spectatorNote, viewer } from './players';

describe('players on screen', () => {
  it('gives each slot its own colour', () => {
    expect(new Set([1, 2, 3, 4].map(slotHue)).size).toBe(4);
    expect(new Set([1, 2, 3, 4].map(slotColor)).size).toBe(4);
    expect(slotHue(1)).toBe(0);
    expect(slotColor(9)).toBe(slotColor(1));
  });

  it('finds whose screen it is', () => {
    const s = groupState(['Ana', 'Ben']);
    expect(viewer(s, 2)?.name).toBe('Ben');
    expect(viewer(s)?.name).toBe('Ana');
    expect(viewer(createInitialState(1))?.slot).toBe(1);
  });

  it('lists who is out and who is watching during a run', () => {
    const s = groupPlayingState(2);
    s.players[1]!.out = true;
    addMember(s, 'Cy');
    expect(playerLines(s, 3).map((l) => [l.name, l.status, l.you])).toEqual([
      ['Ana', '', false],
      ['Ben', 'out', false],
      ['Cy', 'watching', true],
    ]);
    expect(spectatorNote(s, 1)).toBeNull();
    expect(spectatorNote(s, 2)).toMatch(/out/);
    expect(spectatorNote(s, 3)).toMatch(/next run/);
  });

  it('shows ready marks and who we wait for in the shop', () => {
    const s = groupState(['Ana', 'Ben', 'Cy']);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    s.players[0]!.ready = true;
    expect(playerLines(s, 1).map((l) => l.status)).toEqual(['ready', '', '']);
    expect(readyPrompt(s, 1)).toBe('Ready · waiting for 2 players');
    expect(readyPrompt(s, 2)).toBe('Press Space when ready');
  });

  it('names those who went a moment ago as away', () => {
    const s = groupState(['Ana']);
    expect(playerLines(s, 1)).toHaveLength(1);
    s.awayNames = ['Ben', 'Cy'];
    expect(playerLines(s, 1).slice(1)).toEqual([{ name: 'Ben', slot: 0, level: '', you: false, status: 'away' }, { name: 'Cy', slot: 0, level: '', you: false, status: 'away' }]);
  });
});
