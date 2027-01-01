/** The wave boss: sends out blast waves, rings that grow through its whole room and hurt everyone who isn't behind a wall. */
import { BOSS_RADIUS, DT, PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { nearestTarget } from '../game/members';
import type { BlastWave, Boss, DirectionRange, GameState, Vec, Wall } from '../game/types';
import { chaseStep, clearLine, wallHitT } from '../game/walls';
import { rulesOf } from './difficulty';
import { TURRET_ATTACK_DAMAGE } from './laserBoss';

export const WAVE_WARNING_TICKS = TICKS_PER_SECOND;
/** From one ring of a blast wave to the next. */
export const RING_GAP_TICKS = 0.75 * TICKS_PER_SECOND;
/** Units per second. */
export const WAVE_SPEED = 160;
const WAVE_STEP = WAVE_SPEED * DT;

/** A ring is divided into so many directions, the first to the right, then clockwise. Players deflect it direction by direction. */
export const RING_DIRECTIONS = 180;
const directionOf = (from: Vec, p: Vec): number => Math.floor((Math.atan2(p.y - from.y, p.x - from.x) / (2 * Math.PI) + 1) * RING_DIRECTIONS) % RING_DIRECTIONS;
export const inParts = (parts: readonly DirectionRange[] | undefined, direction: number): boolean => parts?.some(([from, to]) => direction >= from && direction <= to) ?? false;
/** Where the ring is in the middle of a direction. */
export function ringPoint({ x, y, radius }: BlastWave, direction: number): Vec {
  const a = ((direction + 0.5) / RING_DIRECTIONS) * 2 * Math.PI;
  return { x: x + radius * Math.cos(a), y: y + radius * Math.sin(a) };
}
/** These directions, in order, as ranges. */
export function rangesOf(directions: readonly number[]): DirectionRange[] {
  const ranges: DirectionRange[] = [];
  for (const d of directions) {
    const last = ranges.at(-1);
    if (last && last[1] === d - 1) last[1] = d;
    else ranges.push([d, d]);
  }
  return ranges;
}

/** Whether the ring touches a player at p in this tick, on its way out, with no wall between them and where it began. */
export function waveHits(wave: BlastWave, p: Vec, walls: readonly Wall[]): boolean {
  const d = distance(wave, p);
  return d - PLAYER_RADIUS < wave.radius && d + PLAYER_RADIUS > wave.radius - WAVE_STEP && clearLine(walls, wave, p) && !inParts(wave.gone, directionOf(wave, p));
}

const farthestCorner = (wave: Vec, room: Wall): number =>
  Math.hypot(Math.max(wave.x - room.x, room.x + room.w - wave.x), Math.max(wave.y - room.y, room.y + room.h - wave.y));

/**
 * How far a wave that began at p gets in each of `count` directions (the first to the right, then clockwise)
 * before a wall, closed door or the edge of the room: beyond that it is neither drawn nor hurts.
 */
export function waveReach(p: Vec, room: Wall, walls: readonly Wall[], count: number): Float64Array {
  const reach = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 2 * Math.PI;
    const dir = { x: Math.cos(a), y: Math.sin(a) };
    const toEdge = (from: number, d: number, low: number, size: number) => (d > 0 ? (low + size - from) / d : d < 0 ? (low - from) / d : Infinity);
    const edge = Math.min(toEdge(p.x, dir.x, room.x, room.w), toEdge(p.y, dir.y, room.y, room.h));
    reach[i] = edge * Math.min(1, wallHitT(walls, p, { x: p.x + dir.x * edge, y: p.y + dir.y * edge }, 0));
  }
  return reach;
}

/** One tick of the blast waves of a room (`view`: that room's part of the state). */
export function moveWaves(view: GameState): void {
  for (const wave of view.waves) {
    const before = wave.radius;
    wave.radius += WAVE_STEP;
    for (const t of view.turrets) {
      const d = distance(wave, t);
      if (d >= before && d < wave.radius && clearLine(view.walls, wave, t) && !inParts(wave.gone, directionOf(wave, t))) t.hp -= TURRET_ATTACK_DAMAGE;
    }
  }
  view.waves = view.waves.filter((w) => (w.reach === undefined ? w.radius - WAVE_STEP - PLAYER_RADIUS < farthestCorner(w, view.room!) : w.radius <= w.reach));
}

/** A ring sets off from the boss. */
export function sendWave(view: GameState, boss: Boss): void {
  view.waves = [...view.waves, { x: boss.x, y: boss.y, radius: BOSS_RADIUS }];
}

/** The boss gathers for a blast wave. */
export function beginWave(view: GameState, boss: Boss): void {
  const { rings } = rulesOf(view).boss;
  boss.attack = { ticks: WAVE_WARNING_TICKS, angle: 0, what: 'wave', ...(rings > 1 ? { left: rings - 1 } : {}) };
}

/** One tick of gathering for it. It stays where it is until its last ring is out, so that one wall covers from all of them. */
export function carryOnWave(view: GameState, boss: Boss): void {
  const { attack } = boss;
  if (!attack || --attack.ticks > 0) return;
  if (attack.left) Object.assign(attack, { ticks: RING_GAP_TICKS, left: attack.left - 1 });
  else boss.attack = null;
  sendWave(view, boss);
}

/** One tick of the wave boss of a room. Without `starts` it doesn't begin to charge. */
export function updateWaveBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  const { speed, waveEvery } = rulesOf(view).boss;
  carryOnWave(view, boss);
  if (!boss.attack) chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), speed * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  beginWave(view, boss);
  boss.shotTicks = waveEvery;
}
