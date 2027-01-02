import { EXTRA_PLAYER_SCALE, PLAYER_START_SPREAD } from './constants';
import { distance } from './math';
import type { GameState, Member, Vec } from './types';

/** A new member standing at `at` (the map's start point). */
export function createMember(slot: number, name: string, at: Vec): Member {
  return {
    slot,
    name,
    inRun: false,
    out: false,
    outTick: null,
    ready: false,
    x: at.x,
    y: at.y,
    shielded: false,
    shieldTicks: 0,
    sparedTick: null,
    savedTick: null,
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
    mapMenuOpen: false,
    dragCannon: null,
    dragChanged: false,
    pointerWasDown: false,
    turrets: 0,
    lives: 1,
    fullLives: 1,
    killsTowardLife: 0,
    wavesTowardLife: 0,
    placing: null,
    arrivedOn: null,
    glide: null,
    dash: null,
    dashWait: 0,
    heat: 0,
    items: [],
    role: 'hunter',
    weapon: 'pistol',
    worn: {},
    fitted: {},
    purse: 0,
    crafted: [],
    gems: {},
    merged: {},
    shed: [],
    botTicks: 0,
    blastTicks: 0,
    ringTicks: 0,
    level: 1,
    points: { attacks: 0, speed: 0, mana: 0, lives: 0 },
    mana: 0,
    skillTicks: 0,
    denied: null,
    wallVertical: false,
  };
}

/** The lives every run starts with: 1, plus one per Extra Life level. */
export function maxLives(state: Pick<GameState, 'progress'>): number {
  return 1 + state.progress.lifeLevel;
}

/** Still in the arena this run: started it and not hit. (A member who leaves is removed from the list.) */
export function isActive(m: Member): boolean {
  return m.inRun && !m.out;
}

export function activePlayers(state: GameState): Member[] {
  return state.players.filter(isActive);
}

/**
 * The active player closest to `point` (the first one on a tie). Falls back to `point` itself when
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
  return best ?? { x: point.x, y: point.y };
}

/**
 * What enemies go for: the active player or standing turret closest to `point` (players first, so a
 * player wins a tie). With no turrets it is exactly `nearestActive`.
 */
export function nearestTarget(state: GameState, point: Vec): Vec {
  let best: Vec | null = null;
  let bestDist = Infinity;
  for (const m of state.players) {
    if (!isActive(m)) continue;
    const d = distance(point, m);
    if (d < bestDist) {
      best = m;
      bestDist = d;
    }
  }
  for (const t of state.turrets) {
    const d = distance(point, t);
    if (d < bestDist) {
      best = t;
      bestDist = d;
    }
  }
  return best ?? { x: point.x, y: point.y };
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
export function startPosition(index: number, count: number, start: Vec): Vec {
  const cx = start.x;
  const cy = start.y;
  if (count <= 1) return { x: cx, y: cy };
  const a = (2 * Math.PI * index) / count - Math.PI / 2;
  return { x: cx + PLAYER_START_SPREAD * Math.cos(a), y: cy + PLAYER_START_SPREAD * Math.sin(a) };
}

/** Clears the shop screen state of a member (popup, drag, reset confirmation, ready mark). */
export function resetShopUi(m: Member): void {
  m.resetArmed = false;
  m.layoutOpen = false;
  m.mapMenuOpen = false;
  m.dragCannon = null;
  m.dragChanged = false;
  m.ready = false;
}
