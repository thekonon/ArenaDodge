/** The frozen kingdom's enemies: snowballs that split, ice guards behind a shield, and frost mages who mark circles. Only the server marks circles and adds small snowballs. */
import { BULLET_RADIUS, DT, SHOOTER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { activePlayers, nearestActive, nearestTarget } from '../game/members';
import type { Boss, Enemy, FrostCircle, GameState, Shooter, Vec } from '../game/types';
import { chaseStep, clearLine } from '../game/walls';
import { blockWalls } from './blocks';
import { roomOf } from './enemies';
import { withMoreWalls } from './iceWalls';
import { theWorld } from './theWorld';
import { fireballsFrom, VOLCANO_FIREBALLS, volcanoThrows } from './fireballs';
import { inRoomArea, roomWallsWith } from './world';

/** Units per second. */
export const SNOWBALL_SPEED = 150;
export const SMALL_SNOWBALL_SPEED = 200;
/** How far apart the small ones appear, and how long they can't hurt anyone. */
export const SMALL_APART = 40;
export const HARMLESS_TICKS = TICKS_PER_SECOND / 2;

export const GUARD_SPEED = 90;
/** The shield covers this much to both sides of where the guard looks. */
export const SHIELD_ANGLE = Math.PI / 3;
/** Radians per tick: 45 degrees a second. */
const GUARD_TURN = (Math.PI / 4) * DT;
/** How long a blast wave puts the shield down. */
export const SHIELD_DOWN_TICKS = 1.5 * TICKS_PER_SECOND;
/** Where a waiting guard looks: down, towards whoever looks at the screen. */
export const GUARD_WAITS_FACING = Math.PI / 2;

export const MAGE_SPEED = 72;
export const MAGE_STOPS = 350;
export const MAGE_REACH = 500;
export const MAGE_EVERY_TICKS = 4 * TICKS_PER_SECOND;

export const FROST_RADIUS = 90;
/** A circle is marked for this long, strikes, and leaves snow for so long. */
export const FROST_MARK_TICKS = TICKS_PER_SECOND;
export const FROST_SNOW_TICKS = 6 * TICKS_PER_SECOND;
/** Around a marked circle no plate of ice is broken. */
export const FROST_KEEPS_WHOLE = 130;

/** Seen by the guard or mage: with no wall in between. */
export function nearestPlayerSeen(view: GameState, p: Vec, reach = Infinity): Vec | null {
  const seen = activePlayers(view).filter((m) => distance(p, m) <= reach && clearLine(view.walls, p, m));
  return seen.reduce<Vec | null>((best, m) => (best && distance(p, best) <= distance(p, m) ? best : m), null);
}

const angleTo = (from: Vec, to: Vec): number => Math.atan2(to.y - from.y, to.x - from.x);
/** From angle a to b the shorter way round, between -π and π. */
const turnBetween = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** One that comes in the middle of a fight looks at the nearest player at once. */
export const facingOnArrival = (state: GameState, p: Vec): number => angleTo(p, nearestActive(state, p));

/** Whether the shield of a guard, or of the Frost King once he has one, stops what comes at it along (vx, vy). */
export const shieldStops = (foe: Shooter | Boss, vx: number, vy: number): boolean =>
  foe.facing !== undefined && !foe.shieldDown && Math.abs(turnBetween(foe.facing, Math.atan2(-vy, -vx))) <= SHIELD_ANGLE;

/** Its shield turns a little towards the nearest player it sees. */
export function turnShield(view: GameState, foe: Shooter | Boss): void {
  const seen = nearestPlayerSeen(view, foe);
  if (!seen) return;
  const facing = foe.facing ?? GUARD_WAITS_FACING;
  const turn = turnBetween(facing, angleTo(foe, seen));
  foe.facing = facing + Math.max(-GUARD_TURN, Math.min(GUARD_TURN, turn));
}

/** One tick of a guard. */
export function updateGuard(view: GameState, guard: Shooter): void {
  chaseStep(view, guard, SHOOTER_RADIUS, 'small', nearestTarget(view, guard), GUARD_SPEED * DT);
  turnShield(view, guard);
}

/** One tick of a mage. */
export function updateMage(view: GameState, mage: Shooter, starts: boolean): void {
  if (!nearestPlayerSeen(view, mage, MAGE_STOPS)) chaseStep(view, mage, SHOOTER_RADIUS, 'small', nearestTarget(view, mage), MAGE_SPEED * DT);
  if (mage.shotTicks > 0) mage.shotTicks--;
  // A blizzard leaves a way out of every circle, which one more could block.
  if (mage.shotTicks > 0 || !starts || view.bosses.some((b) => b.attack?.what === 'blizzard' && inRoomArea(view.room!, b))) return;
  const target = nearestPlayerSeen(view, mage, MAGE_REACH);
  if (!target) return;
  view.frost = [...view.frost, { x: target.x, y: target.y, ticks: 0 }];
  mage.shotTicks = MAGE_EVERY_TICKS;
}

export const marked = (c: FrostCircle): boolean => c.ticks < FROST_MARK_TICKS;
export const frostStrikes = (c: FrostCircle): boolean => c.ticks === FROST_MARK_TICKS;
export const inFrost = (c: FrostCircle, p: Vec): boolean => distance(c, p) <= FROST_RADIUS;
/** Whether a circle has left snow at p. */
export const frostSnowAt = (state: Pick<GameState, 'frost'>, p: Vec): boolean => state.frost.some((c) => !marked(c) && !c.fire && inFrost(c, p));
/** …or lava. */
export const burnsAt = (state: Pick<GameState, 'frost'>, p: Vec): boolean => state.frost.some((c) => !marked(c) && c.fire !== undefined && inFrost(c, p));
/** The circles that haven't struck yet: around them the ice holds. */
export const markedFrost = (state: Pick<GameState, 'frost'>): FrostCircle[] => state.frost.filter((c) => c.ticks <= FROST_MARK_TICKS);

/** Once per tick, before the enemies: circles go from being marked to striking, to snow or lava, to nothing. The volcanoes of a king throw fireballs meanwhile. */
export function updateFrost(state: GameState): void {
  if (state.frost.length === 0) return;
  state.frost = state.frost.map((c) => ({ ...c, ticks: c.ticks + 1 })).filter((c) => c.ticks <= FROST_MARK_TICKS + (c.fire ?? FROST_SNOW_TICKS));
  const throwing = state.frost.filter(volcanoThrows);
  if (throwing.length > 0) state.shooterShots = [...state.shooterShots, ...throwing.flatMap((c) => fireballsFrom(c, VOLCANO_FIREBALLS, c.ticks + c.x * 7 + c.y * 13))];
}

/** Only on the server, right after the bullets: two small snowballs for each of these snowballs that a weapon or turret has defeated. */
export function splitSnowballs(state: GameState, before: readonly Enemy[]): void {
  const world = theWorld();
  if (!world || !before.some((e) => e.kind === 'snowball')) return;
  const now = new Set(state.enemies);
  for (const ball of before) {
    if (ball.kind !== 'snowball' || now.has(ball)) continue;
    const index = roomOf(world, ball);
    const room = world.rooms[index];
    if (!room) continue;
    const walls = withMoreWalls(roomWallsWith(world, index, state.opened), blockWalls(state, index));
    const ahead = angleTo(ball, nearestActive(state, ball));
    for (const side of [-1, 1]) {
      const at = (d: number): Vec => ({ x: ball.x - Math.sin(ahead) * d * side, y: ball.y + Math.cos(ahead) * d * side });
      // Next to a wall there may be less room.
      const fits = (p: Vec) => inRoomArea(room, p, 2 * BULLET_RADIUS) && clearLine(walls, ball, p, 2 * BULLET_RADIUS);
      const d = [SMALL_APART / 2, SMALL_APART / 4].find((half) => fits(at(half))) ?? 0;
      const small: Enemy = { ...at(d), id: state.nextFoe++, room: index, awake: true, kind: 'small-snowball', tier: 1, harmless: HARMLESS_TICKS };
      state.enemies = [...state.enemies, small];
      // The ring that split it has passed them too.
      for (const w of state.playerWaves) w.hit.push(small.id!);
    }
  }
}
