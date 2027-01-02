import { describe, expect, it } from 'vitest';
import type { ProgressStorage } from './progressStore';
import { AUTO_FIRE_KEY, loadAutoFire, loadSound, saveAutoFire, saveSound, SOUND_KEY } from './settingsStore';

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

describe('sound setting', () => {
  it('is 50 and not muted at first, and with damaged, blocked or missing storage', () => {
    const first = { volume: 50, muted: false };
    const s = memoryStorage();
    expect(loadSound(s)).toEqual(first);
    for (const bad of ['loud', '"loud"', '{"volume":"loud","muted":true}', '{"volume":900,"muted":false}', '{"volume":-5}', '{"volume":33.3}', '[]', 'null']) {
      s.setItem(SOUND_KEY, bad);
      expect(loadSound(s), bad).toEqual(first);
    }
    expect(loadSound(throwing)).toEqual(first);
    expect(loadSound(null)).toEqual(first);
    expect(() => saveSound(throwing, first)).not.toThrow();
    expect(() => saveSound(null, first)).not.toThrow();
  });

  it('remembers the volume under being muted', () => {
    const s = memoryStorage();
    saveSound(s, { volume: 30, muted: true });
    expect(loadSound(s)).toEqual({ volume: 30, muted: true });
  });
});
