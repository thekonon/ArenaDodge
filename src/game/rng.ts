/** Seeded PRNG (mulberry32). The state lives in GameState so runs are reproducible. */

export interface HasRng {
  rng: number;
}

/** Returns a float in [0, 1) and advances the generator. */
export function nextRandom(holder: HasRng): number {
  let t = (holder.rng = (holder.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
