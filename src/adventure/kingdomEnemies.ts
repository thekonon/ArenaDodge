/** Each kingdom's own enemies: runners in packs, sentries that fire a laser, and bombers. Only the server lets them begin an attack (`starts`). */
import { DT, PLAYER_RADIUS, SHOOTER_RADIUS, TICKS_PER_SECOND, TURRET_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { distance } from '../game/math';
import { activePlayers, nearestTarget } from '../game/members';
import type { GameState, KingdomKind, Shooter, Vec, Wall } from '../game/types';
import { chaseStep, clearLine } from '../game/walls';
import { isFireKind, updateFireRunner, updateSpitter } from './fireEnemies';
import { SMALL_SNOWBALL_SPEED, SNOWBALL_SPEED, updateGuard, updateMage } from './frostEnemies';
import { inStrips, LASER_FIRE_TICKS, LASER_WARNING_TICKS, stripFrom, type Strip, TURRET_ATTACK_DAMAGE } from './laserBoss';

/** Units per second: a player without buffs walks 240. */
export const RUNNER_SPEED = 210;
/** An awake runner wakes the others this close to it. */
export const PACK_REACH = 300;

export const SENTRY_REACH = 500;
/** Half of its laser's 30 units. */
export const SENTRY_HALF_WIDTH = 15;
/** Ticks from one warning to the next. */
export const SENTRY_EVERY_TICKS = 4 * TICKS_PER_SECOND;

export const BOMBER_SPEED = 100;
/** It stops this close to someone, swells, and is a ring that ends at `BOMB_REACH`. */
export const BOMBER_STOPS = 100;
export const BOMBER_SWELL_TICKS = TICKS_PER_SECOND;
export const BOMB_REACH = 160;

/** The runners, or fire hounds, among these wake their pack, and those wake theirs. */
export function wakePacks(foes: readonly (Vec & { kind?: string; awake?: boolean })[], kind: KingdomKind = 'runner'): void {
  const runners = foes.filter((e) => e.kind === kind);
  const awake = runners.filter((e) => e.awake);
  // The list grows while it is gone through.
  for (const e of awake) {
    for (const other of runners) {
      if (other.awake || distance(e, other) > PACK_REACH) continue;
      other.awake = true;
      awake.push(other);
    }
  }
}

const speedOf = (kind: KingdomKind | undefined): number => (kind === 'snowball' ? SNOWBALL_SPEED : kind === 'small-snowball' ? SMALL_SNOWBALL_SPEED : RUNNER_SPEED);

/** One tick of the runners and snowballs, the only ones in `view.enemies`. */
export function moveRunners(view: GameState): void {
  for (const e of view.enemies) chaseStep(view, e, enemyRadius(e.tier), 'small', nearestTarget(view, e), speedOf(e.kind) * DT);
}

/** The nearest player or turret this close to p with nothing in between, or null. */
function nearestSeen(view: GameState, p: Vec, reach: number): Vec | null {
  return [...activePlayers(view), ...view.turrets]
    .filter((t) => distance(p, t) <= reach && clearLine(view.walls, p, t))
    .reduce<Vec | null>((best, t) => (best && distance(p, best) <= distance(p, t) ? best : t), null);
}

/** The strip a sentry has marked, or fires its laser along; null when it does neither. */
export function sentryStrip(sentry: Shooter, room: Wall, walls: readonly Wall[]): Strip | null {
  if (sentry.kind !== 'sentry' || !sentry.attack) return null;
  return stripFrom(sentry, sentry.attack.angle, room, walls, SENTRY_HALF_WIDTH, SENTRY_REACH);
}
export const sentryFires = (sentry: Shooter): boolean => sentry.kind === 'sentry' && !!sentry.attack && sentry.attack.ticks <= LASER_FIRE_TICKS;

/** One tick of a sentry. */
function updateSentry(view: GameState, sentry: Shooter, starts: boolean): void {
  if (sentry.attack && --sentry.attack.ticks <= 0) sentry.attack = null;
  if (sentry.attack?.ticks === LASER_FIRE_TICKS) {
    const strip = sentryStrip(sentry, view.room!, view.walls)!;
    for (const t of view.turrets) if (inStrips([strip], t, TURRET_RADIUS)) t.hp -= TURRET_ATTACK_DAMAGE;
  }
  if (sentry.shotTicks > 0) sentry.shotTicks--;
  if (sentry.shotTicks > 0 || sentry.attack || !starts) return;
  const target = nearestSeen(view, sentry, SENTRY_REACH);
  if (!target) return;
  sentry.attack = { ticks: LASER_WARNING_TICKS + LASER_FIRE_TICKS, angle: Math.atan2(target.y - sentry.y, target.x - sentry.x) };
  sentry.shotTicks = SENTRY_EVERY_TICKS;
}

/** One tick of a bomber. Returns whether it explodes. */
function updateBomber(view: GameState, bomber: Shooter, starts: boolean): boolean {
  if (bomber.attack) return --bomber.attack.ticks <= 0;
  if (!nearestSeen(view, bomber, BOMBER_STOPS)) chaseStep(view, bomber, SHOOTER_RADIUS, 'small', nearestTarget(view, bomber), BOMBER_SPEED * DT);
  else if (starts) bomber.attack = { ticks: BOMBER_SWELL_TICKS, angle: 0 };
  return false;
}

/** One tick of the sentries, bombers, guards, mages and the volcano's enemies, the only ones in `view.shooters`. Returns the bombers that are gone. */
export function updateKingdomShooters(view: GameState, starts: boolean): Shooter[] {
  const gone = view.shooters.filter((e) => {
    if (e.kind === 'bomber') return updateBomber(view, e, starts);
    if (e.kind === 'guard') updateGuard(view, e);
    else if (e.kind === 'mage') updateMage(view, e, starts);
    else if (e.kind === 'spitter') updateSpitter(view, e, starts);
    else if (isFireKind(e.kind)) updateFireRunner(view, e);
    else updateSentry(view, e, starts);
    return false;
  });
  if (gone.length > 0) view.waves = [...view.waves, ...gone.map(({ x, y }) => ({ x, y, radius: PLAYER_RADIUS, reach: BOMB_REACH }))];
  return gone;
}
