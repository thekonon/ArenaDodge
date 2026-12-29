import { describe, expect, it } from 'vitest';
import type { ProgressStorage } from './progressStore';
import { AUTO_FIRE_KEY, loadAutoFire, saveAutoFire } from './settingsStore';

function memoryStorage(): ProgressStorage {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const throwing: ProgressStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('auto-fire setting', () => {
  it('is off by default', () => {
    expect(loadAutoFire(memoryStorage())).toBe(false);
  });

  it('remembers on and off', () => {
    const s = memoryStorage();
    saveAutoFire(s, true);
    expect(s.getItem(AUTO_FIRE_KEY)).toBe('1');
    expect(loadAutoFire(s)).toBe(true);
    saveAutoFire(s, false);
    expect(loadAutoFire(s)).toBe(false);
  });

  it('is off, and saving is quiet, with blocked or missing storage', () => {
    expect(loadAutoFire(throwing)).toBe(false);
    expect(() => saveAutoFire(throwing, true)).not.toThrow();
    expect(loadAutoFire(null)).toBe(false);
    expect(() => saveAutoFire(null, true)).not.toThrow();
  });
});
