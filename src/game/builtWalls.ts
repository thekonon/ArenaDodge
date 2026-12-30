/** Walls the players build: buying and placing one in the pause shop, where it fits, and shots wearing it down. */
import {
  BOSS_RADIUS,
  BUILT_WALL_GAP,
  BUILT_WALL_HP,
  BUILT_WALL_LENGTH,
  BUILT_WALL_MAX,
  BUILT_WALL_THICKNESS,
  PATH_CELL,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
  SHOOTER_RADIUS,
  TURRET_RADIUS,
  WALL_PRICE,
} from './constants';
import { enemyRadius } from './enemies';
import { mapOf } from './maps';
import { activePlayers } from './members';
import type { GameState, InputState, Member, Vec, Wall } from './types';
import { blockers, distanceToRect, gapBetween, splitsAreas, wallHitT } from './walls';

/** How many built walls of the member's stand. */
export function standingWalls(state: GameState, m: Member): number {
  return state.builtWalls.filter((w) => w.owner === m.slot).length;
}

/**
 * Price of a wall for the member now, or why there is none: walls are sold only in the pause shop,
 * and only while fewer than BUILT_WALL_MAX of theirs stand.
 */
export function wallCost(state: GameState, m: Member): number | 'pauseOnly' | 'max' {
  if (!state.paused) return 'pauseOnly';
  if (standingWalls(state, m) >= BUILT_WALL_MAX) return 'max';
  return WALL_PRICE;
}

/** Buys a wall in the pause shop and starts placing it at once. Returns whether it bought. */
export function buyWall(state: GameState, m: Member): boolean {
  const cost = wallCost(state, m);
  if (typeof cost !== 'number' || m.placing !== null || state.progress.coins < cost) return false;
  state.progress.coins -= cost;
  state.progressRevision++;
  m.placing = 'wall';
  m.wallVertical = false;
  // Placing a wall is not being ready: the group waits until it is placed or cancelled.
  m.ready = false;
  return true;
}

/** Gives back what the wall being placed cost and stops placing it. */
export function cancelWall(state: GameState, m: Member): void {
  if (m.placing !== 'wall') return;
  m.placing = null;
  state.progress.coins += WALL_PRICE;
  state.progressRevision++;
}

/** The wall a member would place with the cursor at `aim`: centred on it, its corner snapped to the path grid. */
export function wallGhost(m: Pick<Member, 'wallVertical'>, aim: Vec): Wall {
  const w = m.wallVertical ? BUILT_WALL_THICKNESS : BUILT_WALL_LENGTH;
  const h = m.wallVertical ? BUILT_WALL_LENGTH : BUILT_WALL_THICKNESS;
  return {
    x: Math.round((aim.x - w / 2) / PATH_CELL) * PATH_CELL,
    y: Math.round((aim.y - h / 2) / PATH_CELL) * PATH_CELL,
    w,
    h,
  };
}

/**
 * Whether a wall can stand at `wall`: inside the map, a little clear of every wall and turret, off
 * every player, enemy, shooter, the boss and the pickup, and not cutting any area of the map in two
 * for enemies or the boss.
 */
export function wallFits(state: GameState, wall: Wall): boolean {
  const map = mapOf(state);
  if (wall.x < 0 || wall.y < 0 || wall.x + wall.w > map.width || wall.y + wall.h > map.height) return false;
  if (blockers(state).some((other) => gapBetween(wall, other) < BUILT_WALL_GAP)) return false;
  const things: { p: Vec; r: number }[] = [
    ...state.turrets.map((p) => ({ p, r: TURRET_RADIUS + BUILT_WALL_GAP })),
    ...activePlayers(state).map((p) => ({ p, r: PLAYER_RADIUS })),
    ...state.enemies.map((p) => ({ p, r: enemyRadius(p.tier) })),
    ...state.shooters.map((p) => ({ p, r: SHOOTER_RADIUS })),
    ...(state.boss ? [{ p: state.boss as Vec, r: BOSS_RADIUS }] : []),
    ...(state.pickup ? [{ p: state.pickup as Vec, r: PICKUP_RADIUS }] : []),
  ];
  if (things.some(({ p, r }) => distanceToRect(p, wall) < r)) return false;
  return !splitsAreas(state, wall);
}

/**
 * One pause-shop tick of a member placing a wall: R (or a right-click) turns it, `place` at the aim
 * puts it there if it fits (a miss changes nothing), and Esc cancels with a refund.
 */
export function updateWallPlacement(state: GameState, input: InputState, m: Member): void {
  if (input.close) {
    cancelWall(state, m);
    return;
  }
  if (input.rotate) m.wallVertical = !m.wallVertical;
  if (!input.place || !input.aim) return;
  const wall = wallGhost(m, input.aim);
  if (!wallFits(state, wall)) return;
  // Replaced, never resized in place, so the movement and path caches see a new layout.
  state.builtWalls = [...state.builtWalls, { ...wall, hp: BUILT_WALL_HP, owner: m.slot }];
  m.placing = null;
}

/**
 * An enemy shot (a circle of radius r) moving a→b meeting a built wall: the first one it touches
 * loses 1 HP and is removed at 0. Returns whether one was hit, so the shot is removed.
 */
export function shotHitsBuiltWall(state: GameState, a: Vec, b: Vec, r: number): boolean {
  if (state.builtWalls.length === 0) return false;
  let hit = -1;
  let bestT = Infinity;
  state.builtWalls.forEach((w, i) => {
    const t = wallHitT([w], a, b, r);
    if (t < bestT) {
      bestT = t;
      hit = i;
    }
  });
  if (hit < 0) return false;
  const wall = state.builtWalls[hit]!;
  wall.hp--;
  // Replaced, never resized in place, so the movement and path caches see a new layout.
  if (wall.hp <= 0) state.builtWalls = state.builtWalls.filter((w) => w !== wall);
  return true;
}
