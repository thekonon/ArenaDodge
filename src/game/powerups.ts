import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOOST_DURATION_TICKS,
  PICKUP_LIFETIME_TICKS,
  PICKUP_MIN_SPAWN_DISTANCE,
  PICKUP_RADIUS,
  PICKUP_SPAWN_INTERVAL_TICKS,
  PLAYER_RADIUS,
  SPAWN_ATTEMPTS,
} from './constants';
import { circlesOverlap } from './math';
import { activePlayers, distanceToNearestActive } from './members';
import { nextRandom } from './rng';
import type { GameState, Member, PickupKind, Vec } from './types';

function randomArenaPoint(state: GameState): Vec {
  return {
    x: PICKUP_RADIUS + nextRandom(state) * (ARENA_WIDTH - 2 * PICKUP_RADIUS),
    y: PICKUP_RADIUS + nextRandom(state) * (ARENA_HEIGHT - 2 * PICKUP_RADIUS),
  };
}

/** Picks a pickup kind with equal chance among those eligible: no Shield while every active player is shielded. */
function chooseKind(state: GameState): PickupKind {
  const allShielded = activePlayers(state).every((m) => m.shielded);
  const eligible: PickupKind[] = allShielded ? ['rapidFire', 'speed'] : ['shield', 'rapidFire', 'speed'];
  return eligible[Math.floor(nextRandom(state) * eligible.length)]!;
}

function spawnPickup(state: GameState): void {
  let point = randomArenaPoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && distanceToNearestActive(state, point) < PICKUP_MIN_SPAWN_DISTANCE; i++) {
    point = randomArenaPoint(state);
  }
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
