import { describe, expect, it } from 'vitest';
import { nextRandom } from './rng';

describe('seeded rng', () => {
  it('produces the same sequence for the same seed', () => {
    const a = { rng: 42 };
    const b = { rng: 42 };
    const seqA = Array.from({ length: 10 }, () => nextRandom(a));
    const seqB = Array.from({ length: 10 }, () => nextRandom(b));
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = { rng: 1 };
    const b = { rng: 2 };
    expect(nextRandom(a)).not.toBe(nextRandom(b));
  });

  it('stays within [0, 1)', () => {
    const h = { rng: 7 };
    for (let i = 0; i < 1000; i++) {
      const v = nextRandom(h);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
