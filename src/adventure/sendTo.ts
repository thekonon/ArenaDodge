/** Moving a player by command, from the server's window or in a solo player's own browser console: the list of rooms, where one arrives in them, and the move. */
import { distance } from '../game/math';
import { activePlayers } from '../game/members';
import type { GameState, Member, Vec } from '../game/types';
import { arrive } from './adventure';
import { meetBoss } from './checkpoints';
import { explore } from './explored';
import { unavailable } from './gifts';
import { isSpecialKind } from './room';
import { theWorld } from './theWorld';
import { inRoomArea, type Teleport, TELEPORT_LEAVE_RADIUS, type World } from './world';

/** Where to: a room, by number, or where another member is. */
export type Target = { room: number } | { member: Member };

const isArena = (world: World, room: number): boolean => world.enemies.some((e) => e.room === room && isSpecialKind(e.kind));

/** All rooms with their ids, one per line. */
export function roomList(): string {
  const world = theWorld();
  if (!world) return 'The world has mistakes, so it has no rooms now. "npm run check:world" names them.';
  const ids = Math.max(...world.rooms.map((r) => r.id.length));
  const titles = Math.max(...world.rooms.map((r) => r.title.length));
  const kind = (i: number) => (isArena(world, i) ? 'arena' : world.rooms[i]!.waves > 0 ? 'fight room' : world.rooms[i]!.practice ? 'practice room' : '');
  return world.rooms.map((r, i) => `${r.id.padEnd(ids)}  ${r.title.padEnd(titles)}  ${kind(i)}`.trimEnd()).join('\n');
}

/** The number of the room with this id, or null. */
export function findRoom(id: string): number | null {
  const index = theWorld()?.rooms.findIndex((r) => r.id.toLowerCase() === id.trim().toLowerCase()) ?? -1;
  return index < 0 ? null : index;
}

const entrancesOf = new WeakMap<World, (Teleport | null)[]>();
/**
 * The teleport on which players first arrive in each room, by number, when they walk there from the start
 * through as few teleports as possible, portals not counted; null for the room with the start.
 */
export function entrances(world: World): readonly (Teleport | null)[] {
  const known = entrancesOf.get(world);
  if (known) return known;
  const roomIndex = (p: Vec) => world.rooms.findIndex((r) => inRoomArea(r, p));
  const found = new Map<number, Teleport | null>([[roomIndex(world.start), null]]);
  // Maps go through what is added on the way: nearest rooms first.
  for (const [room] of found) {
    for (const pad of world.teleports) {
      if (pad.portal !== undefined) continue;
      const to = pad.to !== null && inRoomArea(world.rooms[room]!, pad) ? world.teleports.find((t) => t.key === pad.to) : undefined;
      if (to && !found.has(roomIndex(to))) found.set(roomIndex(to), to);
    }
  }
  const all = world.rooms.map((_, i) => found.get(i) ?? null);
  entrancesOf.set(world, all);
  return all;
}

/** Whether the member is the last one fighting in this arena or fight room. */
function fightsAlone(state: GameState, world: World, m: Member, room: number): boolean {
  if (state.beaten.includes(room) || !(isArena(world, room) || world.rooms[room]!.waves > 0)) return false;
  return !activePlayers(state).some((o) => o !== m && inRoomArea(world.rooms[room]!, o));
}

/** Moves the member, as if a teleport had taken them there. Returns what to tell whoever typed it. `who`: their name, or '' for "you". */
export function sendTo(state: GameState, m: Member, target: Target, who = ''): string {
  const world = theWorld();
  const why = unavailable(state, m, who, 'only players in an adventure can be moved.');
  if (why || !world) return why ?? roomList();
  const roomOf = (p: Vec) => world.rooms.findIndex((r) => inRoomArea(r, p));
  const from = roomOf(m);
  const to = 'room' in target ? target.room : roomOf(target.member);
  const startsOver = from >= 0 && from !== to && fightsAlone(state, world, m, from);
  if ('room' in target) {
    const pad = entrances(world)[to] ?? undefined;
    arrive(m, pad ?? world.start, pad);
  } else {
    // A teleport they come to stand on would otherwise take them on at once.
    arrive(m, target.member, world.teleports.find((t) => distance(t, target.member) <= TELEPORT_LEAVE_RADIUS));
  }
  meetBoss(state, m);
  // At once, for a solo player who has the map open: the adventure stands still then.
  explore(state);
  const room = world.rooms[to];
  const place = 'member' in target ? `where ${target.member.name} is` : 'at the entrance';
  return `${who || 'You'} ${who ? 'is' : 'are'} now in ${room?.id} (${room?.title}), ${place}.${startsOver ? ` The fight in ${world.rooms[from]!.id} starts over.` : ''}`;
}
