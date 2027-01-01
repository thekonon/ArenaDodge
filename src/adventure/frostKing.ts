/** The Frost King: ice walls that shatter into shards, and a blizzard of marked circles. Weakened, he takes up a shield. Only the server chooses the places. */
import { BOSS_RADIUS, DT, PLAYER_RADIUS, SHOOTER_RADIUS, SHOOTER_SHOT_LENGTH, SHOOTER_SHOT_SPEED, TICKS_PER_SECOND, TURRET_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { distance } from '../game/math';
import { activePlayers, nearestActive, nearestTarget } from '../game/members';
import { nextRandom } from '../game/rng';
import type { Boss, FrostCircle, GameState, IceWall, Vec, Wall } from '../game/types';
import { chaseStep, distanceToRect, gapBetween, pushOutOfWalls } from '../game/walls';
import { arenaPlaces } from './arena';
import { rulesOf } from './difficulty';
import { facingOnArrival, FROST_MARK_TICKS, FROST_RADIUS, markedFrost, turnShield } from './frostEnemies';
import { ICE_WALL_LENGTH, ICE_WALL_MARK_TICKS, ICE_WALL_STAND_TICKS, ICE_WALL_TICKS, ICE_WALL_WIDTH } from './iceWalls';
import { useWallsOf } from './items';
import { theWorld } from './theWorld';
import { inRoomArea, type Room, roomWallsWith } from './world';

/** An ice wall stands at least this far from other walls and the room's edge, and from the king and the teleports. */
export const ICE_WALL_GAP = 100;
const ICE_WALL_FREE = 60;
/** One is raised this close to a player, where there is room. */
const ICE_WALL_NEAR = 300;
export const SHARDS = 8;
/** From one round of a blizzard to the next. */
export const ROUND_TICKS = 1.5 * TICKS_PER_SECOND;
/** The centres of two circles are at least this far apart: between them there is a way of 40 units. */
export const CIRCLES_APART = 2 * FROST_RADIUS + 40;
const CIRCLES_NEAR = 500;
/** A few tries nearly always find a place, without looking at every one of a large room. */
const TRIES = 30;

/** A random one of these places that fits, or undefined if none does. */
function pick(view: GameState, places: readonly Vec[], fits: (p: Vec) => boolean): Vec | undefined {
  const any = (list: readonly Vec[]) => list[Math.floor(nextRandom(view) * list.length)];
  for (let i = 0; i < TRIES; i++) {
    const p = any(places);
    if (p && fits(p)) return p;
  }
  return any(places.filter(fits));
}

/** The wall around p that stands across the way from the king to the nearest player. */
function wallAcross(view: GameState, boss: Boss, p: Vec): Wall {
  const player = nearestActive(view, p);
  const upright = Math.abs(player.x - boss.x) > Math.abs(player.y - boss.y);
  const [w, h] = upright ? [ICE_WALL_WIDTH, ICE_WALL_LENGTH] : [ICE_WALL_LENGTH, ICE_WALL_WIDTH];
  return { x: p.x - w / 2, y: p.y - h / 2, w, h };
}

/** Marks the walls of one attack, near each player in turn. */
function markWalls(view: GameState, boss: Boss, places: readonly Vec[]): void {
  const room = view.room!;
  const players = activePlayers(view);
  const pads = theWorld()!.teleports.filter((t) => inRoomArea(room, t));
  const fits = (p: Vec): boolean => {
    const wall = wallAcross(view, boss, p);
    return (
      inRoomArea(room, wall, ICE_WALL_GAP) && inRoomArea(room, { x: wall.x + wall.w, y: wall.y + wall.h }, ICE_WALL_GAP) &&
      [...view.walls, ...view.iceWalls].every((other) => gapBetween(wall, other) >= ICE_WALL_GAP) &&
      [boss, ...pads].every((q) => distanceToRect(q, wall) >= ICE_WALL_FREE) &&
      view.turrets.every((t) => distanceToRect(t, wall) >= 2 * TURRET_RADIUS)
    );
  };
  for (let i = 0; i < rulesOf(view).boss.iceWalls; i++) {
    const m = players[i % players.length]!;
    const p = pick(view, places.filter((q) => distance(q, m) <= ICE_WALL_NEAR), fits) ?? pick(view, places, fits);
    if (!p) return;
    view.iceWalls = [...view.iceWalls, { ...wallAcross(view, boss, p), ticks: 0 }];
  }
}

/** Marks up to `count` circles: one under each of these players who isn't in or next to another, then others around them. Between all of them there is a way out. `look`: what they leave, if it isn't snow. */
export function markCircles(view: GameState, places: readonly Vec[], players: readonly Vec[], count: number, look: Pick<FrostCircle, 'fire' | 'volcano'> = {}): void {
  const near = places.filter((p) => players.some((m) => distance(m, p) <= CIRCLES_NEAR));
  const apart = (p: Vec): boolean => markedFrost(view).every((c) => distance(c, p) >= CIRCLES_APART);
  const mark = ({ x, y }: Vec) => (view.frost = [...view.frost, { x, y, ticks: 0, ...look }]);
  let left = count;
  for (const m of players) {
    if (left <= 0) return;
    if (!apart(m)) continue;
    mark(m);
    left--;
  }
  for (; left > 0; left--) {
    const p = pick(view, near, apart) ?? pick(view, places, apart);
    if (!p) return;
    mark(p);
  }
}

/** One tick of the Frost King of a room. Without `starts` he marks nothing. */
export function updateFrostKing(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  const { speed, mainPause, rounds, circles } = rulesOf(view).boss;
  const world = theWorld()!;
  const index = world.rooms.indexOf(view.room as Room);
  if (boss.weakened) {
    if (boss.facing === undefined) boss.facing = facingOnArrival(view, boss);
    else turnShield(view, boss);
  }
  // His own walls don't stop him.
  const walk = () => chaseStep({ ...view, walls: roomWallsWith(world, index, view.opened) }, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), speed * DT);
  const { attack } = boss;
  if (attack) {
    attack.ticks--;
    if (attack.what === 'ice-walls' && attack.ticks < ICE_WALL_STAND_TICKS) walk();
    if (attack.what === 'blizzard' && starts && attack.left && attack.ticks === (attack.left - 1) * ROUND_TICKS + FROST_MARK_TICKS) {
      attack.left--;
      markCircles(view, arenaPlaces(world, index), activePlayers(view), circles);
    }
    if (attack.ticks <= 0) {
      boss.attack = null;
      boss.shotTicks = mainPause;
    }
    return;
  }
  walk();
  if (--boss.shotTicks > 0 || !starts) return;
  const places = arenaPlaces(world, index);
  if (boss.next) {
    boss.attack = { ticks: (rounds - 1) * ROUND_TICKS + FROST_MARK_TICKS, angle: 0, what: 'blizzard', left: rounds - 1 };
    markCircles(view, places, activePlayers(view), circles);
  } else {
    boss.attack = { ticks: ICE_WALL_TICKS, angle: 0, what: 'ice-walls' };
    markWalls(view, boss, places);
  }
  boss.next = boss.next ? 0 : 1;
}

