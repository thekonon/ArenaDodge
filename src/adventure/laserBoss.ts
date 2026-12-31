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
/** The circle that has to get past walls: a little narrower, or a boss that touches a wall's corner would be blocked at once. */
const LASER_PASSES = 28;
/** Where the lasers point, from the middle one. */
const LASER_ANGLES = [-Math.PI / 6, 0, Math.PI / 6];
/** Health a turret loses to a laser or a blast wave. */
export const TURRET_ATTACK_DAMAGE = 5;

export interface Strip {
  from: Vec;
  /** The strip reaches LASER_HALF_WIDTH further than this, in a half circle. */
  to: Vec;
}

/** Whether the lasers are on, after the warning. */
export const lasersOn = (boss: Boss): boolean => !!boss.attack && boss.attack.ticks <= LASER_FIRE_TICKS;

/**
 * The strips of the attack the boss is making: what is drawn, and what hurts. Each is where a circle about as
 * wide as the laser gets to from the boss before it touches a wall, closed door or the edge of the room.
 */
export function laserStrips(boss: Boss, room: Wall, walls: readonly Wall[]): Strip[] {
  const { attack } = boss;
  if (!attack) return [];
  const from = { x: boss.x, y: boss.y };
  return LASER_ANGLES.map((turn) => {
    const dir = { x: Math.cos(attack.angle + turn), y: Math.sin(attack.angle + turn) };
    const toEdge = (p: number, d: number, low: number, size: number) =>
      d > 0 ? (low + size - LASER_HALF_WIDTH - p) / d : d < 0 ? (low + LASER_HALF_WIDTH - p) / d : Infinity;
    const length = Math.max(0, Math.min(toEdge(from.x, dir.x, room.x, room.w), toEdge(from.y, dir.y, room.y, room.h)));
    const end = { x: from.x + dir.x * length, y: from.y + dir.y * length };
    const share = Math.min(1, Math.max(0, wallHitT(walls, from, end, LASER_PASSES)));
    return { from, to: { x: from.x + dir.x * length * share, y: from.y + dir.y * length * share } };
  });
}

/** Whether a circle at p touches one of the strips. */
export const inStrips = (strips: readonly Strip[], p: Vec, radius = PLAYER_RADIUS): boolean =>
  strips.some(({ from, to }) => closestOnSegment(p, from, to).dist < LASER_HALF_WIDTH + radius);

/** One tick of the laser boss of a room (`view`: that room's part of the state). Without `starts` it begins no attack. */
export function updateLaserBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  if (boss.attack && --boss.attack.ticks <= 0) boss.attack = null;
  if (boss.attack?.ticks === LASER_FIRE_TICKS) {
    const strips = laserStrips(boss, view.room!, view.walls);
    for (const t of view.turrets) if (inStrips(strips, t, TURRET_RADIUS)) t.hp -= TURRET_ATTACK_DAMAGE;
  }
  if (!boss.attack) chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), BOSS_SPEED * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  const target = nearestTarget(view, boss);
  boss.attack = { ticks: LASER_WARNING_TICKS + LASER_FIRE_TICKS, angle: Math.atan2(target.y - boss.y, target.x - boss.x) };
  boss.shotTicks = LASER_EVERY_TICKS;
}
