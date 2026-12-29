import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_EVERY_WAVES,
  BOSS_HP_PER_WAVE,
  BOSS_RADIUS,
  BOSS_SHOT_INTERVAL_TICKS,
  CLEARED_WAVE_SECONDS,
  DT,
  ENEMY_BASE_SPEED,
  ENEMY_MAX_SPEED,
  ENEMY_BASE_RADIUS,
  ENEMY_MAX_TIER,
  ENEMY_MIN_SPAWN_DISTANCE,
  ENEMY_RADIUS_PER_TIER,
  ENEMY_SPEED_PER_WAVE,
  SPAWN_ATTEMPTS,
  TICKS_PER_SECOND,
  TIER_UNLOCK_EVERY_WAVES,
  WAVE_DURATION_TICKS,
} from './constants';
import { distanceToNearestActive, nearestActive, playerScale } from './members';
import { nextRandom } from './rng';
import type { EnemyTier, GameState, Vec } from './types';

/** Enemies in wave N for a run of P players: round((2 + 2N) × (1 + 0.5 × (P − 1))). */
export function enemyCountForWave(wave: number, players = 1): number {
  return Math.round((2 + 2 * wave) * playerScale(players));
}

/** Boss health on wave N for a run of P players: round(10 × N × (1 + 0.5 × (P − 1))). */
export function bossHpForWave(wave: number, players = 1): number {
  return Math.round(BOSS_HP_PER_WAVE * wave * playerScale(players));
}

export function enemySpeedForWave(wave: number): number {
  return Math.min(ENEMY_MAX_SPEED, ENEMY_BASE_SPEED + ENEMY_SPEED_PER_WAVE * (wave - 1));
}

export function enemyRadius(tier: EnemyTier): number {
  return ENEMY_BASE_RADIUS + ENEMY_RADIUS_PER_TIER * tier;
}

/** Highest tier that can spawn in a wave: 1 for waves 1–2, 2 for 3–4, 3 for 5–6, 4 from wave 7. */
export function maxTierForWave(wave: number): EnemyTier {
  return Math.min(ENEMY_MAX_TIER, 1 + Math.floor((wave - 1) / TIER_UNLOCK_EVERY_WAVES)) as EnemyTier;
}

/**
 * Random tier from 1..maxTier, where tier k has weight maxTier − k + 1 (lower tiers are commoner).
 * Makes no RNG draw when only tier 1 is possible, so waves 1–2 spawn exactly as before tiers existed.
 */
export function pickTier(state: GameState, maxTier: EnemyTier): EnemyTier {
  if (maxTier === 1) return 1;
  const total = (maxTier * (maxTier + 1)) / 2;
  let r = nextRandom(state) * total;
  for (let tier = 1; tier < maxTier; tier++) {
    r -= maxTier - tier + 1;
    if (r < 0) return tier as EnemyTier;
  }
  return maxTier;
}

/** A random point on the arena edge, inset by radius r so the enemy is fully inside. */
function randomEdgePoint(state: GameState, r: number): Vec {
  const w = ARENA_WIDTH - 2 * r;
  const h = ARENA_HEIGHT - 2 * r;
  let t = nextRandom(state) * 2 * (w + h);
  if (t < w) return { x: r + t, y: r }; // top
  t -= w;
  if (t < h) return { x: r + w, y: r + t }; // right
  t -= h;
  if (t < w) return { x: r + w - t, y: r + h }; // bottom
  t -= w;
  return { x: r, y: r + h - t }; // left
}

/** An edge point at least ENEMY_MIN_SPAWN_DISTANCE from every active player, when the attempts allow. */
function spawnPointAwayFromPlayers(state: GameState, r: number): Vec {
  let point = randomEdgePoint(state, r);
  for (let i = 1; i < SPAWN_ATTEMPTS && distanceToNearestActive(state, point) < ENEMY_MIN_SPAWN_DISTANCE; i++) {
    point = randomEdgePoint(state, r);
  }
  return point;
}

/** Removes the previous wave's enemies and spawns the current wave's; every 5th wave adds a boss. */
export function spawnWave(state: GameState): void {
  state.enemies = [];
  state.boss = null;
  const count = enemyCountForWave(state.wave, state.runPlayerCount);
  const maxTier = maxTierForWave(state.wave);
  for (let i = 0; i < count; i++) {
    // Tier first, so the spawn inset can use that tier's radius.
    const tier = pickTier(state, maxTier);
    state.enemies.push({ ...spawnPointAwayFromPlayers(state, enemyRadius(tier)), tier });
  }
  // Last, so the usual enemies get the same RNG draws as on a wave without a boss.
  if (state.wave % BOSS_EVERY_WAVES === 0) {
    const hp = bossHpForWave(state.wave, state.runPlayerCount);
    state.boss = { ...spawnPointAwayFromPlayers(state, BOSS_RADIUS), hp, maxHp: hp, shotTicks: BOSS_SHOT_INTERVAL_TICKS };
  }
}

/** Advances the wave timer, which stands still while a boss is alive. Returns true when a new wave started this tick. */
export function advanceWave(state: GameState): boolean {
  if (state.boss) return false;
  state.waveTicks++;
  if (state.waveTicks < WAVE_DURATION_TICKS) return false;
  state.wave++;
  state.waveTicks = 0;
  spawnWave(state);
  return true;
}

/**
 * When every enemy of the wave is gone, cuts the time left to CLEARED_WAVE_SECONDS.
 * Never adds time: with that much or less already left, the wave is unchanged.
 */
export function shortenClearedWave(state: GameState): void {
  if (state.enemies.length > 0 || state.boss) return;
  const clearedTicks = CLEARED_WAVE_SECONDS * TICKS_PER_SECOND;
  if (WAVE_DURATION_TICKS - state.waveTicks > clearedTicks) state.waveTicks = WAVE_DURATION_TICKS - clearedTicks;
}

/** Every enemy moves straight toward the nearest active player. */
export function moveEnemies(state: GameState): void {
  const step = enemySpeedForWave(state.wave) * DT;
  for (const enemy of state.enemies) {
    const target = nearestActive(state, enemy);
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
