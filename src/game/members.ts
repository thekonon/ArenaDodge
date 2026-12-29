import { ARENA_HEIGHT, ARENA_WIDTH, EXTRA_PLAYER_SCALE, PLAYER_START_SPREAD } from './constants';
import { distance } from './math';
import type { GameState, Member, Vec } from './types';

export function createMember(slot: number, name: string): Member {
  return {
    slot,
    name,
    inRun: false,
    out: false,
    ready: false,
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    shielded: false,
    invulnerableTicks: 0,
    rapidFireTicks: 0,
    speedBoostTicks: 0,
    aimDir: { x: 1, y: 0 },
    fireCooldownTicks: 0,
    grenades: 0,
    lasers: 0,
    rank: 0,
    shotsFired: 0,
    resetArmed: false,
    layoutOpen: false,
    dragCannon: null,
    dragChanged: false,
    pointerWasDown: false,
  };
}

/** Still in the arena this run: started it and not hit. (A member who leaves is removed from the list.) */
export function isActive(m: Member): boolean {
  return m.inRun && !m.out;
}

export function activePlayers(state: GameState): Member[] {
  return state.players.filter(isActive);
}

/**
 * The active player closest to `point` (the first one on a tie). Falls back to the arena centre when
 * none is active, which only happens outside a run.
 */
export function nearestActive(state: GameState, point: Vec): Vec {
  let best: Member | null = null;
  let bestDist = Infinity;
  for (const m of state.players) {
    if (!isActive(m)) continue;
    const d = distance(point, m);
    if (d < bestDist) {
      best = m;
      bestDist = d;
    }
  }
  return best ?? { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 };
}

/** The distance from `point` to the nearest active player (Infinity when none is active). */
export function distanceToNearestActive(state: GameState, point: Vec): number {
  let best = Infinity;
  for (const m of state.players) if (isActive(m)) best = Math.min(best, distance(point, m));
  return best;
}

/** How much a run's waves are scaled up for its P players: 1 + 0.5 × (P − 1), exactly 1 in solo. */
export function playerScale(playerCount: number): number {
  return 1 + EXTRA_PLAYER_SCALE * (Math.max(1, playerCount) - 1);
}

/** Start positions for P players: the centre for one, else evenly spread on a small circle around it. */
export function startPosition(index: number, count: number): Vec {
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;
  if (count <= 1) return { x: cx, y: cy };
  const a = (2 * Math.PI * index) / count - Math.PI / 2;
  return { x: cx + PLAYER_START_SPREAD * Math.cos(a), y: cy + PLAYER_START_SPREAD * Math.sin(a) };
}

/** Clears the shop screen state of a member (popup, drag, reset confirmation, ready mark). */
export function resetShopUi(m: Member): void {
  m.resetArmed = false;
  m.layoutOpen = false;
  m.dragCannon = null;
  m.dragChanged = false;
  m.ready = false;
}
