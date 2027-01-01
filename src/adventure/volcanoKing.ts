/** The Volcano King: volcanoes under players, burning fissures, a rain of rocks and charges in turn. Weakened, his charges end in fireballs, and on Medium and Hard volcanoes come with the fissures. Only the server chooses the places. */
import { BOSS_RADIUS, DT, TICKS_PER_SECOND } from '../game/constants';
import { activePlayers, nearestTarget } from '../game/members';
import type { Boss, GameState } from '../game/types';
import { chaseStep } from '../game/walls';
import { arenaPlaces } from './arena';
import { beginCharge, carryOnCharge } from './chargeBoss';
import { rulesOf } from './difficulty';
import { fireballsFrom } from './fireballs';
import { FROST_MARK_TICKS } from './frostEnemies';
import { markCircles, ROUND_TICKS } from './frostKing';
import { ROCK_LAVA_TICKS } from './heat';
import { beginLasers, carryOnLasers, LASER_FIRE_TICKS } from './laserBoss';
import { theWorld } from './theWorld';
import type { Room } from './world';

/** How long a volcano stands. */
export const VOLCANO_TICKS = 8 * TICKS_PER_SECOND;
const CHARGE_FIREBALLS = 12;

const placesIn = (view: GameState) => {
  const world = theWorld()!;
  return arenaPlaces(world, world.rooms.indexOf(view.room as Room));
};
const raise = (view: GameState, count: number): void => markCircles(view, placesIn(view), activePlayers(view), count, { fire: VOLCANO_TICKS, volcano: true });
const letRain = (view: GameState): void => markCircles(view, placesIn(view), activePlayers(view), rulesOf(view).boss.circles, { fire: ROCK_LAVA_TICKS });

const ATTACKS: readonly ((view: GameState, boss: Boss) => void)[] = [
  (view, boss) => {
    boss.attack = { ticks: FROST_MARK_TICKS, angle: 0, what: 'volcanoes' };
    raise(view, rulesOf(view).boss.volcanoes);
  },
  (view, boss) => beginLasers(view, boss),
  (view, boss) => {
    const left = rulesOf(view).boss.rounds - 1;
    boss.attack = { ticks: left * ROUND_TICKS + FROST_MARK_TICKS, angle: 0, what: 'rocks', left };
    letRain(view);
  },
  (view, boss) => beginCharge(view, boss),
];

function carryOn(view: GameState, boss: Boss, starts: boolean): void {
  const attack = boss.attack!;
  switch (attack.what) {
    case 'charge':
      if (carryOnCharge(view, boss, starts) && starts && boss.weakened) view.shooterShots = [...view.shooterShots, ...fireballsFrom(boss, CHARGE_FIREBALLS, boss.x + boss.y)];
      return;
    case 'volcanoes':
    case 'rocks':
      attack.ticks--;
      if (attack.what === 'rocks' && starts && attack.left && attack.ticks === (attack.left - 1) * ROUND_TICKS + FROST_MARK_TICKS) {
        attack.left--;
        letRain(view);
      }
      if (attack.ticks <= 0) boss.attack = null;
      return;
    default:
      carryOnLasers(view, boss);
      // Under players only: whoever has left the fissures has to go on.
      if (starts && boss.weakened && rulesOf(view).boss.doubleAttacks && attack.ticks === LASER_FIRE_TICKS) raise(view, view.players.length);
  }
}

/** One tick of the Volcano King of a room. Without `starts` he begins no attack. */
export function updateVolcanoKing(view: GameState, starts: boolean): void {
  const boss = view.boss!;
  const { speed, mainPause } = rulesOf(view).boss;
  if (boss.attack) {
    carryOn(view, boss, starts);
    if (!boss.attack) boss.shotTicks = mainPause;
    return;
  }
  chaseStep(view, boss, BOSS_RADIUS, 'boss', nearestTarget(view, boss), speed * DT);
  if (--boss.shotTicks > 0 || !starts) return;
  const next = boss.next ?? 0;
  ATTACKS[next]!(view, boss);
  boss.next = (next + 1) % ATTACKS.length;
}
