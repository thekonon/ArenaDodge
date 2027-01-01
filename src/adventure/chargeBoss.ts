/** The charging beast: marks a strip as wide as itself and runs along it into the wall, once or several times, and is then stunned for a moment. */
import { BOSS_RADIUS, DT, TICKS_PER_SECOND, TURRET_RADIUS } from '../game/constants';
import { distance } from '../game/math';
import { nearestTarget } from '../game/members';
import type { Boss, GameState } from '../game/types';
import { chaseStep } from '../game/walls';
import { rulesOf } from './difficulty';
import { stripFrom, TURRET_ATTACK_DAMAGE } from './laserBoss';

export const CHARGE_WARNING_TICKS = TICKS_PER_SECOND;
export const STUNNED_TICKS = 2 * TICKS_PER_SECOND;

/** The boss marks its way towards the nearest player or turret, up to the first wall. `left`: how many more charges follow this one. */
export function beginCharge(view: GameState, boss: Boss, left = rulesOf(view).boss.charges - 1): void {
  const target = nearestTarget(view, boss);
  const angle = Math.atan2(target.y - boss.y, target.x - boss.x);
  boss.attack = { ticks: CHARGE_WARNING_TICKS, angle, what: 'charge', stage: 'marked', to: stripFrom(boss, angle, view.room!, view.walls, BOSS_RADIUS).to, ...(left > 0 ? { left } : {}) };
}

/**
 * One tick of a charge. Returns whether the boss has just reached the end of the last one in a row. Without `starts`
 * it waits at the end of the others until it is told where the next one goes.
 */
export function carryOnCharge(view: GameState, boss: Boss, starts: boolean): boolean {
  const { attack } = boss;
  if (!attack?.to) return false;
  if (attack.stage === 'marked') {
    if (--attack.ticks <= 0) attack.stage = 'running';
    return false;
  }
  if (attack.stage === 'stunned') {
    if (--attack.ticks <= 0) boss.attack = null;
    return false;
  }
  // The ticks go on below zero while it runs: at 0 it has just set off.
  const first = attack.ticks-- === 0;
  const before = { x: boss.x, y: boss.y };
  const left = distance(boss, attack.to);
  const step = rulesOf(view).boss.chargeSpeed * DT;
  const there = left <= step;
  boss.x = there ? attack.to.x : boss.x + ((attack.to.x - boss.x) / left) * step;
  boss.y = there ? attack.to.y : boss.y + ((attack.to.y - boss.y) / left) * step;
  for (const t of view.turrets) {
    if (distance(t, boss) < BOSS_RADIUS + TURRET_RADIUS && (first || distance(t, before) >= BOSS_RADIUS + TURRET_RADIUS)) t.hp -= TURRET_ATTACK_DAMAGE;
  }
  if (there && attack.left) {
    if (starts) beginCharge(view, boss, attack.left - 1);
    return false;
  }
  if (there) Object.assign(attack, { stage: 'stunned', ticks: STUNNED_TICKS });
  return there;
}

/** One tick of the charging beast of a room. Without `starts` it marks no charge. */
export function updateChargeBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  const { speed, chargePause } = rulesOf(view).boss;
  if (boss.attack) {
    carryOnCharge(view, boss, starts);
    if (!boss.attack) boss.shotTicks = chargePause;
    return;
  }
  chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), speed * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  beginCharge(view, boss);
}
