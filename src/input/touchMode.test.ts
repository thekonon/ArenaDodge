import { describe, expect, it } from 'vitest';
import { touchModeAfter } from './touchMode';

describe('touch mode', () => {
  it('a touch turns it on', () => {
    expect(touchModeAfter(false, { kind: 'touch' })).toBe(true);
  });
  it('a key press turns it off', () => {
    expect(touchModeAfter(true, { kind: 'key' })).toBe(false);
  });
  it('a real mouse movement turns it off, a tiny one does not', () => {
    expect(touchModeAfter(true, { kind: 'mouseMove', distance: 20 })).toBe(false);
    expect(touchModeAfter(true, { kind: 'mouseMove', distance: 1 })).toBe(true);
  });
  it('touching again turns it back on', () => {
    let on = touchModeAfter(true, { kind: 'key' });
    on = touchModeAfter(on, { kind: 'touch' });
    expect(on).toBe(true);
  });
});
