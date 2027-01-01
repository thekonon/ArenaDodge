/** Bringing a dead player back by command, from the server's window or in a solo player's own browser console, also after the adventure was lost. */
import type { GameState, Member } from '../game/types';
import { isDead, revive } from './lives';
import { theWorld } from './theWorld';
import { roomAt } from './world';

/** Brings the member back where they died, with all their lives; a lost adventure goes on. Returns what to tell whoever typed it. `who`: their name, or '' for "you". */
export function respawn(state: GameState, m: Member, who = ''): string {
  const [name, are] = who ? [who, 'is'] : ['You', 'are'];
  if (state.game !== 'adventure') return `${name} ${are} playing Survival: only players in an adventure can be respawned.`;
  if (state.phase === 'complete') return 'The adventure is complete: start it again first.';
  if (!isDead(m)) return `${name} ${are} alive: only dead players can be respawned.`;
  const lost = state.phase === 'lost';
  revive(m, m.fullLives);
  state.phase = 'playing';
  state.shopTicks = 0;
  const world = theWorld();
  const room = world && roomAt(world, m);
  return `${name} ${are} back${room ? ` in ${room.id} (${room.title})` : ''} with ${m.lives} lives.${lost ? ' The adventure goes on.' : ''}`;
}
