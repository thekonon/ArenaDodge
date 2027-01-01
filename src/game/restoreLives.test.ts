import { describe, expect, it } from 'vitest';
import { addMember } from './group';
import { endRun } from './shop';
import { step } from './step';
import { groupPlayingState, input, member, playingState } from './testUtils';
import type { GameState } from './types';

/** A paused run with these lives, one player for each. */
function paused(coins: number, lifeLevel: number, ...lives: number[]): GameState {
  const s = lives.length > 1 ? groupPlayingState(lives.length) : playingState();
  s.enemies = [];
  step(s, [input({ pause: true })]);
  Object.assign(s.progress, { coins, lifeLevel });
  lives.forEach((n, i) => (member(s, i).lives = n));
  return s;
}
/** One tick in which the players at these places press 0. */
const press = (s: GameState, ...who: number[]) => step(s, s.players.map((_, i) => input({ buy0: who.includes(i) })));
const now = (s: GameState) => [...s.players.map((m) => m.lives), s.progress.coins];

describe('Restoring lives in the pause shop', () => {
  it('gives back all missing lives for 1,000 coins each, and leaves the counts toward the next life', () => {
    const s = paused(3_500, 3, 1);
    Object.assign(member(s, 0), { killsTowardLife: 63, wavesTowardLife: 2 });
    const { progressRevision } = s;
    press(s, 0);
    expect(now(s)).toEqual([4, 500]);
    expect(s.paused).toBe(true);
    expect(s.progressRevision).toBeGreaterThan(progressRevision);
    expect(member(s, 0)).toMatchObject({ killsTowardLife: 63, wavesTowardLife: 2 });
  });

  it('changes nothing with too few coins for all of them, or with none missing', () => {
    const poor = paused(2_999, 3, 1);
    press(poor, 0);
    expect(now(poor)).toEqual([1, 2_999]);
    const full = paused(5_000, 1, 2);
    press(full, 0);
    expect(now(full)).toEqual([2, 5_000]);
  });

  it('can be bought again in the next pause', () => {
    const s = paused(5_000, 1, 1);
    press(s, 0);
    member(s, 0).lives = 1;
    press(s, 0);
    expect(now(s)).toEqual([2, 3_000]);
  });

  it("restores only the lives of who pressed, from the group's wallet", () => {
    const s = paused(5_000, 2, 1, 2);
    press(s, 0);
    expect(now(s)).toEqual([3, 2, 3_000]);
  });

  it('two at once with coins for one: one of them pays and gets them', () => {
    const s = paused(1_500, 1, 1, 1);
    press(s, 0, 1);
    expect(now(s)).toEqual([2, 1, 500]);
  });

  it('does nothing for who is out or watching', () => {
    const s = paused(50_000, 2, 1, 3);
    Object.assign(member(s, 1), { out: true, lives: 0 });
    addMember(s, 'Dee');
    const before = now(s);
    press(s, 1, 2);
    expect(now(s)).toEqual(before);
    expect(member(s, 1).out).toBe(true);
  });

  it('does nothing after a run or while playing', () => {
    const s = playingState();
    Object.assign(s.progress, { coins: 9_000, lifeLevel: 2 });
    s.enemies = [];
    member(s, 0).lives = 1;
    press(s, 0);
    expect(now(s)).toEqual([1, 9_000]);
    endRun(s);
    const { coins } = s.progress;
    press(s, 0);
    expect(now(s)).toEqual([1, coins]);
  });
});
