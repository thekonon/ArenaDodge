import { parseProgress } from '../game/progress';
import { DEFAULT_PROGRESS } from '../game/state';
import type { Progress } from '../game/types';

export const PROGRESS_KEY = 'arena-dodge.progress.v1';

/** The parts of the Web Storage API this module uses, so tests can pass a fake. */
export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Loads saved progress; anything missing, unreadable or blocked gives the defaults. */
export function loadProgress(storage: ProgressStorage | null): Progress {
  if (!storage) return { ...DEFAULT_PROGRESS };
  try {
    const raw = storage.getItem(PROGRESS_KEY);
    return raw === null ? { ...DEFAULT_PROGRESS } : parseProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

/** Saves progress. Returns false (and never throws) when the browser refuses. */
export function saveProgress(storage: ProgressStorage | null, progress: Progress): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/** `window.localStorage`, or null if merely touching it throws (blocked storage). */
export function browserStorage(): ProgressStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
