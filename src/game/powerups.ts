import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOOST_DURATION_TICKS,
  GRENADE_MAX_HELD,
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
import { distanceToRect, pushOutOfWalls } from './walls';

function randomArenaPoint(state: GameState): Vec {
  return {
    x: PICKUP_RADIUS + nextRandom(state) * (ARENA_WIDTH - 2 * PICKUP_RADIUS),
    y: PICKUP_RADIUS + nextRandom(state) * (ARENA_HEIGHT - 2 * PICKUP_RADIUS),
  };
}

/**
 * Picks a pickup kind with equal chance among those eligible: no Shield while every active player is
 * shielded, no Grenade while every active player holds the most grenades.
 */
function chooseKind(state: GameState): PickupKind {
  const active = activePlayers(state);
  const allShielded = active.every((m) => m.shielded);
  const allFull = active.every((m) => m.grenades >= GRENADE_MAX_HELD);
  const eligible = (['shield', 'rapidFire', 'speed', 'grenade'] as const).filter(
    (k) => !(k === 'shield' && allShielded) && !(k === 'grenade' && allFull),
  );
  return eligible[Math.floor(nextRandom(state) * eligible.length)]!;
}

/** How far a pickup's centre stays from every wall: its radius plus a little air. */
const PICKUP_WALL_DISTANCE = PICKUP_RADIUS + 10;

function spawnPickup(state: GameState): void {
  const unfit = (p: Vec) =>
    distanceToNearestActive(state, p) < PICKUP_MIN_SPAWN_DISTANCE ||
    state.walls.some((w) => distanceToRect(p, w) < PICKUP_WALL_DISTANCE);
  let point = randomArenaPoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && unfit(point); i++) {
    point = randomArenaPoint(state);
  }
  // Every try fell near a player or a wall: never leave it in or on a wall.
  pushOutOfWalls(state.walls, point, PICKUP_WALL_DISTANCE);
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
