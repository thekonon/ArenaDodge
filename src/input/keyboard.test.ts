import { describe, expect, it } from 'vitest';
import { createKeyboard, isTypingTarget } from './keyboard';

function key(type: 'keydown' | 'keyup', code: string): Event {
  const e = new Event(type, { cancelable: true });
  Object.defineProperties(e, { code: { value: code }, repeat: { value: false } });
  return e;
}

describe('keyboard', () => {
  it('knows which targets are for typing', () => {
    expect(isTypingTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'button' } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'CANVAS' } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  it('plays keys pressed on the page', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    const down = key('keydown', 'Space');
    page.dispatchEvent(down);
    const input = keyboard.consume();
    expect(input.action).toBe(true);
    expect(input.fire).toBe(true);
    expect(down.defaultPrevented).toBe(true);
  });

  it('ignores keys typed into a text field, so a space in a name starts nothing', () => {
    const field = Object.assign(new EventTarget(), { tagName: 'INPUT' });
    const keyboard = createKeyboard(field as unknown as Window);
    const down = key('keydown', 'Space');
    field.dispatchEvent(down);
    field.dispatchEvent(key('keydown', 'KeyD'));
    const input = keyboard.consume();
    expect(input.action).toBe(false);
    expect(input.fire).toBe(false);
    expect(input.right).toBe(false);
    expect(down.defaultPrevented).toBe(false);
  });
});