/** The shards of a wall that shatters, each beginning outside of it. Every wall turns them a little differently, and the same way on every screen. */
export function shardsOf(wall: IceWall): GameState['shooterShots'] {
  const middle = { x: wall.x + wall.w / 2, y: wall.y + wall.h / 2 };
  const turned = (Math.round(middle.x) * 7 + Math.round(middle.y) * 13) % (360 / SHARDS);
  return Array.from({ length: SHARDS }, (_, i) => {
    const a = ((turned + (i * 360) / SHARDS) * Math.PI) / 180;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    const out = Math.min(wall.w / 2 / Math.abs(x), wall.h / 2 / Math.abs(y)) + SHOOTER_SHOT_LENGTH;
    return { x: middle.x + x * out, y: middle.y + y * out, vx: x * SHOOTER_SHOT_SPEED, vy: y * SHOOTER_SHOT_SPEED, shard: true };
  });
}

/** Once per tick, before the enemies: marked walls rise and push aside whoever is there, and after their time they shatter. */
export function updateIceWalls(state: GameState): void {
  if (state.iceWalls.length === 0) return;
  const walls = state.iceWalls.map((w) => ({ ...w, ticks: w.ticks + 1 }));
  const rising = walls.filter((w) => w.ticks === ICE_WALL_MARK_TICKS);
  const over = walls.filter((w) => w.ticks >= ICE_WALL_TICKS);
  state.iceWalls = walls.filter((w) => !over.includes(w));
  if (over.length > 0) state.shooterShots = [...state.shooterShots, ...over.flatMap(shardsOf)];
  if (rising.length === 0 && over.length === 0) return;
  useWallsOf(state);
  for (const m of state.players) if (m.inRun) pushOutOfWalls(rising, m, PLAYER_RADIUS);
  for (const e of state.enemies) pushOutOfWalls(rising, e, enemyRadius(e.tier));
  for (const e of state.shooters) pushOutOfWalls(rising, e, SHOOTER_RADIUS);
}

/** Only the ice walls for which `stays` holds are left; the others are gone without shards. */
export function keepIceWalls(state: GameState, stays: (w: IceWall) => boolean): void {
  if (state.iceWalls.every(stays)) return;
  state.iceWalls = state.iceWalls.filter(stays);
  useWallsOf(state);
}
