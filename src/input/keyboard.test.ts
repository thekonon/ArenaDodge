import { describe, expect, it } from 'vitest';
import { createKeyboard, isTypingTarget } from './keyboard';

function key(type: 'keydown' | 'keyup', code: string, repeat = false): Event {
  const e = new Event(type, { cancelable: true });
  Object.defineProperties(e, { code: { value: code }, repeat: { value: repeat } });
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

  it('P is one pause press, however long it is held', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    page.dispatchEvent(key('keydown', 'KeyP'));
    expect(keyboard.consume().pause).toBe(true);
    page.dispatchEvent(key('keydown', 'KeyP', true));
    expect(keyboard.consume().pause).toBe(false);
  });

  it('E is one press for a shop, and no part of the input', () => {
    const page = new EventTarget();
    const keyboard = createKeyboard(page as never);
    const before = JSON.stringify(keyboard.consume());
    page.dispatchEvent(key('keydown', 'KeyE'));
    page.dispatchEvent(key('keydown', 'KeyE', true));
    expect([keyboard.takeShop(), keyboard.takeShop(), keyboard.takeInventory()]).toEqual([true, false, false]);
    expect(JSON.stringify(keyboard.consume())).toBe(before);
  });

  it('B is one press for the inventory, and no part of the input', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    page.dispatchEvent(key('keydown', 'KeyB'));
    page.dispatchEvent(key('keydown', 'KeyB', true));
    expect(Object.values(keyboard.consume()).some((v) => v === true)).toBe(false);
    expect(keyboard.takeInventory()).toBe(true);
    expect(keyboard.takeInventory()).toBe(false);
  });

  it.each([
    ['Digit3', ['buy3', 'turret']],
    ['Digit6', ['buy6']],
    ['Digit7', ['buy7']],
    ['Digit8', ['buy8']],
    ['Digit9', ['buy9']],
    ['Numpad9', ['buy9']],
    ['Digit0', ['buy0']],
    ['Numpad0', ['buy0']],
    ['KeyR', ['reset', 'rotate']],
    ['KeyM', ['mapMenu']],
    ['KeyT', ['teleport']],
  ] as const)('%s is one press of %j', (code, flags) => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    page.dispatchEvent(key('keydown', code));
    const first = keyboard.consume();
    for (const flag of flags) expect(first[flag]).toBe(true);
    page.dispatchEvent(key('keydown', code, true));
    const held = keyboard.consume();
    for (const flag of flags) expect(held[flag]).toBe(false);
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

  it('key 1 is one press of both buy1 and grenade, however long it is held', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    page.dispatchEvent(key('keydown', 'Digit1'));
    expect(keyboard.consume()).toMatchObject({ buy1: true, grenade: true });
    // Held: the browser repeats the key, which counts for nothing.
    page.dispatchEvent(key('keydown', 'Digit1', true));
    expect(keyboard.consume()).toMatchObject({ buy1: false, grenade: false });
    page.dispatchEvent(key('keyup', 'Digit1'));
    page.dispatchEvent(key('keydown', 'Numpad1'));
    expect(keyboard.consume().grenade).toBe(true);
  });

  it('key 2 is one press of both buy2 and laser, however long it is held', () => {
    const page = Object.assign(new EventTarget(), { tagName: 'BODY' });
    const keyboard = createKeyboard(page as unknown as Window);
    page.dispatchEvent(key('keydown', 'Digit2'));
    expect(keyboard.consume()).toMatchObject({ buy2: true, laser: true, buy1: false, grenade: false });
    page.dispatchEvent(key('keydown', 'Digit2', true));
    expect(keyboard.consume()).toMatchObject({ buy2: false, laser: false });
    page.dispatchEvent(key('keyup', 'Digit2'));
    page.dispatchEvent(key('keydown', 'Numpad2'));
    expect(keyboard.consume().laser).toBe(true);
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
