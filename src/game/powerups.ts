import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  PICKUP_LIFETIME_TICKS,
  PICKUP_MIN_SPAWN_DISTANCE,
  PICKUP_RADIUS,
  PICKUP_SPAWN_INTERVAL_TICKS,
  PLAYER_RADIUS,
  SPAWN_ATTEMPTS,
} from './constants';
import { circlesOverlap, distance } from './math';
import { nextRandom } from './rng';
import type { GameState, Vec } from './types';

function randomArenaPoint(state: GameState): Vec {
  return {
    x: PICKUP_RADIUS + nextRandom(state) * (ARENA_WIDTH - 2 * PICKUP_RADIUS),
    y: PICKUP_RADIUS + nextRandom(state) * (ARENA_HEIGHT - 2 * PICKUP_RADIUS),
  };
}

function spawnPickup(state: GameState): void {
  let point = randomArenaPoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && distance(point, state.player) < PICKUP_MIN_SPAWN_DISTANCE; i++) {
    point = randomArenaPoint(state);
  }
  state.pickup = { ...point, ageTicks: 0 };
}

/** Ages, expires, spawns and collects the Shield pickup. */
export function updatePowerUps(state: GameState): void {
  if (state.pickup) {
    state.pickup.ageTicks++;
    if (state.pickup.ageTicks >= PICKUP_LIFETIME_TICKS) state.pickup = null;
  }

  state.pickupTimerTicks++;
  if (state.pickupTimerTicks >= PICKUP_SPAWN_INTERVAL_TICKS) {
    state.pickupTimerTicks = 0;
    if (!state.pickup && !state.player.shielded) spawnPickup(state);
  }

  if (state.pickup && circlesOverlap(state.player, PLAYER_RADIUS, state.pickup, PICKUP_RADIUS)) {
    state.pickup = null;
    state.player.shielded = true;
  }
}
