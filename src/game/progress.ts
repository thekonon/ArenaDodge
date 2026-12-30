import { CANNON_ANGLE_STEP, CANNON_MAX, CANNON_SPEED_MAX_LEVEL, LIFE_MAX_LEVEL, PIERCE_MAX_LEVEL, TURRET_MAX_HELD, UPGRADE_MAX_LEVEL } from './constants';
import { DEFAULT_PROGRESS } from './state';
import type { Progress } from './types';

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/** A cannon angle: a multiple of 15 from 15 to 345 (0 would be the main gun). */
export function isCannonAngle(value: unknown): value is number {
  return isIntIn(value, CANNON_ANGLE_STEP, 360 - CANNON_ANGLE_STEP) && (value as number) % CANNON_ANGLE_STEP === 0;
}

/**
 * The saved cannon list, or null if the save is invalid. Saves from before cannons existed may hold
 * the old Side Gun fields instead: an owned Side Gun becomes cannon 1 at its angle.
 */
function parseCannons(r: Record<string, unknown>): number[] | null {
  if (r.cannons !== undefined) {
    const list = r.cannons;
    if (!Array.isArray(list) || list.length > CANNON_MAX || !list.every(isCannonAngle)) return null;
    return [...list];
  }
  if (r.sideGun !== undefined && typeof r.sideGun !== 'boolean') return null;
  if (r.sideAngle !== undefined && !isCannonAngle(r.sideAngle)) return null;
  return r.sideGun === true ? [(r.sideAngle as number | undefined) ?? 180] : [];
}

/**
 * Turns saved data into valid progress, or the defaults if anything about it is wrong.
 * Fields added after the first save format may be missing: older saves keep their coins and levels
 * and get the defaults (or the converted Side Gun) for the rest. Present but invalid is a bad save.
 */
export function parseProgress(raw: unknown): Progress {
  const defaults = (): Progress => ({ ...DEFAULT_PROGRESS, cannons: [] });
  if (typeof raw !== 'object' || raw === null) return defaults();
  const r = raw as Record<string, unknown>;
  const pierceLevel = r.pierceLevel ?? DEFAULT_PROGRESS.pierceLevel;
  const cannonSpeedLevel = r.cannonSpeedLevel ?? DEFAULT_PROGRESS.cannonSpeedLevel;
  const turrets = r.turrets ?? DEFAULT_PROGRESS.turrets;
  const lifeLevel = r.lifeLevel ?? DEFAULT_PROGRESS.lifeLevel;
  const cannons = parseCannons(r);
  const valid =
    isIntIn(r.coins, 0, Number.MAX_SAFE_INTEGER) &&
    isIntIn(r.speedLevel, 0, UPGRADE_MAX_LEVEL) &&
    isIntIn(r.fireLevel, 0, UPGRADE_MAX_LEVEL) &&
    isIntIn(pierceLevel, 0, PIERCE_MAX_LEVEL) &&
    isIntIn(cannonSpeedLevel, 0, CANNON_SPEED_MAX_LEVEL) &&
    isIntIn(turrets, 0, TURRET_MAX_HELD) &&
    isIntIn(lifeLevel, 0, LIFE_MAX_LEVEL) &&
    cannons !== null;
  if (!valid) return defaults();
  return {
    coins: r.coins as number,
    speedLevel: r.speedLevel as number,
    fireLevel: r.fireLevel as number,
    pierceLevel: pierceLevel as number,
    cannonSpeedLevel: cannonSpeedLevel as number,
    cannons: cannons!,
    turrets: turrets as number,
    lifeLevel: lifeLevel as number,
  };
}
