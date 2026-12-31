import { joinAdventure, loseIfNobodyAlive } from '../adventure/adventure';
import { leaveItems } from '../adventure/items';
import { endRunIfEveryoneOut } from './collisions';
import { MAX_GROUP_PLAYERS } from './constants';
import { mapOf } from './maps';
import { cancelWall } from './builtWalls';
import { createMember } from './members';
import type { GameState, Member } from './types';

/**
 * Adds a member to a group's game, in the lowest free slot. During a run they watch until the next
 * one; an adventure they play at once. Returns null when the group already has 4 members.
 */
export function addMember(state: GameState, name: string): Member | null {
  if (state.players.length >= MAX_GROUP_PLAYERS) return null;
  const used = new Set(state.players.map((m) => m.slot));
  let slot = 1;
  while (used.has(slot)) slot++;
  const member = createMember(slot, name, mapOf(state).start);
  state.players.push(member);
  if (state.game === 'adventure') joinAdventure(state, member);
  return member;
}

/**
 * Removes a member who left. In a run they're out; if no one is left playing, the run ends and its
 * score is banked. Members waiting in the shop no longer wait for their ready mark.
 */
export function removeMember(state: GameState, slot: number): void {
  // A wall still being placed is refunded to the shared wallet.
  const leaving = state.players.find((m) => m.slot === slot);
  if (leaving) cancelWall(state, leaving);
  if (leaving && state.game === 'adventure') leaveItems(state, leaving);
  state.players = state.players.filter((m) => m.slot !== slot);
  // An adventure goes on while someone is alive, or waits for the next member to start it anew.
  if (state.game === 'survival') endRunIfEveryoneOut(state);
  else loseIfNobodyAlive(state);
}
