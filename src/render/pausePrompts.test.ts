import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { groupPlayingState, input, playingState } from '../game/testUtils';
import type { GameState } from '../game/types';
import { playerLines, readyPrompt, spectatorNote } from './players';
import { prompts } from './prompts';
import { PLACEABLE_LABEL_Y, PROMPT_Y, RESET_Y, restoreRow, reviveRow, ROW_Y, shopPlaces, shopTapAction, UPGRADES_LABEL_Y } from './shopLayout';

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
    const { promptY, namesY, shift, lives } = shopPlaces(g);
    for (let y = lives!.reviveY! - 16; y <= lives!.reviveY! + 16; y++) expect(at(g, y)).toEqual({ buy9: true });
    expect(at(g, lives!.labelY)).toEqual({});
    expect(at(g, ROW_Y[7] + shift)).toEqual({ buy8: true });
    expect(at(g, promptY)).toEqual({ action: true });
    expect(at(g, namesY)).toEqual({});
    expect(at(group(false), PROMPT_Y)).toEqual({ action: true });
    const solo = playingState(1, 'divide');
    solo.paused = true;
    for (let y = 530; y < 640; y++) for (const s of [solo, group(false)]) expect(at(s, y)).not.toHaveProperty('buy9');
  });
});

describe('Restore lives row', () => {
  const paused = (lifeLevel: number, ...lives: number[]) => {
    const s = lives.length > 1 ? groupPlayingState(lives.length, 1, 'divide') : playingState(1, 'divide');
    s.paused = true;
    s.progress.lifeLevel = lifeLevel;
    lives.forEach((n, i) => (s.players[i]!.lives = n));
    return s;
  };

  it("shows the viewer's lives and the price for all missing ones, or why there is none", () => {
    expect(restoreRow(paused(3, 1), undefined)).toMatchObject({ key: '0', name: 'Restore lives', have: '1/4', effect: 'back to 4', price: '3000 coins', cost: 3000 });
    expect(restoreRow(paused(0, 1), undefined)).toMatchObject({ have: '1/1', price: 'none missing', cost: null });
    const g = paused(2, 1, 3, 1);
    g.players[2]!.out = true;
    addMember(g, 'Dee');
    expect([1, 2, 3, 4].map((you) => restoreRow(g, you).price)).toEqual(['2000 coins', 'none missing', 'not in the run', 'not in the run']);
  });

  it('a tap buys it, in every pause shop and nowhere else', () => {
    const s = paused(1, 1);
    s.progress.coins = 1000;
    step(s, input(shopTapAction(s, undefined, { x: 480, y: shopPlaces(s).lives!.restoreY })));
    expect([s.players[0]!.lives, s.progress.coins]).toEqual([2, 0]);
    for (const g of [playingState(1, 'divide'), groupPlayingState(2, 1, 'divide')]) {
      g.phase = 'shop';
      expect(shopPlaces(g).lives).toBeNull();
      for (let y = 0; y < 640; y++) expect(shopTapAction(g, 1, { x: 480, y })).not.toHaveProperty('buy0');
    }
  });

  it('every row takes the taps of its own 32 units from top to bottom, and nothing else shares them', () => {
    for (const s of [paused(3, 1), paused(3, 1, 1)]) {
      s.progress.cannons = [0];
      const { shift, lives, promptY, namesY } = shopPlaces(s);
      const rows: [number, string][] = [...ROW_Y.map((y, i): [number, string] => [y + shift, `buy${i + 1}`]), ...(lives!.reviveY ? [[lives!.reviveY, 'buy9'] as [number, string]] : []), [lives!.restoreY, 'buy0']];
      // At the side, away from the cannon hint.
      for (const [y, key] of rows) for (let d = -15; d <= 15; d++) expect(shopTapAction(s, 1, { x: 700, y: y + d })).toEqual({ [key]: true });
      for (let i = 1; i < rows.length; i++) expect(rows[i]![0] - rows[i - 1]![0]).toBeGreaterThanOrEqual(32);
      for (const y of [UPGRADES_LABEL_Y + shift, PLACEABLE_LABEL_Y + shift, lives!.labelY]) expect(shopTapAction(s, 1, { x: 480, y })).toEqual({});
      expect(shopTapAction(s, 1, { x: 200, y: 404 + shift })).toEqual({ layout: true });
      expect(promptY - 20).toBeGreaterThan(lives!.restoreY + 16);
      expect(namesY).toBeLessThan(634);
    }
  });
});

describe('Tapping in the pause shop', () => {
  it('rows buy, the prompt resumes, and the reset hint is nothing', () => {
    const s = playingState(1, 'divide');
    expect(shopTapAction(s, undefined, { x: 480, y: PROMPT_Y })).toEqual({});
    step(s, input({ pause: true }));
    expect(shopTapAction(s, undefined, { x: 480, y: ROW_Y[0] })).toEqual({ buy1: true });
    const { promptY, namesY } = shopPlaces(s);
    expect(shopTapAction(s, undefined, { x: 480, y: promptY })).toEqual({ action: true });
    for (const y of [RESET_Y, namesY]) expect(shopTapAction(s, undefined, { x: 480, y })).not.toHaveProperty('reset');
    for (let t = 0; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, input());
    step(s, input(shopTapAction(s, undefined, { x: 480, y: promptY })));
    expect(s.paused).toBe(false);
  });
});
