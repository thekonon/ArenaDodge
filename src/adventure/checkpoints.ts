/** Checkpoints: each defeated arena boss is one. When everyone is dead, the group can go on from the last of them. */
import type { GameState } from '../game/types';
import { arrive } from './adventure';
import { countOf } from './carried';
import { rulesOf } from './difficulty';
import { keepIceWalls } from './frostKing';
import { giveBack } from './items';
import { ADVENTURE_LIVES, revive } from './lives';
import { theWorld } from './theWorld';
import type { Room, Teleport } from './world';

/** The arenas whose bosses are defeated, by number, in that order. (Won fight rooms are in the same list.) */
export const arenasBeaten = (state: Pick<GameState, 'beaten'>): number[] => state.beaten.filter((room) => theWorld()?.rooms[room]?.checkpoint);

/** The arena of the boss that was defeated last, and where players continue after it; null before the first one. */
export function checkpointOf(state: Pick<GameState, 'beaten'>): { room: Room; pad: Teleport } | null {
  const world = theWorld();
  const room = world?.rooms[arenasBeaten(state).at(-1) ?? -1];
  const pad = world?.teleports.find((t) => t.key === room?.checkpoint);
  return room && pad ? { room, pad } : null;
}

/** How often the group can still continue, or null: without limit. */
export function continuesLeft(state: Pick<GameState, 'continues' | 'difficulty'>): number | null {
  const most = rulesOf(state).continues;
  return most === null ? null : Math.max(0, most - state.continues);
}

/** Whether the lost screen offers it. */
export const canContinue = (state: GameState): boolean => state.phase === 'lost' && continuesLeft(state) !== 0 && checkpointOf(state) !== null;

/**
 * Everyone lives again at the checkpoint, with what they had. Only the players change: with nobody in them, rooms go
 * back to how they wait for players on their own.
 */
export function continueAdventure(state: GameState): void {
  const pad = checkpointOf(state)?.pad;
  if (!pad) return;
  giveBack(state);
  for (const m of state.players) {
    revive(m, ADVENTURE_LIVES);
    // Safe for as long as after any teleport.
    m.invulnerableTicks = 0;
    arrive(m, pad, pad);
    m.shielded = countOf(m, 'shield') > 0;
    Object.assign(m, { shieldTicks: 0, sparedTick: null, savedTick: null, placing: null, fireCooldownTicks: 0, botTicks: 0, blastTicks: 0, ringTicks: 0, dashWait: 0 });
  }
  Object.assign(state, { bullets: [], shooterShots: [], bossShots: [], waves: [], playerWaves: [], thrown: [], frost: [], botShots: [] });
  keepIceWalls(state, () => false);
  state.phase = 'playing';
  state.shopTicks = 0;
  state.continues++;
}
