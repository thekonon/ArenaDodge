import { BOSS_RADIUS, BOSS_SHOT_RADIUS, PLAYER_RADIUS, SHIELD_INVULNERABLE_TICKS } from './constants';
import { enemyRadius } from './enemies';
import { circlesOverlap } from './math';
import { activePlayers } from './members';
import { endRun } from './shop';
import type { GameState, Member } from './types';

/**
 * Uses up the shield for one hit if the player has it (starting the safety window) and returns true;
 * returns false when the hit puts the player out.
 */
function absorb(p: Member): boolean {
  if (!p.shielded) return false;
  p.shielded = false;
  p.invulnerableTicks = SHIELD_INVULNERABLE_TICKS;
  return true;
}

/**
 * One player's contact with enemies, then the boss, then boss shots. The shield absorbs one hit
 * (removing an enemy whatever its tier, or a shot; the boss stays), the safety window that follows
 * covers all three, and otherwise the player is out. Returns whether they were put out.
 */
function resolvePlayer(state: GameState, p: Member): boolean {
  if (p.invulnerableTicks > 0) p.invulnerableTicks--;

  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i]!;
    if (!circlesOverlap(p, PLAYER_RADIUS, enemy, enemyRadius(enemy.tier))) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(p)) {
      state.enemies.splice(i, 1);
      i--;
      continue;
    }
    return true;
  }

  const boss = state.boss;
  if (boss && circlesOverlap(p, PLAYER_RADIUS, boss, BOSS_RADIUS) && p.invulnerableTicks === 0 && !absorb(p)) {
    return true;
  }

  for (let i = 0; i < state.bossShots.length; i++) {
    if (!circlesOverlap(p, PLAYER_RADIUS, state.bossShots[i]!, BOSS_SHOT_RADIUS)) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(p)) {
      state.bossShots.splice(i, 1);
      i--;
      continue;
    }
    return true;
  }
  return false;
}

/**
 * Resolves contact for every active player, in player order. A player who is hit is out for the
 * run; when no player is left (in solo: the only one is out), the run ends.
 */
export function resolveEnemyCollisions(state: GameState): void {
  for (const p of activePlayers(state)) {
    if (resolvePlayer(state, p)) p.out = true;
  }
  endRunIfEveryoneOut(state);
}

/** Ends the run if it is being played and no active player is left. */
export function endRunIfEveryoneOut(state: GameState): void {
  if (state.phase === 'playing' && activePlayers(state).length === 0) endRun(state);
}
