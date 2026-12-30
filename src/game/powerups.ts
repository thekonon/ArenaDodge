import {
  BOOST_DURATION_TICKS,
  GRENADE_MAX_HELD,
  LASER_MAX_HELD,
  PICKUP_LIFETIME_TICKS,
  PICKUP_MIN_SPAWN_DISTANCE,
  PICKUP_RADIUS,
  PICKUP_SPAWN_INTERVAL_TICKS,
  PLAYER_RADIUS,
  SPAWN_ATTEMPTS,
} from './constants';
import { circlesOverlap } from './math';
import { activePlayers, distanceToNearestActive } from './members';
import { mapOf, viewOf } from './maps';
import { nextRandom } from './rng';
import type { GameState, Member, PickupKind, Vec } from './types';
import { blockers, distanceToRect, pushOutOfWalls } from './walls';

/** How far inside a player's view an on-screen pickup's centre stays from the view's edges. */
const PICKUP_VIEW_INSET = PICKUP_RADIUS + 20;

/**
 * A random spot for a pickup. On `onscreen` maps: inside a random active player's view (a draw only
 * when more than one is active). Otherwise anywhere on the map.
 */
function randomPickupPoint(state: GameState): Vec {
  const active = activePlayers(state);
  if (mapOf(state).pickups === 'onscreen' && active.length > 0) {
    const m = active.length > 1 ? active[Math.floor(nextRandom(state) * active.length)]! : active[0]!;
    const v = viewOf(state, m);
    return {
      x: v.x + PICKUP_VIEW_INSET + nextRandom(state) * (v.w - 2 * PICKUP_VIEW_INSET),
      y: v.y + PICKUP_VIEW_INSET + nextRandom(state) * (v.h - 2 * PICKUP_VIEW_INSET),
    };
  }
  return {
    x: PICKUP_RADIUS + nextRandom(state) * (mapOf(state).width - 2 * PICKUP_RADIUS),
    y: PICKUP_RADIUS + nextRandom(state) * (mapOf(state).height - 2 * PICKUP_RADIUS),
  };
}

/** How likely each pickup kind is, relative to the others: the Laser is half as likely as any other. */
const KIND_WEIGHTS: readonly (readonly [PickupKind, number])[] = [
  ['shield', 2],
  ['rapidFire', 2],
  ['speed', 2],
  ['grenade', 2],
  ['laser', 1],
];

/**
 * Picks a pickup kind by weight among those eligible: no Shield while every active player is
 * shielded, no Grenade while every active player holds the most grenades, no Laser while every
 * active player holds one. One random draw. Without the Laser all weights are equal, and the pick is
 * exactly the old equal-chance one (k·2 ≤ r·2n < (k+1)·2 is k ≤ r·n < k+1).
 */
export function chooseKind(state: GameState): PickupKind {
  const active = activePlayers(state);
  const allShielded = active.every((m) => m.shielded);
  const allFull = active.every((m) => m.grenades >= GRENADE_MAX_HELD);
  const allArmed = active.every((m) => m.lasers >= LASER_MAX_HELD);
  const eligible = KIND_WEIGHTS.filter(
    ([k]) => !(k === 'shield' && allShielded) && !(k === 'grenade' && allFull) && !(k === 'laser' && allArmed),
  );
  const total = eligible.reduce((sum, [, w]) => sum + w, 0);
  const pick = nextRandom(state) * total;
  let upTo = 0;
  for (const [kind, w] of eligible) {
    upTo += w;
    if (pick < upTo) return kind;
  }
  return eligible[eligible.length - 1]![0];
}

/** How far a pickup's centre stays from every wall: its radius plus a little air. */
const PICKUP_WALL_DISTANCE = PICKUP_RADIUS + 10;

function spawnPickup(state: GameState): void {
  const unfit = (p: Vec) =>
    distanceToNearestActive(state, p) < PICKUP_MIN_SPAWN_DISTANCE ||
    blockers(state).some((w) => distanceToRect(p, w) < PICKUP_WALL_DISTANCE);
  let point = randomPickupPoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && unfit(point); i++) {
    point = randomPickupPoint(state);
  }
  // Every try fell near a player or a wall: never leave it in or on a wall.
  pushOutOfWalls(blockers(state), point, PICKUP_WALL_DISTANCE);
  state.pickup = { ...point, ageTicks: 0, kind: chooseKind(state) };
}

/** Ages, expires, spawns and collects the pickup. */
export function updatePowerUps(state: GameState): void {
  if (state.pickup) {
    state.pickup.ageTicks++;
    if (state.pickup.ageTicks >= PICKUP_LIFETIME_TICKS) state.pickup = null;
  }

  state.pickupTimerTicks++;
  if (state.pickupTimerTicks >= PICKUP_SPAWN_INTERVAL_TICKS) {
    state.pickupTimerTicks = 0;
    if (!state.pickup) spawnPickup(state);
  }

  // The first active player (in player order) touching it takes it; the effect is theirs alone.
  const pickup = state.pickup;
  const taker = pickup && activePlayers(state).find((m) => circlesOverlap(m, PLAYER_RADIUS, pickup, PICKUP_RADIUS));
  if (pickup && taker) {
    collect(taker, pickup.kind);
    state.pickup = null;
  }
}

function collect(p: Member, kind: PickupKind): void {
  if (kind === 'shield') p.shielded = true;
  else if (kind === 'grenade') p.grenades = Math.min(GRENADE_MAX_HELD, p.grenades + 1);
  else if (kind === 'laser') p.lasers = Math.min(LASER_MAX_HELD, p.lasers + 1);
  // Collecting a boost always resets it to the full duration; it never stacks.
  else if (kind === 'rapidFire') p.rapidFireTicks = BOOST_DURATION_TICKS;
  else p.speedBoostTicks = BOOST_DURATION_TICKS;
}

/** Counts every active player's boosts down by one tick. */
export function updateBoosts(state: GameState): void {
  for (const p of activePlayers(state)) {
    if (p.rapidFireTicks > 0) p.rapidFireTicks--;
    if (p.speedBoostTicks > 0) p.speedBoostTicks--;
  }
}
