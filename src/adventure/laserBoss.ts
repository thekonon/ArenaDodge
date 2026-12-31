/** The laser boss: marks three strips on the floor, then fires lasers along exactly those. */
import { BOSS_RADIUS, BOSS_SPEED, DT, PLAYER_RADIUS, TICKS_PER_SECOND, TURRET_RADIUS } from '../game/constants';
import { closestOnSegment } from '../game/math';
import { nearestTarget } from '../game/members';
import type { Boss, GameState, Vec, Wall } from '../game/types';
import { chaseStep, wallHitT } from '../game/walls';

/** Ticks from one warning to the next. */
export const LASER_EVERY_TICKS = 4 * TICKS_PER_SECOND;
export const LASER_WARNING_TICKS = TICKS_PER_SECOND;
export const LASER_FIRE_TICKS = TICKS_PER_SECOND / 2;
/** Half of a strip's 60 units. */
export const LASER_HALF_WIDTH = 30;
/** The circle that has to get past walls is this much smaller, or whoever touches a wall's corner would be blocked at once. */
const PASSES_LESS = 2;
/** Where the lasers point, from the middle one. */
const LASER_ANGLES = [-Math.PI / 6, 0, Math.PI / 6];
/** Health a turret loses to a laser or a blast wave. */
export const TURRET_ATTACK_DAMAGE = 5;

export interface Strip {
  from: Vec;
  /** The strip reaches `half` further than this, in a half circle. */
  to: Vec;
  /** Half of its width. */
  half: number;
}

/** Whether the lasers are on, after the warning. */
export const lasersOn = (boss: Boss): boolean => !!boss.attack && !boss.attack.what && boss.attack.ticks <= LASER_FIRE_TICKS;

/**
 * A strip from p: where a circle about as wide as it gets to before it touches a wall, closed door or the edge of
 * the room, at most `longest` with its round end.
 */
export function stripFrom(p: Vec, angle: number, room: Wall, walls: readonly Wall[], half: number, longest = Infinity): Strip {
  const from = { x: p.x, y: p.y };
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const toEdge = (at: number, d: number, low: number, size: number) => (d > 0 ? (low + size - half - at) / d : d < 0 ? (low + half - at) / d : Infinity);
  const length = Math.max(0, Math.min(longest - half, toEdge(from.x, dir.x, room.x, room.w), toEdge(from.y, dir.y, room.y, room.h)));
  const end = { x: from.x + dir.x * length, y: from.y + dir.y * length };
  const share = Math.min(1, Math.max(0, wallHitT(walls, from, end, half - PASSES_LESS)));
  return { from, to: { x: from.x + dir.x * length * share, y: from.y + dir.y * length * share }, half };
}

/** The strips of the lasers the boss has marked or fires: what is drawn, and what hurts. */
export function laserStrips(boss: Boss, room: Wall, walls: readonly Wall[]): Strip[] {
  const { attack } = boss;
  if (!attack || attack.what) return [];
  return LASER_ANGLES.map((turn) => stripFrom(boss, attack.angle + turn, room, walls, LASER_HALF_WIDTH));
}

/** Whether a circle at p touches one of the strips. */
export const inStrips = (strips: readonly Strip[], p: Vec, radius = PLAYER_RADIUS): boolean =>
  strips.some(({ from, to, half }) => closestOnSegment(p, from, to).dist < half + radius);

/** The boss marks its strips, the middle one towards the nearest player or turret. */
export function beginLasers(view: GameState, boss: Boss): void {
  const target = nearestTarget(view, boss);
  boss.attack = { ticks: LASER_WARNING_TICKS + LASER_FIRE_TICKS, angle: Math.atan2(target.y - boss.y, target.x - boss.x) };
}

/** One tick of lasers that have begun. */
export function carryOnLasers(view: GameState, boss: Boss): void {
  if (boss.attack && --boss.attack.ticks <= 0) boss.attack = null;
  if (boss.attack?.ticks === LASER_FIRE_TICKS) {
    const strips = laserStrips(boss, view.room!, view.walls);
    for (const t of view.turrets) if (inStrips(strips, t, TURRET_RADIUS)) t.hp -= TURRET_ATTACK_DAMAGE;
  }
}

/** One tick of the laser boss of a room (`view`: that room's part of the state). Without `starts` it begins no attack. */
export function updateLaserBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  carryOnLasers(view, boss);
  if (!boss.attack) chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), BOSS_SPEED * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  beginLasers(view, boss);
  boss.shotTicks = LASER_EVERY_TICKS;
}
