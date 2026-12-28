import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BULLET_RADIUS,
  BULLET_SPEED,
  DT,
  FIRE_INTERVAL_TICKS,
} from './constants';
import { enemyRadius } from './enemies';
import type { GameState, InputState, Vec } from './types';

/** Points the aim from the player toward the cursor; keeps the previous aim if there's no usable cursor. */
export function updateAim(state: GameState, input: InputState): void {
  if (!input.aim) return;
  const dx = input.aim.x - state.player.x;
  const dy = input.aim.y - state.player.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  state.aimDir = { x: dx / length, y: dy / length };
}

/** Ticks between shots: 10 − Attack Speed level, halved (rounded up) while Rapid Fire is active. */
export function currentFireInterval(state: GameState): number {
  const base = FIRE_INTERVAL_TICKS - state.progress.fireLevel;
  return state.player.rapidFireTicks > 0 ? Math.ceil(base / 2) : base;
}

/** Fires one bullet along the aim while Space is held, limited by the tick cooldown. */
export function fire(state: GameState, input: InputState): void {
  if (state.fireCooldownTicks > 0) state.fireCooldownTicks--;
  if (!input.fire || state.fireCooldownTicks > 0) return;
  state.bullets.push({
    x: state.player.x,
    y: state.player.y,
    vx: state.aimDir.x * BULLET_SPEED,
    vy: state.aimDir.y * BULLET_SPEED,
  });
  state.fireCooldownTicks = currentFireInterval(state);
}

function isOutsideArena(b: Vec): boolean {
  return (
    b.x < -BULLET_RADIUS ||
    b.y < -BULLET_RADIUS ||
    b.x > ARENA_WIDTH + BULLET_RADIUS ||
    b.y > ARENA_HEIGHT + BULLET_RADIUS
  );
}

/** Distance from point p to the segment a→b. */
function distanceToSegment(p: Vec, a: Vec, b: Vec): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lengthSq = abx * abx + aby * aby;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lengthSq));
  return Math.hypot(p.x - (a.x + t * abx), p.y - (a.y + t * aby));
}

/**
 * Moves bullets, then resolves hits with a swept test along each bullet's path this tick,
 * so a fast bullet can't skip past an enemy. A bullet hits at most one enemy: a tier-1 enemy is
 * removed, a higher tier drops one tier and keeps chasing.
 */
export function updateBullets(state: GameState): void {
  const survivors = [];
  for (const bullet of state.bullets) {
    const from = { x: bullet.x, y: bullet.y };
    bullet.x += bullet.vx * DT;
    bullet.y += bullet.vy * DT;

    const hitIndex = state.enemies.findIndex(
      (enemy) => distanceToSegment(enemy, from, bullet) < BULLET_RADIUS + enemyRadius(enemy.tier),
    );
    if (hitIndex >= 0) {
      const enemy = state.enemies[hitIndex]!;
      if (enemy.tier > 1) enemy.tier--;
      else state.enemies.splice(hitIndex, 1);
      state.hits++;
      continue;
    }
    if (!isOutsideArena(bullet)) survivors.push(bullet);
  }
  state.bullets = survivors;
}
