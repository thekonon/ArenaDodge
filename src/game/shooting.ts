import { extraDamage, fireRateFactor, isStrongShot, STRONG_FACTOR } from '../adventure/carried';
import { bulletPowers } from '../adventure/frostPowers';
import { TARGET_RADIUS } from '../adventure/puzzlePlan';
import { creditKill } from './lives';
import {
  BOSS_RADIUS,
  BULLET_RADIUS,
  BULLET_SPEED,
  DT,
  FIRE_INTERVAL_TICKS,
  PIERCE_DAMAGE,
  PIERCE_EVERY_SHOTS,
  SHOOTER_RADIUS,
  CANNON_EVERY_SHOTS_BY_LEVEL,
  TICKS_PER_SECOND,
} from './constants';
import { damageBoss } from './boss';
import { enemyRadius } from './enemies';
import { closestOnSegment } from './math';
import { rankFactor } from './ranks';
import type { Boss, Bullet, GameState, InputState, Member, Shooter, Vec } from './types';
import { areaAt, inView, type Rect, viewOf } from './maps';
import { type WallHit, wallHit, wallHitT } from './walls';

/**
 * The nearest enemy, shooter or boss to the member inside the member's view (the whole arena on a
 * one-screen map), by distance between centres, or null. On a tie the first found wins: enemies, then shooters, then the boss.
 */
export function autoTarget(state: GameState, m: Member): Vec | null {
  const view = viewOf(state, m);
  let best: Vec | null = null;
  let bestDist = Infinity;
  for (const t of [...state.enemies, ...state.shooters, ...(state.boss ? [state.boss] : [])]) {
    if (!inView(view, t)) continue;
    const d = Math.hypot(t.x - m.x, t.y - m.y);
    if (d < bestDist) {
      best = t;
      bestDist = d;
    }
  }
  return best;
}

const pushed = (dir: Vec | null | undefined): boolean => !!dir && (dir.x !== 0 || dir.y !== 0);

/**
 * The input the gun uses this tick: with auto-fire on, the aim stick not pushed and a target in the
 * arena, it aims at the nearest target and fires; otherwise the input as it is.
 */
export function withAutoFire(state: GameState, input: InputState, m: Member): InputState {
  if (!input.autoFire || pushed(input.aimDir)) return input;
  const target = autoTarget(state, m);
  if (!target) return input;
  const dx = target.x - m.x;
  const dy = target.y - m.y;
  // At zero distance there's no direction: keep the current aim.
  const aimDir = dx === 0 && dy === 0 ? null : { x: dx, y: dy };
  return { ...input, aimDir, fire: true };
}

/**
 * Points the aim along the aim stick when it is set, otherwise from the player toward the cursor;
 * keeps the previous aim if neither is usable.
 */
export function updateAim(state: GameState, input: InputState, m: Member = state.players[0]!): void {
  const dir = input.aimDir;
  if (dir) {
    const length = Math.hypot(dir.x, dir.y);
    if (length > 0 && Number.isFinite(length)) m.aimDir = { x: dir.x / length, y: dir.y / length };
    return;
  }
  if (!input.aim) return;
  const dx = input.aim.x - m.x;
  const dy = input.aim.y - m.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  m.aimDir = { x: dx / length, y: dy / length };
}

/** Ticks between shots: 10 − Attack Speed level, halved (rounded up) while Rapid Fire is active. */
export function currentFireInterval(state: GameState, m: Member = state.players[0]!): number {
  const base = FIRE_INTERVAL_TICKS - state.progress.fireLevel;
  return m.rapidFireTicks > 0 ? Math.ceil(base / 2) : base;
}

/** A cannon's direction: the aim turned clockwise on screen by `angleDeg` (y points down). */
export function cannonDir(aim: Vec, angleDeg: number): Vec {
  const a = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return { x: aim.x * cos - aim.y * sin, y: aim.x * sin + aim.y * cos };
}

/** Whether main-gun shot number `shot` (1-based, this run) is piercing at the given Piercing level. */
export function isPiercingShot(pierceLevel: number, shot: number): boolean {
  const every = PIERCE_EVERY_SHOTS[pierceLevel as 0 | 1 | 2 | 3] ?? 0;
  return every > 0 && shot % every === 0;
}

export function pushBullet(state: GameState, from: Member, dir: Vec, damage: number, strong = false): void {
  state.bullets.push({
    x: from.x,
    y: from.y,
    vx: dir.x * BULLET_SPEED,
    vy: dir.y * BULLET_SPEED,
    damage,
    owner: from.slot,
    ...(state.game === 'adventure' ? bulletPowers(from) : {}),
    ...(strong ? { strong } : {}),
  });
}

/**
 * Fires along the aim while Space is held, limited by the tick cooldown. Every Nth main-gun shot is
 * piercing (by Piercing level), and every Nth (by Cannon Speed level: 5th down to every shot) also
 * fires one normal bullet from each owned cannon.
 */
