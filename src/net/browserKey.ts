/** A random key that only this browser has, by which groups know a guest who comes back (see `server/session.ts`). */
import type { ProgressStorage } from '../storage/progressStore';
import { BROWSER_KEY_PATTERN } from './messages';

export const BROWSER_KEY = 'arena-dodge.browser.v1';

/** 128 random bits as hex. (`crypto.randomUUID` isn't there on pages opened over plain http in the home network.) */
export const randomKey = (): string => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The browser's key, made when there is none. With blocked storage it lasts until the page is closed. */
export function browserKey(storage: ProgressStorage | null): string {
  try {
    const saved = storage?.getItem(BROWSER_KEY);
    if (saved && BROWSER_KEY_PATTERN.test(saved)) return saved;
  } catch {
    return randomKey();
  }
  const key = randomKey();
  try {
    storage?.setItem(BROWSER_KEY, key);
  } catch {
    // Only known until the page is closed then.
  }
  return key;
}
