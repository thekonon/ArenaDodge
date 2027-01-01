/** Where each room is on the map: fixed for a world, further right the more teleports it is from the start, without portals, and never over another. */
import type { Vec } from '../game/types';
import { roomAt, type World } from './world';

/** Space between two columns and between two rows of rooms, for lines and names. */
const COLUMN_GAP = 500;
const ROW_GAP = 450;

const layouts = new WeakMap<World, (Vec | null)[]>();

/** The top-left corner on the map of each room, by number; null for a room that no teleport leads to. */
export function mapLayout(world: World): readonly (Vec | null)[] {
  let layout = layouts.get(world);
  if (!layout) layouts.set(world, (layout = lay(world)));
  return layout;
}

/** The rooms a room's teleports lead to, by number, in the order of the room's file. Portals would bring the furthest ones next to the start. */
function neighbours(world: World): number[][] {
  const index = new Map(world.rooms.map((r, i) => [r.id, i]));
  const next: number[][] = world.rooms.map(() => []);
  for (const t of world.teleports) if (t.to !== null && t.portal === undefined) next[index.get(t.key.split('/')[0]!)!]!.push(index.get(t.to.split('/')[0]!)!);
  return next;
}

function lay(world: World): (Vec | null)[] {
  const first = world.rooms.indexOf(roomAt(world, world.start)!);
  const next = neighbours(world);
  const column = new Map([[first, 0]]);
  const reached = world.rooms.map((): number[] => []);
  // Maps go through what is added on the way: nearest rooms first.
  for (const [room, at] of column) {
    for (const to of next[room]!) {
      if (column.has(to)) continue;
      column.set(to, at + 1);
      reached[room]!.push(to);
    }
  }
  // The rooms where a way ends get a row each; the others lie in the middle of those reached from them.
  const row = new Map<number, number>();
  let rows = 0;
  for (const room of [...inOrder(first, reached)].reverse()) {
    const after = reached[room]!;
    row.set(room, after.length === 0 ? rows++ : (row.get(after[0]!)! + row.get(after.at(-1)!)!) / 2);
  }
  const widths: number[] = [];
  for (const [room, at] of column) widths[at] = Math.max(widths[at] ?? 0, world.rooms[room]!.w);
  const height = Math.max(...[...column.keys()].map((room) => world.rooms[room]!.h)) + ROW_GAP;
  const lefts = widths.map((_, i) => widths.slice(0, i).reduce((sum, w) => sum + w + COLUMN_GAP, 0));
  return world.rooms.map((r, i) => {
    const at = column.get(i);
    if (at === undefined) return null;
    // The rows were given out from the last way to the first.
    return { x: lefts[at]! + (widths[at]! - r.w) / 2, y: (rows - 1 - row.get(i)!) * height + (height - r.h) / 2 };
  });
}

/** A room, then everything reached from it, way by way. */
function inOrder(first: number, reached: readonly number[][]): number[] {
  const order: number[] = [];
  const open = [first];
  for (let room = open.pop(); room !== undefined; room = open.pop()) {
    order.push(room);
    open.push(...[...reached[room]!].reverse());
  }
  return order;
}
