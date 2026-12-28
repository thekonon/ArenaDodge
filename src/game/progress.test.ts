import { describe, expect, it } from 'vitest';
import { parseProgress } from './progress';

const DEFAULTS = { coins: 0, speedLevel: 0, fireLevel: 0 };

describe('Starting without saved progress', () => {
  it.each([undefined, null, 'hello', 42, [], {}])('gives the defaults for %j', (raw) => {
    expect(parseProgress(raw)).toEqual(DEFAULTS);
  });

  it.each([
    ['a level above 5', { coins: 10, speedLevel: 6, fireLevel: 0 }],
    ['a negative level', { coins: 10, speedLevel: 0, fireLevel: -1 }],
    ['a fractional level', { coins: 10, speedLevel: 2.5, fireLevel: 0 }],
    ['negative coins', { coins: -5, speedLevel: 0, fireLevel: 0 }],
    ['fractional coins', { coins: 1.5, speedLevel: 0, fireLevel: 0 }],
    ['a missing field', { coins: 10, speedLevel: 1 }],
    ['text instead of numbers', { coins: '10', speedLevel: 1, fireLevel: 1 }],
  ])('gives the defaults for %s', (_label, raw) => {
    expect(parseProgress(raw)).toEqual(DEFAULTS);
  });

  it('keeps valid progress, dropping unknown fields', () => {
    expect(parseProgress({ coins: 840, speedLevel: 5, fireLevel: 2, extra: true })).toEqual({
      coins: 840,
      speedLevel: 5,
      fireLevel: 2,
    });
  });
});
