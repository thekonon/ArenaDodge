/** What an adventure tells a player about lives, doors and dead teammates, as text. */
import { ADVENTURE_LIVES, isDead, needsHeart } from '../adventure/lives';
import { clearedDoorHint } from '../adventure/enemies';
import { atClosedTeleport } from '../adventure/arena';
import { missingKey } from '../adventure/items';
import { countOf } from '../adventure/carried';
import { TICKS_PER_SECOND } from '../game/constants';
import type { GameState, Member } from '../game/types';

/** "♥♡": the lives left, and those lost. */
export const heartsOf = (m: Pick<Member, 'lives'>): string =>
  // More than 6 would run into the buttons and the room's name.
  m.lives > 6 ? `♥ × ${m.lives}` : '♥'.repeat(m.lives) + '♡'.repeat(Math.max(0, ADVENTURE_LIVES - m.lives));

/** Whether the shield power has its shield ready, or in how many seconds; null without the power. */
export const shieldLine = (m: Pick<Member, 'items' | 'shielded' | 'shieldTicks'>): string | null =>
  countOf(m, 'shield') === 0 ? null : m.shielded || m.shieldTicks === 0 ? 'Shield ready' : `Shield in ${Math.ceil(m.shieldTicks / TICKS_PER_SECOND)} s`;

/** The line about what is going on around the member, or null: being dead, a closed door, or a teammate's body. */
export function adventureHint(state: GameState, me: Member): string | null {
  if (isDead(me)) return 'You are dead. A teammate with a heart can bring you back.';
  if (atClosedTeleport(state, me)) return 'No way out: the teleport opens when the boss is defeated.';
  const key = missingKey(state, me);
  if (key) return `Locked. It needs: ${key}`;
  const left = clearedDoorHint(state, me);
  if (left !== null) return `Locked. It opens when all enemies in this room are defeated: ${left} left`;
  const teammate = needsHeart(state, me);
  return teammate && `${teammate.name} is dead. You need a heart to bring them back.`;
}
