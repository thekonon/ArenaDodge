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
