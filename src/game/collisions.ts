import {
  BOSS_RADIUS,
  BOSS_SHOT_RADIUS,
  LIFE_INVULNERABLE_TICKS,
  PLAYER_RADIUS,
  SHIELD_INVULNERABLE_TICKS,
  SHOOTER_RADIUS,
  SHOOTER_SHOT_HALF_WIDTH,
} from './constants';
import { enemyRadius } from './enemies';
import { circlesOverlap, closestOnSegment } from './math';
import { shotTail } from './shooters';
import { activePlayers } from './members';
import { endRun } from './shop';
import type { GameState, Member } from './types';

/**
 * Takes one hit for the player if anything can: the shield first (1 s of safety), else a spare life
 * (2 s of safety). Returns true when it was taken, so whatever hit them is removed (the boss stays);
 * false when the hit puts the player out (no shield, last life).
 */
function absorb(p: Member): boolean {
  if (p.shielded) {
    p.shielded = false;
    p.invulnerableTicks = SHIELD_INVULNERABLE_TICKS;
    return true;
  }
  if (p.lives >= 2) {
    p.lives--;
    p.invulnerableTicks = LIFE_INVULNERABLE_TICKS;
    return true;
  }
  return false;
}

/**
 * One player's contact with enemies, shooters, the boss, boss shots and shooter shots. The shield or
 * a spare life absorbs one hit (removing the enemy, shooter or shot; the boss stays), the safety
 * window that follows covers them all, and otherwise the player is out. Returns whether they were put out.
 */
function resolvePlayer(state: GameState, p: Member): boolean {
  if (p.invulnerableTicks > 0) p.invulnerableTicks--;

  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i]!;
    if (!circlesOverlap(p, PLAYER_RADIUS, enemy, enemyRadius(enemy.tier))) continue;
    if (p.invulnerableTicks > 0 || enemy.harmless) continue;
    if (absorb(p)) {
      state.enemies.splice(i, 1);
      i--;
      continue;
    }
    return true;
  }

  for (let i = 0; i < state.shooters.length; i++) {
    if (!circlesOverlap(p, PLAYER_RADIUS, state.shooters[i]!, SHOOTER_RADIUS)) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(p)) {
      state.shooters.splice(i, 1);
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

  // A shooter shot is a short segment: it touches when the player's circle comes within its half width.
  for (let i = 0; i < state.shooterShots.length; i++) {
    const shot = state.shooterShots[i]!;
    if (closestOnSegment(p, shotTail(shot), shot).dist >= PLAYER_RADIUS + SHOOTER_SHOT_HALF_WIDTH) continue;
    if (p.invulnerableTicks > 0) continue;
    if (absorb(p)) {
      state.shooterShots.splice(i, 1);
      i--;
      continue;
    }
    return true;
  }
  return false;
}

/** One hit from something that isn't an enemy or a shot, taken like those. Returns whether it put the player out. */
export function takeHit(state: GameState, p: Member): boolean {
  if (p.invulnerableTicks > 0 || absorb(p)) return false;
  putOut(state, p);
  return true;
}

function putOut(state: GameState, p: Member): void {
  p.out = true;
  p.outTick = state.runTicks;
}

/** Resolves contact for every active player, in player order. Returns those who were put out by it. */
export function resolveHits(state: GameState): Member[] {
  const hit = activePlayers(state).filter((p) => resolvePlayer(state, p));
  for (const p of hit) putOut(state, p);
  return hit;
}

/**
 * The same in a run: a player who is hit is out for the run (unless revived); when no player is left
 * (in solo: the only one is out), the run ends.
 */
export function resolveEnemyCollisions(state: GameState): void {
  resolveHits(state);
  endRunIfEveryoneOut(state);
}

/** Ends the run if it is being played and no active player is left. */
export function endRunIfEveryoneOut(state: GameState): void {
  if (state.phase === 'playing' && activePlayers(state).length === 0) endRun(state);
}