export function fire(state: GameState, input: InputState, m: Member = state.players[0]!): void {
  if (m.fireCooldownTicks > 0) m.fireCooldownTicks--;
  if (!input.fire || m.fireCooldownTicks > 0) return;
  const { progress } = state;
  const shot = ++m.shotsFired;
  const extra = state.game === 'adventure' ? extraDamage(m) : 0;
  const strong = state.game === 'adventure' && isStrongShot(m, shot);
  const times = strong ? STRONG_FACTOR : 1;
  pushBullet(state, m, m.aimDir, times * (isPiercingShot(progress.pierceLevel, shot) ? PIERCE_DAMAGE + extra : 1 + extra), strong);
  const cannonEvery = CANNON_EVERY_SHOTS_BY_LEVEL[progress.cannonSpeedLevel as 0 | 1 | 2 | 3 | 4] ?? 5;
  if (shot % cannonEvery === 0) {
    for (const angle of progress.cannons) pushBullet(state, m, cannonDir(m.aimDir, angle), times * (1 + extra), strong);
  }
  // Added, not set: at rank 0 the cooldown is exactly 0 here so this is the same as setting it; with a
  // rank bonus the interval is fractional and what is left of the last tick carries over.
  const interval = state.game === 'adventure' ? currentFireInterval(state, m) / fireRateFactor(m) : currentFireInterval(state, m);
  m.fireCooldownTicks += m.rank > 0 ? interval / rankFactor(m.rank) : interval;
}

/** Whether a bullet has left its map; a room's edge stops it like a wall, as soon as it touches. */
function isOutside(b: Vec, area: Rect, room: boolean): boolean {
  const margin = room ? -BULLET_RADIUS : BULLET_RADIUS;
  return b.x < area.x - margin || b.y < area.y - margin || b.x > area.x + area.w + margin || b.y > area.y + area.h + margin;
}

type Target = { kind: 'enemy'; index: number } | { kind: 'shooter'; index: number } | { kind: 'boss' };

/** The enemy, shooter or boss hit first along a→b (smallest t, and before maxT), or null. */
function firstTargetOnPath(state: GameState, a: Vec, b: Vec, maxT = Infinity): Target | null {
  let best: Target | null = null;
  let bestT = maxT;
  state.enemies.forEach((enemy, i) => {
    const { t, dist } = closestOnSegment(enemy, a, b);
    if (dist < BULLET_RADIUS + enemyRadius(enemy.tier) && t < bestT) {
      best = { kind: 'enemy', index: i };
      bestT = t;
    }
  });
  state.shooters.forEach((sh, i) => {
    const { t, dist } = closestOnSegment(sh, a, b);
    if (dist < BULLET_RADIUS + SHOOTER_RADIUS && t < bestT) {
      best = { kind: 'shooter', index: i };
      bestT = t;
    }
  });
  if (state.boss) {
    const { t, dist } = closestOnSegment(state.boss, a, b);
    if (dist < BULLET_RADIUS + BOSS_RADIUS && t < bestT) best = { kind: 'boss' };
  }
  return best;
}

/** How long enemies stay slow after a bullet of someone with Frost rounds. */
const SLOW_TICKS = 2 * TICKS_PER_SECOND;
/** A bullet that hits a second wall this soon after the first has hit a corner: it turns back on both axes at once. */
const CORNER = 4 * BULLET_RADIUS;
/** Kept between a bullet and the wall it bounced off, so that rounding doesn't put it back into it. */
const OFF_THE_WALL = 0.01;

/** Where a bullet on its way from a to b first meets a wall or the edge of its room, or null. */
function bounceAt(state: GameState, area: Rect, a: Vec, b: Vec): WallHit | null {
  let hit = wallHit(state.walls, a, b, BULLET_RADIUS);
  const edge = (axis: 'x' | 'y', low: number, size: number) => {
    const way = b[axis] - a[axis];
    const at = way > 0 ? low + size - BULLET_RADIUS : low + BULLET_RADIUS;
    const t = way === 0 ? Infinity : Math.max(0, (at - a[axis]) / way);
    if (t <= 1 && (!hit || t < hit.t)) hit = { t, axis };
  };
  edge('x', area.x, area.w);
  edge('y', area.y, area.h);
  return hit;
}

/**
 * Cuts a bullet's numbers to two decimals. With Ricochet and ring cannons a group has well over 100 bullets in the air,
 * which would make an update too big. Done here and not in the message, so that browsers compute exactly the same ones.
 */
function shorten(bullet: Bullet): void {
  for (const k of ['x', 'y', 'vx', 'vy'] as const) bullet[k] = Math.round(bullet[k] * 100) / 100;
}

