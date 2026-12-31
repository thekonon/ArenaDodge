/** What an adventure tells a player about lives, doors and dead teammates, as text. */
import { ADVENTURE_LIVES, isDead, needsHeart } from '../adventure/lives';
import { clearedDoorHint } from '../adventure/enemies';
import { missingKey } from '../adventure/items';
import type { GameState, Member } from '../game/types';

/** "♥♡": the lives left, and those lost. */
export const heartsOf = (m: Pick<Member, 'lives'>): string => '♥'.repeat(m.lives) + '♡'.repeat(Math.max(0, ADVENTURE_LIVES - m.lives));

/** The line about what is going on around the member, or null: being dead, a closed door, or a teammate's body. */
export function adventureHint(state: GameState, me: Member): string | null {
  if (isDead(me)) return 'You are dead. A teammate with a heart can bring you back.';
  const key = missingKey(state, me);
  if (key) return `Locked. It needs: ${key}`;
  const left = clearedDoorHint(state, me);
  if (left !== null) return `Locked. It opens when all enemies in this room are defeated: ${left} left`;
  const teammate = needsHeart(state, me);
  return teammate && `${teammate.name} is dead. You need a heart to bring them back.`;
}
