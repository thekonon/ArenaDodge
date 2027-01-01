/** The main boss: lasers, a blast wave and a charge in turn, and with half its health also a wave at the end of each charge, and on Medium and Hard lasers during waves and while it is stunned. */
import { BOSS_RADIUS, DT } from '../game/constants';
import { nearestTarget } from '../game/members';
import type { Boss, GameState } from '../game/types';
import { chaseStep } from '../game/walls';
import { beginCharge, carryOnCharge } from './chargeBoss';
import { rulesOf } from './difficulty';
import { beginLasers, carryOnLasers } from './laserBoss';
import { beginWave, carryOnWave, sendWave } from './waveBoss';

const ATTACKS: readonly ((view: GameState, boss: Boss) => void)[] = [(view, boss) => beginLasers(view, boss), beginWave, (view, boss) => beginCharge(view, boss)];

/** One tick of the main boss of a room. Without `starts` it begins no attack. */
export function updateMainBoss(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  const { speed, mainPause, doubleAttacks } = rulesOf(view).boss;
  const weak = boss.hp <= boss.maxHp / 2;
  // Only while it stands still for as long as these take.
  const alsoLasers = () => {
    if (doubleAttacks && weak) beginLasers(view, boss, 'lasers');
  };
  carryOnLasers(view, boss, 'lasers');
  if (boss.attack) {
    if (boss.attack.what === 'wave') carryOnWave(view, boss);
    else if (boss.attack.what === 'charge') {
      if (carryOnCharge(view, boss, starts) && starts) {
        if (weak) sendWave(view, boss);
        alsoLasers();
      }
    } else carryOnLasers(view, boss);
    if (!boss.attack) boss.shotTicks = mainPause;
    return;
  }
  chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), speed * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  const next = boss.next ?? 0;
  ATTACKS[next]!(view, boss);
  if (boss.attack!.what === 'wave') alsoLasers();
  boss.next = (next + 1) % ATTACKS.length;
}
