import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { step } from '../game/step';
import { groupPlayingState, input, playingState } from '../game/testUtils';
import { playerLines, readyPrompt, spectatorNote } from './players';
import { prompts } from './prompts';
import { PROMPT_Y, RESET_Y, ROW_Y, shopTapAction } from './shopLayout';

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

  it('no watching note over the pause shop', () => {
    const g = groupPlayingState(2, 1, 'divide');
    g.players[0]!.out = true;
    expect(spectatorNote(g, 1)).not.toBeNull();
    g.paused = true;
    expect(spectatorNote(g, 1)).toBeNull();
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
