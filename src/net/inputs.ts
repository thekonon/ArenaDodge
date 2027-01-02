/** How a member's inputs follow each other, shared by the server and the browser's own copy of the run. */
import type { InputState } from '../game/types';

/** Keys that count for a single tick: a press is used once, and never lost when inputs are merged. */
const ONE_TICK_FLAGS = ['action', 'buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'layout', 'mapMenu', 'teleport', 'close', 'reset', 'grenade', 'laser', 'dash', 'skill', 'pause', 'buy6', 'buy7', 'buy8', 'buy9', 'buy0', 'turret', 'turretTap', 'rotate', 'place'] as const;

/** More drops, or uses of gear, than this at once are no player's. */
const MAX_DROPS = 32;

/** The input as the game uses it after `prev`: without a cursor position, the last one stays. */
export function followInput(prev: InputState, input: InputState): InputState {
  // The sticks (move, aimDir) are held values like the keys: each input replaces them.
  return { ...input, aim: input.aim ?? prev.aim, move: input.move ?? null, aimDir: input.aimDir ?? null };
}

/** Two inputs in a row as one: the later held values, and every single press of both. */
export function mergeInputs(first: InputState, second: InputState): InputState {
  const merged = followInput(first, second);
  for (const flag of ONE_TICK_FLAGS) merged[flag] = first[flag] || second[flag];
  // Every press, in order.
  if (first.drop) merged.drop = [...first.drop, ...(second.drop ?? [])].slice(0, MAX_DROPS);
  if (first.gear) merged.gear = [...first.gear, ...(second.gear ?? [])].slice(0, MAX_DROPS);
  return merged;
}

/** What stays of an input when nothing new has arrived: everything held, without the single presses. */
export function heldInput(input: InputState): InputState {
  const held = { ...input };
  for (const flag of ONE_TICK_FLAGS) held[flag] = false;
  delete held.drop;
  delete held.gear;
  return held;
}
