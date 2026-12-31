/** The main boss: lasers, a blast wave and a charge in turn, and with half its health also a wave at the end of each charge. */
import { BOSS_RADIUS, BOSS_SPEED, DT, TICKS_PER_SECOND } from '../game/constants';
import { nearestTarget } from '../game/members';
import type { GameState } from '../game/types';
import { chaseStep } from '../game/walls';
import { beginCharge, carryOnCharge } from './chargeBoss';
import { beginLasers, carryOnLasers } from './laserBoss';
import { beginWave, carryOnWave, sendWave } from './waveBoss';

/** Ticks from the end of an attack to the next warning. */
export const MAIN_PAUSE_TICKS = 2 * TICKS_PER_SECOND;
const ATTACKS = [beginLasers, (_: GameState, boss: Parameters<typeof beginWave>[0]) => beginWave(boss), beginCharge];

/** One tick of the main boss of a room. Without `starts` it begins no attack. */
export function updateMainBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  if (boss.attack) {
    if (boss.attack.what === 'wave') carryOnWave(view, boss);
    else if (boss.attack.what === 'charge') {
      if (carryOnCharge(view, boss) && starts && boss.hp <= boss.maxHp / 2) sendWave(view, boss);
    } else carryOnLasers(view, boss);
    if (!boss.attack) boss.shotTicks = MAIN_PAUSE_TICKS;
    return;
  }
  chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), BOSS_SPEED * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  const next = boss.next ?? 0;
  ATTACKS[next]!(view, boss);
  boss.next = (next + 1) % ATTACKS.length;
}