/** The bullet flies on from where it met a wall, mirrored. */
function bounce(state: GameState, area: Rect, bullet: Bullet, from: Vec, hit: WallHit): void {
  if (bullet.bounces === 1) delete bullet.bounces;
  else bullet.bounces!--;
  bullet.x = from.x + (bullet.x - from.x) * hit.t;
  bullet.y = from.y + (bullet.y - from.y) * hit.t;
  const speedOn = { x: 'vx', y: 'vy' } as const;
  const turn = (axis: 'x' | 'y') => {
    bullet[axis] -= Math.sign(bullet[speedOn[axis]]) * OFF_THE_WALL;
    bullet[speedOn[axis]] *= -1;
  };
  turn(hit.axis);
  const other = hit.axis === 'x' ? 'y' : 'x';
  const ahead = { x: bullet.x + (bullet.vx / BULLET_SPEED) * CORNER, y: bullet.y + (bullet.vy / BULLET_SPEED) * CORNER };
  if (bounceAt(state, area, bullet, ahead)?.axis === other) turn(other);
}

/**
 * Moves bullets, then resolves hits with a swept test along each bullet's path this tick, so a
 * fast bullet can't skip past an enemy. A hit removes min(damage, tier) tiers from the nearest
 * enemy on the path (or min(damage, health) from the boss) and spends that much damage; a bullet
 * with damage left (a piercing bullet that popped a red) searches the same path again. A wall on
 * the path shields what is behind it and ends the bullet, piercing or not; in an adventure some bounce off it first,
 * a shooter or boss that `stops` a bullet flying like this loses nothing, and the first of the `marks` on its way ends it.
 */
export function updateBullets(state: GameState, stops?: (target: Shooter | Boss, vx: number, vy: number) => boolean, marks: readonly Mark[] = []): void {
  const survivors = [];
  for (const bullet of state.bullets) {
    const area = areaAt(state, bullet);
    let time = DT;
    for (;;) {
      const from = { x: bullet.x, y: bullet.y };
      bullet.x += bullet.vx * time;
      bullet.y += bullet.vy * time;
      const turn = bullet.bounces ? bounceAt(state, area, from, bullet) : null;
      const tWall = turn?.t ?? wallHitT(state.walls, from, bullet, BULLET_RADIUS);
      const mark = marks.length > 0 ? firstMark(marks, from, bullet, tWall) : null;
      hitTargets(state, bullet, from, mark?.t ?? tWall, stops);
      if (mark && bullet.damage > 0) {
        mark.hit();
        bullet.damage = 0;
      }
      if (bullet.damage <= 0) break;
      if (!turn) {
        if (tWall === Infinity && !isOutside(bullet, area, state.game === 'adventure')) {
          if (state.game === 'adventure') shorten(bullet);
          survivors.push(bullet);
        }
        break;
      }
      bounce(state, area, bullet, from, turn);
      time *= 1 - turn.t;
    }
  }
  state.bullets = survivors;
}

/** Something else that a bullet can hit: a puzzle's target. */
export interface Mark {
  at: Vec;
  hit: () => void;
}
/** The first of these things on the way from a to b before `maxT` of it, or null. */
function firstMark(marks: readonly Mark[], a: Vec, b: Vec, maxT: number): { t: number; hit: () => void } | null {
  let best: { t: number; hit: () => void } | null = null;
  for (const { at, hit } of marks) {
    const { t, dist } = closestOnSegment(at, a, b);
    if (dist < BULLET_RADIUS + TARGET_RADIUS && t < (best?.t ?? maxT)) best = { t, hit };
  }
  return best;
}

/** The bullet deals its damage to whoever is on its way, before `tWall` of it. */
function hitTargets(state: GameState, bullet: Bullet, from: Vec, tWall: number, stops?: (target: Shooter | Boss, vx: number, vy: number) => boolean): void {
  while (bullet.damage > 0) {
    const target = firstTargetOnPath(state, from, bullet, tWall);
    if (!target) return;
    if (target.kind === 'boss') {
      if (state.boss && stops?.(state.boss, bullet.vx, bullet.vy)) {
        bullet.damage = 0;
        return;
      }
      bullet.damage -= damageBoss(state, bullet.damage, bullet.owner);
      if (bullet.frost && state.boss) state.boss.slow = SLOW_TICKS;
      continue;
    }
    if (target.kind === 'shooter') {
      const sh = state.shooters[target.index]!;
      if (stops?.(sh, bullet.vx, bullet.vy)) {
        bullet.damage = 0;
        sh.awake = true;
        return;
      }
      const applied = Math.min(bullet.damage, sh.hp);
      bullet.damage -= applied;
      state.hits += applied;
      sh.hp -= applied;
      if (sh.awake === false) sh.awake = true;
      if (sh.hp <= 0) {
        state.shooters.splice(target.index, 1);
        creditKill(state, bullet.owner);
      } else if (bullet.frost) sh.slow = SLOW_TICKS;
      continue;
    }
    const hitIndex = target.index;
    const enemy = state.enemies[hitIndex]!;
    const applied = Math.min(bullet.damage, enemy.tier);
    bullet.damage -= applied;
    state.hits += applied;
    if (applied >= enemy.tier) {
      state.enemies.splice(hitIndex, 1);
      creditKill(state, bullet.owner);
    } else {
      enemy.tier = (enemy.tier - applied) as typeof enemy.tier;
      if (enemy.awake === false) enemy.awake = true;
      if (bullet.frost) enemy.slow = SLOW_TICKS;
    }
  }
}
