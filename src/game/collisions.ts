import { ENEMY_RADIUS, PLAYER_RADIUS, SHIELD_INVULNERABLE_TICKS } from './constants';
import { circlesOverlap } from './math';
import { endRun } from './shop';
import type { GameState } from './types';

/** Resolves player–enemy contact: the shield absorbs one hit, otherwise the run ends. */
export function resolveEnemyCollisions(state: GameState): void {
  const p = state.player;
  if (p.invulnerableTicks > 0) p.invulnerableTicks--;

  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i]!;
    if (!circlesOverlap(p, PLAYER_RADIUS, enemy, ENEMY_RADIUS)) continue;
    if (p.invulnerableTicks > 0) continue;
    if (p.shielded) {
      p.shielded = false;
      p.invulnerableTicks = SHIELD_INVULNERABLE_TICKS;
      state.enemies.splice(i, 1);
      i--;
      continue;
    }
    endRun(state);
    return;
  }
}
