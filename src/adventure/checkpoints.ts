/** Checkpoints: each defeated arena boss is one, and each marked teleport that someone has arrived on. When everyone is dead, the group can always go on: from the last of them, right before the boss they have met since, or from the start. */
import { mapOf } from '../game/maps';
import { activePlayers, startPosition } from '../game/members';
import type { GameState, Member } from '../game/types';
import { arrive } from './adventure';
import { everyone } from './away';
import { hasShieldPower } from './carried';
import { isSpecialBoss } from './enemies';
import { keepIceWalls } from './frostKing';
import { giveBack } from './items';
import { livesOf, revive } from './lives';
import { updatePuzzles } from './puzzles';
import { entrances } from './sendTo';
import { theWorld } from './theWorld';
import { inRoomArea, type Room, type Teleport } from './world';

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
    if (room < 0 || state.reached.includes(room)) continue;
    state.reached = [...checkpoints(state), room];
    state.facing = null;
  }
}

/** Someone has just come into a room: if the boss of this arena lives, the group continues before it from now on. */
export function meetBoss(state: GameState, m: Member): void {
  const room = theWorld()?.rooms.findIndex((r) => inRoomArea(r, m)) ?? -1;
  if (state.bosses.some((b) => isSpecialBoss(b) && theWorld()!.enemies[b.id!]!.room === room)) state.facing = room;
}

/** The arena whose boss the group has met since the last checkpoint, and the teleport in the room before that leads there on foot; null if there is none. */
export function bossAhead(state: Pick<GameState, 'facing'>): { room: Room; pad: Teleport } | null {
  const world = theWorld();
  const room = world?.rooms[state.facing ?? -1];
  const entrance = room && entrances(world!)[state.facing!];
  const pad = entrance && world!.teleports.find((t) => t.to === entrance.key && t.portal === undefined);
  return room && pad ? { room, pad } : null;
}

/** The room of the last checkpoint (an arena, or where the teleport is), and where its players continue; null before the first one. */
export function checkpointOf(state: Progress): { room: Room; pad: Teleport } | null {
  const world = theWorld();
  const room = world?.rooms[checkpoints(state).at(-1) ?? -1];
  const pad = world?.teleports.find((t) => t.key === room?.checkpoint);
  return room && pad ? { room, pad } : null;
}

/**
 * Everyone lives again, before the boss they met last, at the checkpoint or at the start, with what they had. Only the players change: with nobody in them, rooms go
 * back to how they wait for players on their own.
 */
export function continueAdventure(state: GameState): void {
  const pad = (bossAhead(state) ?? checkpointOf(state))?.pad;
  giveBack(state);
  // While nobody lives: what isn't solved is as at first, also in the room where they go on.
  updatePuzzles(state);
  for (const [i, m] of everyone(state).entries()) {
    revive(m, livesOf(m));
    // Safe for as long as after any teleport.
    m.invulnerableTicks = 0;
    arrive(m, pad ?? startPosition(i, everyone(state).length, mapOf(state).start), pad);
    m.shielded = hasShieldPower(m);
    Object.assign(m, { shieldTicks: 0, sparedTick: null, savedTick: null, placing: null, fireCooldownTicks: 0, botTicks: 0, blastTicks: 0, ringTicks: 0, dashWait: 0, skillTicks: 0, denied: null, heat: 0 });
  }
  Object.assign(state, { bullets: [], shooterShots: [], bossShots: [], waves: [], playerWaves: [], thrown: [], frost: [], botShots: [], stabs: [] });
  keepIceWalls(state, () => false);
  state.phase = 'playing';
  state.shopTicks = 0;
  state.continues++;
}
