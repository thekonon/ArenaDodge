/** Fireballs: shots that fly in all directions or in a fan, from the king's volcanoes, himself, and fire spitters. The same on every screen, as they are worked out from place and time. */
import { SHOOTER_SHOT_LENGTH, SHOOTER_SHOT_SPEED, TICKS_PER_SECOND } from '../game/constants';
import type { FrostCircle, ShooterShot, Vec } from '../game/types';

export const VOLCANO_FIREBALLS = 8;
/** A volcano of the king throws them this often once it has broken out… */
export const VOLCANO_THROWS_TICKS = 2 * TICKS_PER_SECOND;
/** …which is this long after it was marked, like the strike of every circle. */
const BREAKS_OUT_TICKS = TICKS_PER_SECOND;

export const volcanoThrows = (c: FrostCircle): boolean =>
  c.volcano === true && c.ticks > BREAKS_OUT_TICKS && c.ticks < BREAKS_OUT_TICKS + (c.fire ?? 0) && (c.ticks - BREAKS_OUT_TICKS) % VOLCANO_THROWS_TICKS === 0;

/** There can be over a hundred, so their numbers are short in updates: each tick moves them by whole sixteenths. */
const short = (speed: number): number => Math.round(speed / 3.75) * 3.75;
const fireball = (p: Vec, angle: number, out: number): ShooterShot => {
  const [x, y] = [Math.cos(angle), Math.sin(angle)];
  return { x: Math.round(p.x + x * out), y: Math.round(p.y + y * out), vx: short(x * SHOOTER_SHOT_SPEED), vy: short(y * SHOOTER_SHOT_SPEED), fire: true };
};

/** `count` fireballs in all directions, turned by some degrees. */
export const fireballsFrom = (p: Vec, count: number, turned: number): ShooterShot[] =>
  Array.from({ length: count }, (_, i) => fireball(p, (((Math.round(turned) % 360) + (i * 360) / count) * Math.PI) / 180, SHOOTER_SHOT_LENGTH));

/** `count` fireballs side by side, the middle one along `angle`. */
export const fanOf = (p: Vec, angle: number, count: number, apart: number): ShooterShot[] =>
  Array.from({ length: count }, (_, i) => fireball(p, angle + (i - (count - 1) / 2) * apart, SHOOTER_SHOT_LENGTH));
