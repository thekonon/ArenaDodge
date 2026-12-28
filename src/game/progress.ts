import { UPGRADE_MAX_LEVEL } from './constants';
import { DEFAULT_PROGRESS } from './state';
import type { Progress } from './types';

function isLevel(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= UPGRADE_MAX_LEVEL;
}

/** Turns saved data into valid progress, or the defaults if anything about it is wrong. */
export function parseProgress(raw: unknown): Progress {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_PROGRESS };
  const { coins, speedLevel, fireLevel } = raw as Record<string, unknown>;
  if (!Number.isInteger(coins) || (coins as number) < 0 || !isLevel(speedLevel) || !isLevel(fireLevel)) {
    return { ...DEFAULT_PROGRESS };
  }
  return { coins: coins as number, speedLevel, fireLevel };
}
