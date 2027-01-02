import { isObject } from '../game/objects';
import type { ProgressStorage } from './progressStore';

export const AUTO_FIRE_KEY = 'arena-dodge.autofire.v1';

/** Whether touch auto-fire is on for this device; off when unset, unreadable or blocked. */
export function loadAutoFire(storage: ProgressStorage | null): boolean {
  try {
    return storage?.getItem(AUTO_FIRE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Saves the auto-fire choice; never throws when the browser refuses. */
export function saveAutoFire(storage: ProgressStorage | null, on: boolean): void {
  try {
    storage?.setItem(AUTO_FIRE_KEY, on ? '1' : '0');
  } catch {
    // Not saved: the choice still applies until the page is closed.
  }
}

export const SOUND_KEY = 'arena-dodge.sound.v1';

/** How loud this device's game is. Muting keeps the volume for later. */
export interface SoundSetting {
  /** A whole number from 0 to 100. */
  volume: number;
  muted: boolean;
}

/** The saved volume; 50 and not muted when unset, damaged or blocked. */
export function loadSound(storage: ProgressStorage | null): SoundSetting {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(SOUND_KEY) ?? 'null');
    if (isObject(raw) && Number.isInteger(raw.volume) && (raw.volume as number) >= 0 && (raw.volume as number) <= 100) {
      return { volume: raw.volume as number, muted: raw.muted === true };
    }
  } catch {
    // As if nothing was saved.
  }
  return { volume: 50, muted: false };
}

/** Saves the volume; never throws when the browser refuses. */
export function saveSound(storage: ProgressStorage | null, { volume, muted }: SoundSetting): void {
  try {
    storage?.setItem(SOUND_KEY, JSON.stringify({ volume, muted }));
  } catch {
    // Not saved: the choice still applies until the page is closed.
  }
}
