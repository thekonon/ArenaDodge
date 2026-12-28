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
import { circlesOverlap, distance } from './math';
import { nextRandom } from './rng';
import type { GameState, PickupKind, Vec } from './types';

function randomArenaPoint(state: GameState): Vec {
  return {
    x: PICKUP_RADIUS + nextRandom(state) * (ARENA_WIDTH - 2 * PICKUP_RADIUS),
    y: PICKUP_RADIUS + nextRandom(state) * (ARENA_HEIGHT - 2 * PICKUP_RADIUS),
  };
}

/** Picks a pickup kind with equal chance among those eligible: no Shield while already shielded. */
function chooseKind(state: GameState): PickupKind {
  const eligible: PickupKind[] = state.player.shielded ? ['rapidFire', 'speed'] : ['shield', 'rapidFire', 'speed'];
  return eligible[Math.floor(nextRandom(state) * eligible.length)]!;
}

function spawnPickup(state: GameState): void {
  let point = randomArenaPoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && distance(point, state.player) < PICKUP_MIN_SPAWN_DISTANCE; i++) {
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

  if (state.pickup && circlesOverlap(state.player, PLAYER_RADIUS, state.pickup, PICKUP_RADIUS)) {
    collect(state, state.pickup.kind);
    state.pickup = null;
  }
}

function collect(state: GameState, kind: PickupKind): void {
  const p = state.player;
  if (kind === 'shield') p.shielded = true;
  // Collecting a boost always resets it to the full duration; it never stacks.
  else if (kind === 'rapidFire') p.rapidFireTicks = BOOST_DURATION_TICKS;
  else p.speedBoostTicks = BOOST_DURATION_TICKS;
}

/** Counts active boosts down by one tick. */
export function updateBoosts(state: GameState): void {
  const p = state.player;
  if (p.rapidFireTicks > 0) p.rapidFireTicks--;
  if (p.speedBoostTicks > 0) p.speedBoostTicks--;
}
