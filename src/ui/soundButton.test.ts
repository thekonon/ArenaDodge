import { describe, expect, it } from 'vitest';
import { createKeyboard } from '../input/keyboard';
import { movedTo, soundButtonShown, soundLabel, toggled } from './soundButton';

describe('the volume', () => {
  it('is told by the button', () => {
    expect(soundLabel({ volume: 50, muted: false })).toBe('Sound: 50%');
    expect(soundLabel({ volume: 0, muted: false })).toBe('Sound: off');
    expect(soundLabel({ volume: 80, muted: true })).toBe('Sound: off');
  });

  it('comes back after muting, or is 50 if it was 0', () => {
    const muted = toggled({ volume: 80, muted: false });
    expect(soundLabel(muted)).toBe('Sound: off');
    expect(toggled(muted)).toEqual({ volume: 80, muted: false });
    expect(toggled({ volume: 0, muted: false })).toEqual({ volume: 50, muted: false });
  });

  it('above 0 unmutes', () => {
    expect(movedTo({ volume: 80, muted: true }, 20)).toEqual({ volume: 20, muted: false });
    expect(soundLabel(movedTo({ volume: 80, muted: false }, 0))).toBe('Sound: off');
  });
});

describe('the button', () => {
  const me = { layoutOpen: false, mapMenuOpen: false, placing: null };
  it('is there on the start screen, in the shop and its pause, and with an adventure\'s menu and ends', () => {
    expect(soundButtonShown({ phase: 'start', paused: false }, me, null)).toBe(true);
    expect(soundButtonShown({ phase: 'shop', paused: false }, me, null)).toBe(true);
    expect(soundButtonShown({ phase: 'playing', paused: true }, me, null)).toBe(true);
    expect(soundButtonShown({ phase: 'playing', paused: false }, me, 'menu')).toBe(true);
    expect(soundButtonShown({ phase: 'lost', paused: false }, me, 'choice')).toBe(true);
    expect(soundButtonShown({ phase: 'complete', paused: false }, me, 'complete')).toBe(true);
  });

  it('is not there during play, under popups and before there is a game', () => {
    expect(soundButtonShown({ phase: 'playing', paused: false }, me, null)).toBe(false);
    expect(soundButtonShown({ phase: 'shop', paused: false }, { ...me, layoutOpen: true }, null)).toBe(false);
    expect(soundButtonShown({ phase: 'shop', paused: false }, { ...me, mapMenuOpen: true }, null)).toBe(false);
    expect(soundButtonShown({ phase: 'playing', paused: true }, { ...me, placing: 'wall' }, null)).toBe(false);
    expect(soundButtonShown(undefined, undefined, null)).toBe(false);
  });
});

describe('N', () => {
  const press = (page: EventTarget, code: string) => page.dispatchEvent(Object.assign(new Event('keydown'), { code, repeat: false }));
  it('is one press, and no part of the input', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    const before = JSON.stringify(keyboard.consume());
    press(page, 'KeyN');
    expect(JSON.stringify(keyboard.consume())).toBe(before);
    expect([keyboard.takeMute(), keyboard.takeMute()]).toEqual([true, false]);
  });

  it('typing "Nina" in a text field mutes nothing', () => {
    const field = Object.assign(new EventTarget(), { tagName: 'INPUT' });
    const keyboard = createKeyboard(field as unknown as Window);
    for (const code of ['KeyN', 'KeyI', 'KeyN', 'KeyA']) press(field, code);
    expect(keyboard.takeMute()).toBe(false);
  });
});
