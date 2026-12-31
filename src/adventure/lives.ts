/** Lives in an adventure: two for everyone, death, and bringing a teammate back with a heart. */
import { resolveHits } from '../game/collisions';
import { LIFE_INVULNERABLE_TICKS, TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { activePlayers, isActive } from '../game/members';
import type { GameState, Member } from '../game/types';
import { firstOf } from './carried';
import { leaveItems, without } from './items';

export const ADVENTURE_LIVES = 2;
/** Nothing can hurt a player for this long after they arrive somewhere. */
export const ARRIVAL_SAFETY_TICKS = TICKS_PER_SECOND;
/** A dead teammate is brought back by a player whose centre is this close to the body's. */
export const REVIVE_REACH = 30;
/** A little further away, a player without a heart is told that they need one. */
const HEART_HINT_REACH = 45;

/** Dead: a player of this adventure who is out of it until someone brings them back. Their body is where they are. */
export const isDead = (m: Member): boolean => m.inRun && m.out;

/** Hits by enemies and their shots. Whoever loses their last life leaves all but their buffs next to their body. */
export function hurtPlayers(state: GameState): void {
  for (const m of resolveHits(state)) {
    m.lives = 0;
    m.placing = null;
    leaveItems(state, m);
  }
}

/** Every living player with a heart brings back the dead teammates they stand at, one heart each. */
export function bringBack(state: GameState): void {
  for (const m of activePlayers(state)) {
    for (const dead of state.players.filter(isDead)) {
      const heart = firstOf(m.items, 'heart');
      if (heart === undefined) break;
      if (distance(m, dead) > REVIVE_REACH) continue;
      without(m, heart);
      dead.out = false;
      dead.outTick = null;
      dead.lives = ADVENTURE_LIVES;
      dead.invulnerableTicks = LIFE_INVULNERABLE_TICKS;
    }
  }
}

/** The dead teammate the member stands next to without a heart, or null. */
export function needsHeart(state: GameState, m: Member): Member | null {
  if (!isActive(m) || firstOf(m.items, 'heart') !== undefined) return null;
  return state.players.find((d) => isDead(d) && distance(d, m) <= HEART_HINT_REACH) ?? null;
}
