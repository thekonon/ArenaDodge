/** The bullets of an adventure in an update for browsers: there can be far over a hundred at once, and the names of their fields would be half of it. */
import type { Bullet } from '../game/types';

/** Place, velocity, damage and owner, and what else the bullet has, if anything. */
export type PackedBullet = [x: number, y: number, vx: number, vy: number, damage: number, owner: number | null, more?: Partial<Bullet>];

export const packBullets = (bullets: readonly Bullet[]): PackedBullet[] =>
  bullets.map(({ x, y, vx, vy, damage, owner, ...more }) => [x, y, vx, vy, damage, owner ?? null, ...(Object.keys(more).length > 0 ? ([more] as const) : ([] as const))]);

export const unpackBullets = (packed: readonly PackedBullet[]): Bullet[] =>
  packed.map(([x, y, vx, vy, damage, owner, more]) => ({ x, y, vx, vy, damage, ...(owner === null ? {} : { owner }), ...more }));
