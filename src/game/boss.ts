import { creditKill } from './lives';
import {
  BOSS_RADIUS,
  BOSS_BONUS_PER_WAVE,
  BOSS_SHOT_INTERVAL_TICKS,
  BOSS_SHOT_RADIUS,
  BOSS_SHOT_SPEED,
  BOSS_SHOT_SPREAD_DEG,
  BOSS_SHOTS_PER_VOLLEY,
  BOSS_SPEED,
  CLEARED_WAVE_SECONDS,
  DT,
  TICKS_PER_SECOND,
  WAVE_DURATION_TICKS,
} from './constants';
import { nearestTarget } from './members';
import { pickTeleport } from './teleport';
import { nextRandom } from './rng';
import type { BossShot, GameState } from './types';
import { type GameMap, mapOf } from './maps';
import { chaseStep, clearLine } from './walls';
import { bossShotHitsTurret } from './turrets';
import { shotHitsBuiltWall } from './builtWalls';

function isShotOutside(s: BossShot, map: GameMap): boolean {
  return (
    s.x < -BOSS_SHOT_RADIUS ||
    s.y < -BOSS_SHOT_RADIUS ||
    s.x > map.width + BOSS_SHOT_RADIUS ||
    s.y > map.height + BOSS_SHOT_RADIUS
  );
}

/** Fires one volley from the boss centre: each shot aims at the nearest active player or turret, turned by its own random ±spread. */
function fireVolley(state: GameState): void {
  const boss = state.boss!;
  const target = nearestTarget(state, boss);
  const toPlayer = Math.atan2(target.y - boss.y, target.x - boss.x);
  const spread = (BOSS_SHOT_SPREAD_DEG * Math.PI) / 180;
  for (let i = 0; i < BOSS_SHOTS_PER_VOLLEY; i++) {
    const angle = toPlayer + (nextRandom(state) * 2 - 1) * spread;
    state.bossShots.push({
      x: boss.x,
      y: boss.y,
      vx: Math.cos(angle) * BOSS_SHOT_SPEED,
      vy: Math.sin(angle) * BOSS_SHOT_SPEED,
    });
  }
}

/**
 * Once per playing tick: moves the boss shots (dropping those that left the arena), then moves the
 * boss toward the player and counts down to its next volley. Shots fired this tick move from the next.
 * Without `volleys` it holds its fire (a browser running ahead can't know the random spread).
 */
export function updateBoss(state: GameState, volleys = true): void {
  const blocked = new Set<BossShot>();
  for (const shot of state.bossShots) {
    const from = { x: shot.x, y: shot.y };
    shot.x += shot.vx * DT;
    shot.y += shot.vy * DT;
    if (!clearLine(state.walls, from, shot, BOSS_SHOT_RADIUS)) blocked.add(shot);
    else if (shotHitsBuiltWall(state, from, shot, BOSS_SHOT_RADIUS) || bossShotHitsTurret(state, shot)) blocked.add(shot);
  }
  const map = mapOf(state);
  state.bossShots = state.bossShots.filter((s) => !blocked.has(s) && !isShotOutside(s, map));

  const boss = state.boss;
  if (!boss) return;
  const step = BOSS_SPEED * DT;
  chaseStep(state, boss, BOSS_RADIUS, 'boss', nearestTarget(state, boss), step);

  boss.shotTicks--;
  if (boss.shotTicks <= 0) {
    if (volleys) fireVolley(state);
    boss.shotTicks = BOSS_SHOT_INTERVAL_TICKS;
  }
}

/**
 * Takes up to `damage` health from the boss and returns how much it took. Each point counts as a hit.
 * At 0 health the boss is removed, the kill bonus is banked and the next wave starts in 3 s
 * (in teleport mode, on another map).
 */
export function damageBoss(state: GameState, damage: number, owner?: number): number {
  const boss = state.boss;
  if (!boss) return 0;
  const applied = Math.min(damage, boss.hp);
  boss.hp -= applied;
  if (boss.dealt !== undefined) boss.dealt += applied;
  if (boss.awake === false) boss.awake = true;
  state.hits += applied;
  if (boss.hp <= 0) {
    state.boss = null;
    // In an adventure there is no wave to end.
    if (state.game === 'adventure') return applied;
    // Defeating the boss is one kill for whoever dealt the last hit.
    creditKill(state, owner);
    state.bossBonus += BOSS_BONUS_PER_WAVE * state.wave;
    state.waveTicks = WAVE_DURATION_TICKS - CLEARED_WAVE_SECONDS * TICKS_PER_SECOND;
    pickTeleport(state);
  }
  return applied;
}
