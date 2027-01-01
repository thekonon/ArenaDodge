import { expect, it } from 'vitest';
import { BROWSER_KEY, browserKey } from './browserKey';
import { BROWSER_KEY_PATTERN } from './messages';

const storage = (saved?: string) => {
  const data = new Map(saved === undefined ? [] : [[BROWSER_KEY, saved]]);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

it('is made once and kept', () => {
  const s = storage();
  const key = browserKey(s);
  expect(key).toMatch(BROWSER_KEY_PATTERN);
  expect(browserKey(s)).toBe(key);
  expect(browserKey(storage())).not.toBe(key);
});

it('is made anew when the saved one is damaged, and works without storage', () => {
  expect(browserKey(storage('nonsense'))).toMatch(BROWSER_KEY_PATTERN);
  expect(browserKey(null)).toMatch(BROWSER_KEY_PATTERN);
  const refuses = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
  expect(browserKey(refuses)).toMatch(BROWSER_KEY_PATTERN);
  expect(browserKey({ ...refuses, getItem: () => null })).toMatch(BROWSER_KEY_PATTERN);
});
