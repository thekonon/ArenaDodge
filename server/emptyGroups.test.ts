import { describe, expect, it } from 'vitest';
import { EMPTY_GROUP_GRACE_MS, isExpired, loadedEmptySince } from './emptyGroups';

describe('empty groups', () => {
  it('expire exactly 5 minutes after becoming empty, and never while someone is in them', () => {
    expect(EMPTY_GROUP_GRACE_MS).toBe(300_000);
    expect(isExpired(1000, 1000 + 299_999)).toBe(false);
    expect(isExpired(1000, 1000 + 300_000)).toBe(true);
    expect(isExpired(null, 1e15)).toBe(false);
    expect(isExpired(1000, 1050, 50)).toBe(true);
  });

  it('a loaded group keeps a past empty time; a missing, invalid or future one starts now', () => {
    expect(loadedEmptySince(500, 1000)).toBe(500);
    expect(loadedEmptySince(1000, 1000)).toBe(1000);
    for (const bad of [undefined, null, 'x', NaN, Infinity, 2000]) expect(loadedEmptySince(bad, 1000)).toBe(1000);
  });
});
