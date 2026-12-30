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
  it('a save with no Piercing, Side Gun or cannon fields keeps its coins and levels', () => {
    expect(parseProgress({ coins: 900, speedLevel: 2, fireLevel: 0 })).toEqual(
      progressOf({ coins: 900, speedLevel: 2, fireLevel: 0, pierceLevel: 0, cannons: [] }),
    );
  });

  it('an owned Side Gun becomes cannon 1 at its saved angle', () => {
    expect(parseProgress({ coins: 5, speedLevel: 0, fireLevel: 0, sideGun: true, sideAngle: 90 }).cannons).toEqual([90]);
  });

  it('an unowned Side Gun gives no cannons', () => {
    expect(parseProgress({ coins: 5, speedLevel: 0, fireLevel: 0, sideGun: false, sideAngle: 180 }).cannons).toEqual([]);
  });

  it('the parsed result drops the old Side Gun fields', () => {
    const p = parseProgress({ coins: 5, speedLevel: 0, fireLevel: 0, sideGun: true, sideAngle: 90 });
    expect(Object.keys(p).sort()).toEqual(['cannonSpeedLevel', 'cannons', 'coins', 'fireLevel', 'lifeLevel', 'pierceLevel', 'speedLevel', 'turrets']);
  });

  it('keeps a full valid save with a cannon list', () => {
    const full = { coins: 50, speedLevel: 1, fireLevel: 3, pierceLevel: 3, cannonSpeedLevel: 4, cannons: [180, 90, 15, 345], turrets: 2, lifeLevel: 3 };
    expect(parseProgress(full)).toEqual(full);
  });

  it('a save from before Extra Life is at level 0; an invalid level is a bad save', () => {
    expect(parseProgress({ coins: 50, speedLevel: 1, fireLevel: 0 }).lifeLevel).toBe(0);
    for (const lifeLevel of [4, -1, 1.5, '2']) expect(parseProgress({ coins: 50, speedLevel: 1, fireLevel: 0, lifeLevel })).toEqual({ ...DEFAULT_PROGRESS, cannons: [] });
  });

  it('a save from before turrets holds none', () => {
    expect(parseProgress({ coins: 50, speedLevel: 1, fireLevel: 0 }).turrets).toBe(0);
  });

  it('a save from before Cannon Speed keeps its cannons at Cannon Speed level 0', () => {
    expect(parseProgress({ coins: 900, speedLevel: 2, fireLevel: 0, pierceLevel: 1, cannons: [180, 90] })).toEqual(
      progressOf({ coins: 900, speedLevel: 2, pierceLevel: 1, cannons: [180, 90], cannonSpeedLevel: 0 }),
    );
  });

  it.each([
    ['Cannon Speed above 4', { cannonSpeedLevel: 5 }],
    ['negative Cannon Speed', { cannonSpeedLevel: -1 }],
    ['fractional Cannon Speed', { cannonSpeedLevel: 1.5 }],
    ['Cannon Speed as text', { cannonSpeedLevel: '2' }],
    ['Piercing above 3', { pierceLevel: 4 }],
    ['5 cannons', { cannons: [15, 30, 45, 60, 75] }],
    ['a cannon at 0°', { cannons: [0] }],
    ['a cannon at 360°', { cannons: [360] }],
    ['a cannon not on a 15° step', { cannons: [20] }],
    ['cannons not a list', { cannons: 90 }],
    ['old Side Gun as text', { sideGun: 'yes' }],
    ['old Side Gun angle invalid', { sideGun: true, sideAngle: 0 }],
    ['3 turrets', { turrets: 3 }],
    ['negative turrets', { turrets: -1 }],
    ['turrets as text', { turrets: '1' }],
  ])('invalid data gives the defaults: %s', (_label, extra) => {
    expect(parseProgress({ coins: 900, speedLevel: 2, fireLevel: 0, ...extra })).toEqual(DEFAULTS);
  });
});
