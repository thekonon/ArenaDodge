import { joinAdventure, loseIfNobodyAlive } from '../adventure/adventure';
import { ROLES } from '../adventure/arms';
import { comeBack, goAway } from '../adventure/away';
import { endRunIfEveryoneOut } from './collisions';
import { MAX_GROUP_PLAYERS } from './constants';
import { mapOf } from './maps';
import { cancelWall } from './builtWalls';
import { createMember } from './members';
import type { GameState, Member, PlayerRole } from './types';

/**
 * Adds a member to a group's game, in the lowest free slot. During a run they watch until the next
 * one; an adventure they play at once, as the class `role`. Returns null when the group already has 4 members.
 */
export function addMember(state: GameState, name: string, role: PlayerRole = 'hunter'): Member | null {
  if (state.players.length >= MAX_GROUP_PLAYERS) return null;
  const member = createMember(freeSlot(state), name, mapOf(state).start);
  Object.assign(member, { role, weapon: ROLES[role].first });
  state.players.push(member);
  if (state.game === 'adventure') joinAdventure(state, member);
  return member;
}

/**
 * Removes a member who left. In a run they're out; if no one is left playing, the run ends and its
 * score is banked. Members waiting in the shop no longer wait for their ready mark. In an adventure
 * they can come back (see `src/adventure/away.ts`): returns the number they have until then. `lost`:
 * their connection is gone, rather than that they left.
 */
export function removeMember(state: GameState, slot: number, lost = false): number | null {
  // A wall still being placed is refunded to the shared wallet.
  const leaving = state.players.find((m) => m.slot === slot);
  if (leaving) cancelWall(state, leaving);
  const mark = leaving && state.game === 'adventure' ? goAway(state, leaving, lost) : null;
  state.players = state.players.filter((m) => m.slot !== slot);
  // An adventure goes on while someone is alive, and waits while nobody is here.
  if (state.game === 'survival') endRunIfEveryoneOut(state);
  else loseIfNobodyAlive(state);
  return mark;
}

/** Someone who was gone from an adventure joins again, as they were. Returns null when the group is full. */
export function returnMember(state: GameState, mark: number, name: string): Member | null {
  if (state.players.length >= MAX_GROUP_PLAYERS) return null;
  const m = comeBack(state, mark, freeSlot(state));
  if (m) m.name = name;
  return m;
}

function freeSlot(state: GameState): number {
  let slot = 1;
  while (state.players.some((m) => m.slot === slot)) slot++;
  return slot;
}
