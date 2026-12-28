import { describe, expect, it } from 'vitest';
import { parseProgress } from './progress';
import { DEFAULT_PROGRESS } from './state';
import { progressOf } from './testUtils';

const DEFAULTS = DEFAULT_PROGRESS;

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
    expect(parseProgress({ coins: 840, speedLevel: 5, fireLevel: 2, extra: true })).toEqual(
      progressOf({ coins: 840, speedLevel: 5, fireLevel: 2 }),
    );
  });
});

describe('Loading older saves', () => {
  it('a save without Piercing or Side Gun fields keeps its coins and levels', () => {
    expect(parseProgress({ coins: 900, speedLevel: 2, fireLevel: 0 })).toEqual(
      progressOf({ coins: 900, speedLevel: 2, fireLevel: 0, pierceLevel: 0, sideGun: false, sideAngle: 180 }),
    );
  });

  it('keeps a full valid save with the new fields', () => {
    const full = { coins: 50, speedLevel: 1, fireLevel: 3, pierceLevel: 3, sideGun: true, sideAngle: 90 };
    expect(parseProgress(full)).toEqual(full);
  });

  it.each([
    ['Piercing above 3', { pierceLevel: 4 }],
    ['angle 0', { sideAngle: 0 }],
    ['angle 360', { sideAngle: 360 }],
    ['angle not a multiple of 15', { sideAngle: 20 }],
    ['Side Gun as text', { sideGun: 'yes' }],
  ])('a present but invalid new field gives the defaults: %s', (_label, extra) => {
    expect(parseProgress({ coins: 900, speedLevel: 2, fireLevel: 0, ...extra })).toEqual(DEFAULTS);
  });
});
