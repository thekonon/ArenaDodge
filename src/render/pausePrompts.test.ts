import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { groupPlayingState, input, playingState } from '../game/testUtils';
import type { GameState } from '../game/types';
import { playerLines, readyPrompt, spectatorNote } from './players';
import { prompts } from './prompts';
import { promptLines, PROMPT_Y, RESET_Y, REVIVE_ROW_Y, reviveRow, ROW_Y, shopTapAction, TEAM_LABEL_Y } from './shopLayout';

describe('Pause shop wording', () => {
  it('keys: resume with P or Space; touch: tap to resume; groups get ready', () => {
    expect(prompts(false).resume).toBe('Press P or Space to resume');
    expect(prompts(false).resumeReady).toBe('Press P or Space when ready');
    expect(prompts(true).resume).toBe('Tap here to resume');
    expect(prompts(true, true).resume).toBe('Tap here to resume');
    expect(prompts(true).resumeReady).toBe('Tap here when ready');
    expect(prompts(false).help).toContain('Pause and shop: P');
  });

  it("a group's pause shop asks to get ready, then says it is resuming", () => {
    const g = groupPlayingState(2, 1, 'divide');
    step(g, [input({ pause: true }), input()]);
    expect(readyPrompt(g, 1)).toBe('Press P or Space when ready');
    expect(readyPrompt(g, 1, true)).toBe('Tap here when ready');
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(g, [input(), input()]);
    step(g, [input({ pause: true }), input()]);
    expect(readyPrompt(g, 1)).toBe('Ready · waiting for 1 player');
    expect(playerLines(g, 1).map((l) => l.status)).toEqual(['ready', '']);
    g.players[1]!.ready = true;
    expect(readyPrompt(g, 1)).toBe('Resuming…');
  });

  it('the prompt counts only players in the run, and tells the others they are not awaited', () => {
    const g = groupPlayingState(3, 1, 'divide');
    g.players[2]!.out = true;
    addMember(g, 'Dee');
    g.paused = true;
    g.shopTicks = SHOP_INPUT_GUARD_TICKS;
    g.players[0]!.ready = true;
    expect(readyPrompt(g, 1)).toBe('Ready · waiting for 1 player');
    expect(readyPrompt(g, 2)).toBe('Press P or Space when ready');
    expect(readyPrompt(g, 3)).toBe('Waiting for the players in the run');
    expect(readyPrompt(g, 4, true)).toBe('Waiting for the players in the run');
    expect(playerLines(g, 1).map((l) => l.status)).toEqual(['ready', '', 'out', 'watching']);
  });

  it('no watching note over the pause shop', () => {
    const g = groupPlayingState(2, 1, 'divide');
    g.players[0]!.out = true;
    expect(spectatorNote(g, 1)).not.toBeNull();
    g.paused = true;
    expect(spectatorNote(g, 1)).toBeNull();
  });
});

describe('Revive row', () => {
  const group = (paused: boolean) => {
    const g = groupPlayingState(3, 1, 'divide');
    g.paused = paused;
    if (!paused) g.phase = 'shop';
    return g;
  };

  it('names the longest-out player and the price, or says nobody is out', () => {
    const g = group(true);
    expect(reviveRow(g)).toMatchObject({ key: '9', name: 'Revive', have: '0 out', price: 'nobody is out', cost: null });
    Object.assign(g.players[1]!, { out: true, outTick: 9 });
    Object.assign(g.players[2]!, { out: true, outTick: 4 });
    expect(reviveRow(g)).toMatchObject({ name: 'Revive Cy', have: '2 out', price: '10000 coins', cost: 10_000 });
  });

  it("a tap buys it only in a group's pause shop, and no tap areas overlap there", () => {
    const at = (s: GameState, y: number) => shopTapAction(s, 1, { x: 480, y });
    const g = group(true);
    const { promptY, namesY } = promptLines(g);
    for (let y = REVIVE_ROW_Y - 16; y <= REVIVE_ROW_Y + 16; y++) expect(at(g, y)).toEqual({ buy9: true });
    expect(at(g, TEAM_LABEL_Y)).toEqual({});
    expect(at(g, ROW_Y[7])).toEqual({ buy8: true });
    expect(at(g, promptY)).toEqual({ action: true });
    expect(at(g, namesY)).toEqual({});
    expect(at(group(false), PROMPT_Y)).toEqual({ action: true });
    const solo = playingState(1, 'divide');
    solo.paused = true;
    for (let y = 530; y < 640; y++) for (const s of [solo, group(false)]) expect(at(s, y)).not.toHaveProperty('buy9');
  });
});

describe('Tapping in the pause shop', () => {
  it('rows buy, the prompt resumes, and the reset hint is nothing', () => {
    const s = playingState(1, 'divide');
    expect(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })).toEqual({});
    step(s, input({ pause: true }));
    expect(shopTapAction(s, undefined, { x: 480, y: ROW_Y[0] })).toEqual({ buy1: true });
    expect(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })).toEqual({ action: true });
    expect(shopTapAction(s, undefined, { x: 480, y: RESET_Y })).toEqual({});
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, input());
    step(s, input(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })));
    expect(s.paused).toBe(false);
  });
});
