/**
 * Enemies in rooms without a living player all wait at their places, and nothing but the hits they have left is their
 * own. Updates to browsers say only that, one digit each (or, in a room where one has more than 9, numbers with commas), and every browser puts them back from its own world.
 */
import { isActive } from '../game/members';
import type { GameState, PlacedFoe, Vec } from '../game/types';
import { placeFoe } from './enemies';
import { theWorld } from './theWorld';
import { roomAt, type World } from './world';

/** By the room's number: for each of its enemies, in the world's order, the hits it has left, or 0 when it isn't waiting there. */
export type Waiting = Record<number, string>;

const enemiesOf = new WeakMap<World, number[][]>();
/** The numbers of each room's enemies. */
function numbersByRoom(world: World): number[][] {
  let lists = enemiesOf.get(world);
  if (!lists) {
    lists = world.rooms.map(() => []);
    for (const [id, e] of world.enemies.entries()) lists[e.room]!.push(id);
    enemiesOf.set(world, lists);
  }
  return lists;
}

/** The state's enemies without those that only wait, and these as digits. */
export function packWaiting(state: Pick<GameState, 'players' | 'enemies' | 'shooters'>): Pick<GameState, 'enemies' | 'shooters'> & { waiting: Waiting } {
  const world = theWorld();
  const { enemies, shooters } = state;
  if (!world) return { enemies, shooters, waiting: {} };
  const busy = new Set(state.players.filter(isActive).map((m) => world.rooms.indexOf(roomAt(world, m)!)));
  const hits = new Map<number, number>();
  const moves = (foe: PlacedFoe & Vec, left: number): boolean => {
    const home = world.enemies[foe.id ?? -1];
    if (!home || foe.room !== undefined || foe.awake || ('harmless' in foe && foe.harmless) || busy.has(home.room) || home.wave !== null || foe.x !== home.x || foe.y !== home.y || (foe.kind ?? home.kind) !== home.kind) return true;
    hits.set(foe.id!, left);
    return false;
  };
  const rest = { enemies: enemies.filter((e) => moves(e, e.tier)), shooters: shooters.filter((e) => moves(e, e.hp)) };
  const waiting: Waiting = {};
  for (const [room, ids] of numbersByRoom(world).entries()) {
    const left = ids.map((id) => hits.get(id) ?? 0);
    if (left.some((n) => n > 0)) waiting[room] = left.some((n) => n > 9) ? `${left.join()},` : left.join('');
  }
  return { ...rest, waiting };
}

/** Puts the waiting enemies of an update back into the state. */
export function unpackWaiting(state: GameState, waiting: Waiting | undefined): void {
  const world = theWorld();
  if (!world || !waiting) return;
  const lists = numbersByRoom(world);
  for (const [room, text] of Object.entries(waiting)) {
    const left = text.includes(',') ? text.split(',') : text;
    for (const [i, id] of (lists[+room] ?? []).entries()) if (+(left[i] ?? 0) > 0) placeFoe(state, world, id, false, +left[i]!);
  }
}
