/** Checkpoints: each defeated arena boss is one, and each marked teleport that someone has arrived on. When everyone is dead, the group can go on from the last of them. */
import type { GameState } from '../game/types';
import { arrive } from './adventure';
import { everyone } from './away';
import { activePlayers } from '../game/members';
import { hasShieldPower } from './carried';
import { rulesOf } from './difficulty';
import { keepIceWalls } from './frostKing';
import { giveBack } from './items';
import { livesOf, revive } from './lives';
import { updatePuzzles } from './puzzles';
import { theWorld } from './theWorld';
import type { Room, Teleport } from './world';

/** The arenas whose bosses are defeated, by number, in that order. (Won fight rooms are in the same list.) */
export const arenasBeaten = (state: Pick<GameState, 'beaten'>): number[] => state.beaten.filter((room) => theWorld()?.rooms[room]?.checkpoint);

type Progress = Pick<GameState, 'beaten' | 'reached'>;

/** The rooms of all checkpoints so far, by number, in the order in which they were reached. */
export const checkpoints = (state: Progress): number[] => [...state.reached, ...arenasBeaten(state).filter((room) => !state.reached.includes(room))];

/** Whoever has arrived on a checkpoint's teleport for the first time reaches it for everyone. In `reached` it comes after the arenas won before it. */
export function reachCheckpoints(state: GameState): void {
  const world = theWorld();
  for (const m of activePlayers(state)) {
    if (m.arrivedOn === null) continue;
    const room = world?.rooms.findIndex((r) => r.checkpoint === m.arrivedOn && m.x >= r.x && m.x <= r.x + r.w) ?? -1;
    if (room >= 0 && !state.reached.includes(room)) state.reached = [...checkpoints(state), room];
  }
}

/** The room of the last checkpoint (an arena, or where the teleport is), and where players continue; null before the first one. */
export function checkpointOf(state: Progress): { room: Room; pad: Teleport } | null {
  const world = theWorld();
  const room = world?.rooms[checkpoints(state).at(-1) ?? -1];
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
  // While nobody lives: what isn't solved is as at first, also in the room where they go on.
  updatePuzzles(state);
  for (const m of everyone(state)) {
    revive(m, livesOf(m));
    // Safe for as long as after any teleport.
    m.invulnerableTicks = 0;
    arrive(m, pad, pad);
    m.shielded = hasShieldPower(m);
    Object.assign(m, { shieldTicks: 0, sparedTick: null, savedTick: null, placing: null, fireCooldownTicks: 0, botTicks: 0, blastTicks: 0, ringTicks: 0, dashWait: 0, skillTicks: 0, denied: null, heat: 0 });
  }
  Object.assign(state, { bullets: [], shooterShots: [], bossShots: [], waves: [], playerWaves: [], thrown: [], frost: [], botShots: [], stabs: [] });
  keepIceWalls(state, () => false);
  state.phase = 'playing';
  state.shopTicks = 0;
  state.continues++;
}
