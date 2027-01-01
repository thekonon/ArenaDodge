import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { noise } from '../game/recordedRun';
import { mapLayout } from './mapLayout';
import { testRooms } from './testRooms';
import { theWorld, useRooms } from './theWorld';
import type { Room, World } from './world';

/** Every two rooms that lie on each other on the map. */
function overlaps(world: World): string[] {
  const layout = mapLayout(world);
  return world.rooms.flatMap((a, i) =>
    world.rooms.slice(i + 1).flatMap((b, k) => {
      const [p, q] = [layout[i], layout[i + 1 + k]];
      return p && q && p.x < q.x + b.w && q.x < p.x + a.w && p.y < q.y + b.h && q.y < p.y + a.h ? [`${a.id} and ${b.id}`] : [];
    }),
  );
}

/** Rooms of any size, each reached from one before it, and some more teleports anywhere. */
function randomWorld(seed: number): World {
  let n = seed * 1000;
  const next = (below: number) => Math.floor(noise(n++) * below);
  const rooms: Room[] = [];
  const teleports: World['teleports'] = [];
  const join = (a: number, b: number) => {
    const name = `T${teleports.length}`;
    teleports.push({ x: 0, y: 0, key: `r${a}/${name}`, to: `r${b}/${name}`, closedBy: null }, { x: 0, y: 0, key: `r${b}/${name}`, to: next(4) ? `r${a}/${name}` : null, closedBy: null });
  };
  for (let i = 0, x = 0; i < 1 + next(30); i++) {
    const w = 960 + 20 * next(200);
    rooms.push({ id: `r${i}`, title: '', x, y: 0, w, h: 640 + 20 * next(100), walls: [], waves: 0, theme: null, icy: false, hot: false, practice: false, checkpoint: null });
    x += w + 200;
    if (i > 0) join(next(i), i);
  }
  for (let i = next(8); i > 0; i--) join(next(rooms.length), next(rooms.length));
  return { rooms, teleports, start: { x: 100, y: 100 } } as unknown as World;
}

describe('Where rooms are on the map', () => {
  beforeEach(() => useRooms(testRooms()));
  afterEach(() => useRooms(null));

  it('a room lies to the right of the one it is reached from', () => {
    const world = theWorld()!;
    const [cellar, hall] = mapLayout(world);
    expect(world.rooms.map((r) => r.id)).toEqual(['cellar', 'hall']);
    expect(cellar!.x).toBeGreaterThan(hall!.x + world.rooms[1]!.w);
  });

  it('every room of the world has its place, further right the more teleports it is away', () => {
    useRooms(null);
    const world = theWorld()!;
    const layout = mapLayout(world);
    expect(layout.every((p) => p !== null)).toBe(true);
    expect(overlaps(world)).toEqual([]);
    const middle = (id: string) => {
      const i = world.rooms.findIndex((r) => r.id === id);
      return layout[i]!.x + world.rooms[i]!.w / 2;
    };
    const ways = [['start', 'crossroads', 'laser-1', 'laser-2', 'laser-3', 'laser-4', 'laser-arena'], ['crossroads', 'throne'], ['start', 'training']];
    for (const way of ways) for (let i = 1; i < way.length; i++) expect(middle(way[i]!), way[i]).toBeGreaterThan(middle(way[i - 1]!));
    for (const n of [1, 2, 3, 4]) expect(new Set(['laser', 'blast', 'grass'].map((k) => middle(`${k}-${n}`))).size).toBe(1);
  });

  it('no two rooms of 100 random worlds overlap, and the same world gives the same places', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const world = randomWorld(seed);
      expect(overlaps(world), `world ${seed}`).toEqual([]);
      expect(mapLayout(world).every((p) => p && Number.isFinite(p.x + p.y))).toBe(true);
      expect(mapLayout(randomWorld(seed))).toEqual(mapLayout(world));
    }
  });
});
