/** The volcano's enemies: fire hounds in packs, fire spitters with fans of fireballs, and magma golems that leave lava. All take far more damage than others. Only the server lets spitters begin and golems leave something. */
import { DT, SHOOTER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { nearestTarget } from '../game/members';
import type { GameState, KingdomKind, Shooter } from '../game/types';
import { chaseStep } from '../game/walls';
import { fanOf } from './fireballs';
import { FROST_MARK_TICKS, nearestPlayerSeen } from './frostEnemies';

/** Units per second: a player without buffs walks 240. */
export const HOUND_SPEED = 260;
export const GOLEM_SPEED = 80;
export const SPITTER_SPEED = 80;
export const SPITTER_STOPS = 400;
export const SPITTER_REACH = 600;
/** From one fan to the next, and how long it swells before. */
export const SPITTER_EVERY_TICKS = 2.5 * TICKS_PER_SECOND;
export const SPITTER_SWELL_TICKS = TICKS_PER_SECOND / 2;
const FAN = 5;
/** 15 degrees between two fireballs. */
const FAN_APART = Math.PI / 12;
/** From its middle to its outermost ones. */
export const FAN_HALF = ((FAN - 1) / 2) * FAN_APART;
export const GOLEM_LAVA_TICKS = 6 * TICKS_PER_SECOND;

const FIRE_KINDS: readonly (KingdomKind | undefined)[] = ['hound', 'spitter', 'golem'];
export const isFireKind = (kind: KingdomKind | undefined): boolean => FIRE_KINDS.includes(kind);

/** One tick of a hound or golem: they only run at whoever is nearest. */
export function updateFireRunner(view: GameState, foe: Shooter): void {
  chaseStep(view, foe, SHOOTER_RADIUS, 'small', nearestTarget(view, foe), (foe.kind === 'hound' ? HOUND_SPEED : GOLEM_SPEED) * DT);
}

/** One tick of a spitter. */
export function updateSpitter(view: GameState, spitter: Shooter, starts: boolean): void {
  if (spitter.shotTicks > 0) spitter.shotTicks--;
  if (spitter.attack) {
    if (--spitter.attack.ticks > 0) return;
    view.shooterShots = [...view.shooterShots, ...fanOf(spitter, spitter.attack.angle, FAN, FAN_APART)];
    spitter.attack = null;
    return;
  }
  if (!nearestPlayerSeen(view, spitter, SPITTER_STOPS)) chaseStep(view, spitter, SHOOTER_RADIUS, 'small', nearestTarget(view, spitter), SPITTER_SPEED * DT);
  if (spitter.shotTicks > 0 || !starts) return;
  const target = nearestPlayerSeen(view, spitter, SPITTER_REACH);
  if (!target) return;
  spitter.attack = { ticks: SPITTER_SWELL_TICKS, angle: Math.atan2(target.y - spitter.y, target.x - spitter.x) };
  spitter.shotTicks = SPITTER_EVERY_TICKS;
}

/** Only on the server, right after the bullets: lava where a weapon or turret has defeated one of these golems. */
export function leaveLava(state: GameState, before: readonly Shooter[]): void {
  const fallen = before.filter((e) => e.kind === 'golem' && !state.shooters.includes(e));
  // It has struck already: lava alone hurts nobody at once.
  if (fallen.length > 0) state.frost = [...state.frost, ...fallen.map(({ x, y }) => ({ x, y, ticks: FROST_MARK_TICKS + 1, fire: GOLEM_LAVA_TICKS }))];
}
