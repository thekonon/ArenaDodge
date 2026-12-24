import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  DT,
  ENEMY_BASE_SPEED,
  ENEMY_MAX_SPEED,
  ENEMY_MIN_SPAWN_DISTANCE,
  ENEMY_RADIUS,
  ENEMY_SPEED_PER_WAVE,
  SPAWN_ATTEMPTS,
  WAVE_DURATION_TICKS,
} from './constants';
import { distance } from './math';
import { nextRandom } from './rng';
import type { GameState, Vec } from './types';

export function enemyCountForWave(wave: number): number {
  return 2 + 2 * wave;
}

export function enemySpeedForWave(wave: number): number {
  return Math.min(ENEMY_MAX_SPEED, ENEMY_BASE_SPEED + ENEMY_SPEED_PER_WAVE * (wave - 1));
}

/** A random point on the arena edge, inset by the enemy radius so the enemy is fully inside. */
function randomEdgePoint(state: GameState): Vec {
  const w = ARENA_WIDTH - 2 * ENEMY_RADIUS;
  const h = ARENA_HEIGHT - 2 * ENEMY_RADIUS;
  let t = nextRandom(state) * 2 * (w + h);
  const r = ENEMY_RADIUS;
  if (t < w) return { x: r + t, y: r }; // top
  t -= w;
  if (t < h) return { x: r + w, y: r + t }; // right
  t -= h;
  if (t < w) return { x: r + w - t, y: r + h }; // bottom
  t -= w;
  return { x: r, y: r + h - t }; // left
}

function spawnPointAwayFromPlayer(state: GameState): Vec {
  let point = randomEdgePoint(state);
  for (let i = 1; i < SPAWN_ATTEMPTS && distance(point, state.player) < ENEMY_MIN_SPAWN_DISTANCE; i++) {
    point = randomEdgePoint(state);
  }
  return point;
}

/** Removes the previous wave's enemies and spawns the current wave's. */
export function spawnWave(state: GameState): void {
  state.enemies = [];
  const count = enemyCountForWave(state.wave);
  for (let i = 0; i < count; i++) state.enemies.push(spawnPointAwayFromPlayer(state));
}

/** Advances the wave timer. Returns true when a new wave started this tick. */
export function advanceWave(state: GameState): boolean {
  state.waveTicks++;
  if (state.waveTicks < WAVE_DURATION_TICKS) return false;
  state.wave++;
  state.waveTicks = 0;
  spawnWave(state);
  return true;
}

export function moveEnemies(state: GameState): void {
  const step = enemySpeedForWave(state.wave) * DT;
  const target = state.player;
  for (const enemy of state.enemies) {
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= step) {
      enemy.x = target.x;
      enemy.y = target.y;
    } else {
      enemy.x += (dx / dist) * step;
      enemy.y += (dy / dist) * step;
    }
  }
}
