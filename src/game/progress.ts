import { PIERCE_MAX_LEVEL, SIDE_GUN_ANGLE_STEP, UPGRADE_MAX_LEVEL } from './constants';
import { DEFAULT_PROGRESS } from './state';
import type { Progress } from './types';

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isSideAngle(value: unknown): value is number {
  return isIntIn(value, SIDE_GUN_ANGLE_STEP, 360 - SIDE_GUN_ANGLE_STEP) && (value as number) % SIDE_GUN_ANGLE_STEP === 0;
}

/**
 * Turns saved data into valid progress, or the defaults if anything about it is wrong.
 * Fields added after the first save format (Piercing, Side Gun) may be missing: older saves then
 * keep their coins and levels and get the defaults for the new fields. Present but invalid still
 * counts as a bad save.
 */
export function parseProgress(raw: unknown): Progress {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_PROGRESS };
  const r = raw as Record<string, unknown>;
  const pierceLevel = r.pierceLevel ?? DEFAULT_PROGRESS.pierceLevel;
  const sideGun = r.sideGun ?? DEFAULT_PROGRESS.sideGun;
  const sideAngle = r.sideAngle ?? DEFAULT_PROGRESS.sideAngle;
  const valid =
    isIntIn(r.coins, 0, Number.MAX_SAFE_INTEGER) &&
    isIntIn(r.speedLevel, 0, UPGRADE_MAX_LEVEL) &&
    isIntIn(r.fireLevel, 0, UPGRADE_MAX_LEVEL) &&
    isIntIn(pierceLevel, 0, PIERCE_MAX_LEVEL) &&
    typeof sideGun === 'boolean' &&
    isSideAngle(sideAngle);
  if (!valid) return { ...DEFAULT_PROGRESS };
  return {
    coins: r.coins as number,
    speedLevel: r.speedLevel as number,
    fireLevel: r.fireLevel as number,
    pierceLevel: pierceLevel as number,
    sideGun: sideGun as boolean,
    sideAngle: sideAngle as number,
  };
}
