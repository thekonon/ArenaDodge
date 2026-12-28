import { describe, expect, it } from 'vitest';
import { loadProgress, PROGRESS_KEY, saveProgress, type ProgressStorage } from './progressStore';

function memoryStorage(): ProgressStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const throwingStorage: ProgressStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('SecurityError');
  },
};

const DEFAULTS = { coins: 0, speedLevel: 0, fireLevel: 0 };

describe('Progress is saved in the browser', () => {
  it('save then load round-trips', () => {
    const storage = memoryStorage();
    expect(saveProgress(storage, { coins: 390, speedLevel: 1, fireLevel: 2 })).toBe(true);
    expect(loadProgress(storage)).toEqual({ coins: 390, speedLevel: 1, fireLevel: 2 });
  });
});

describe('Starting without saved progress', () => {
  it('a first visit loads the defaults', () => {
    expect(loadProgress(memoryStorage())).toEqual(DEFAULTS);
  });

  it('corrupt JSON loads the defaults', () => {
    const storage = memoryStorage();
    storage.data.set(PROGRESS_KEY, '{not json');
    expect(loadProgress(storage)).toEqual(DEFAULTS);
  });

  it('invalid values load the defaults', () => {
    const storage = memoryStorage();
    storage.data.set(PROGRESS_KEY, JSON.stringify({ coins: 10, speedLevel: 9, fireLevel: 0 }));
    expect(loadProgress(storage)).toEqual(DEFAULTS);
  });
});

describe('Playing when saving is not possible', () => {
  it('blocked storage loads the defaults and saving does not throw', () => {
    expect(loadProgress(throwingStorage)).toEqual(DEFAULTS);
    expect(() => saveProgress(throwingStorage, { coins: 5, speedLevel: 0, fireLevel: 0 })).not.toThrow();
    expect(saveProgress(throwingStorage, { coins: 5, speedLevel: 0, fireLevel: 0 })).toBe(false);
  });

  it('no storage at all behaves the same way', () => {
    expect(loadProgress(null)).toEqual(DEFAULTS);
    expect(saveProgress(null, DEFAULTS)).toBe(false);
  });
});
