import { BOSS_RADIUS, BOSS_SHOT_RADIUS, PLAYER_RADIUS, SHIELD_INVULNERABLE_TICKS } from './constants';
import { enemyRadius } from './enemies';
import { circlesOverlap } from './math';
import { endRun } from './shop';
import type { GameState } from './types';

/**
 * Uses up the shield for one hit if the player has it (starting the safety window) and returns true;
 * returns false when the hit should end the run.
 */
function absorb(state: GameState): boolean {
  const p = state.player;
  if (!p.shielded) return false;
  p.shielded = false;
  p.invulnerableTicks = SHIELD_INVULNERABLE_TICKS;
  return true;
}

/**
 * Resolves contact with enemies, then the boss, then boss shots. The shield absorbs one hit (removing
 * an enemy whatever its tier, or a shot; the boss stays), the safety window that follows covers all
 * three, and otherwise the run ends.
 */
export function resolveEnemyCollisions(state: GameState): void {
  const p = state.player;
  if (p.invulnerableTicks > 0) p.invulnerableTicks--;

  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i]!;
    if (!circlesOverlap(p, PLAYER_RADIUS, enemy, enemyRadius(enemy.tier))) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(state)) {
      state.enemies.splice(i, 1);
      i--;
      continue;
    }
    endRun(state);
    return;
  }

  const boss = state.boss;
  if (boss && circlesOverlap(p, PLAYER_RADIUS, boss, BOSS_RADIUS) && p.invulnerableTicks === 0 && !absorb(state)) {
    endRun(state);
    return;
  }

  for (let i = 0; i < state.bossShots.length; i++) {
    if (!circlesOverlap(p, PLAYER_RADIUS, state.bossShots[i]!, BOSS_SHOT_RADIUS)) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(state)) {
      state.bossShots.splice(i, 1);
      i--;
      continue;
    }
    endRun(state);
    return;
  }
}
