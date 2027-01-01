import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { powerUpNumber } from '../adventure/carried';
import { explore, placeExplored } from '../adventure/explored';
import { mapLayout } from '../adventure/mapLayout';
import { ground, appears, cracked, door, enemy, exit, item, mapProps, roomFile, shop, start, teleport, testRooms, wall } from '../adventure/testRooms';
import { theWorld, useRooms, worldMistakes } from '../adventure/theWorld';
import { addMember, removeMember } from '../game/group';
import { noise } from '../game/recordedRun';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, Vec, Wall } from '../game/types';
import { mapView } from './mapView';

afterEach(() => useRooms(null));

const room = (id: string) => theWorld()!.rooms.findIndex((r) => r.id === id);
/** A place of a room on the map. */
const onMap = (id: string, x: number, y: number): Vec => ({ x: mapLayout(theWorld()!)[room(id)]!.x + x, y: mapLayout(theWorld()!)[room(id)]!.y + y });
const put = (s: GameState, i: number, id: string, x: number, y: number) => {
  const r = theWorld()!.rooms[room(id)]!;
  Object.assign(member(s, i), { x: r.x + x, y: r.y + y });
  step(s, s.players.map(() => input()));
};
const holds = (rects: readonly Wall[], p: Vec) => rects.some((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h);
const view = (s: GameState, i = 0) => mapView(s, member(s, i));

describe('What the map shows', () => {
  beforeEach(() =>
    useRooms({
      a: roomFile(960, 640, [start(200, 320), shop(500, 500), item('key', 300, 100, 'K'), item('dynamite', 400, 100), wall(600, 0, 20, 200), door(600, 200, 20, 240, 'K'), cracked(600, 440, 20, 200), teleport('T', 800, 300, 'b/T'), enemy('chaser', 860, 560)], mapProps({ title: 'First', theme: 'laser' })),
      b: roomFile(960, 640, [teleport('T', 200, 200, 'a/T'), teleport('In', 200, 500), enemy('laser-boss', 700, 200), teleport('Out', 100, 320, 'a/T'), exit(800, 500), wall(400, 300, 20, 60)], {}, 'Last'),
    }),
  );

  it('floor, walls, doors, cracked walls, teleports and shops, in the theme of the room and with its name', () => {
    const s = createAdventure(1);
    step(s, input());
    const v = view(s);
    expect(v.floors).toEqual([{ ...onMap('a', 0, 0), w: 960, h: 640, theme: 'laser' }]);
    expect(v.walls).toEqual([
      { ...onMap('a', 600, 0), w: 20, h: 200, kind: 'wall', theme: 'laser' },
      { ...onMap('a', 600, 200), w: 20, h: 240, kind: 'door', theme: 'laser' },
      { ...onMap('a', 600, 440), w: 20, h: 200, kind: 'cracked', theme: 'laser' },
    ]);
    expect(v.shops).toEqual([onMap('a', 500, 500)]);
    expect(v.names).toEqual([{ text: 'First', ...onMap('a', 480, 0) }]);
  });

  it('the ground of explored parts only', () => {
    useRooms({ a: roomFile(3840, 640, [start(200, 320), exit(3700, 320), ground('snow', 300, 0, 200, 200), ground('ice', 400, 300, 3000, 100), ground('thin-ice', 3520, 400, 80, 80)]) });
    const s = createAdventure(1);
    step(s, input());
    const v = view(s);
    const right = Math.max(...v.floors.map((f) => f.x + f.w)) - onMap('a', 0, 0).x;
    expect(right).toBeLessThan(3400);
    expect(v.ground).toEqual([{ ...onMap('a', 300, 0), w: 200, h: 200, kind: 'snow' }, { ...onMap('a', 400, 300), w: right - 400, h: 100, kind: 'ice' }]);
  });

  it('an opened door is gone from it', () => {
    const s = createAdventure(1);
    step(s, input());
    s.opened = [theWorld()!.gates.findIndex((g) => g.opens === 'key')];
    expect(view(s).walls.map((w) => w.kind)).toEqual(['wall', 'cracked']);
  });

  it('the exit only once it is there', () => {
    const s = createAdventure(1);
    put(s, 0, 'b', 500, 560);
    expect(view(s).exit).toBeNull();
    s.beaten = [room('b')];
    expect(view(s).exit).toEqual(onMap('b', 800, 500));
  });
});

describe('The unexplored is missing', () => {
  beforeEach(() => useRooms({ ...testRooms(), hall: roomFile(1920, 1280, [start(100, 100), wall(400, 300, 1200, 20), teleport('T1', 700, 200, 'cellar/T1'), teleport('T2', 1600, 1100)], {}, 'The Hall') }));

  it('a wall ends where the explored part does', () => {
    const s = createAdventure(1);
    step(s, input());
    const v = view(s);
    expect(v.floors).toEqual([{ ...onMap('hall', 0, 0), w: 960, h: 640, theme: null }]);
    expect(v.walls).toEqual([{ ...onMap('hall', 400, 300), w: 560, h: 20, kind: 'wall', theme: null }]);
    expect(v.names).toEqual([{ text: 'The Hall', ...onMap('hall', 480, 0) }]);
  });

  it('a teleport to a room nobody has been in leads somewhere unknown; then there is a line', () => {
    const s = createAdventure(1);
    step(s, input());
    expect(view(s)).toMatchObject({ teleports: [{ ...onMap('hall', 700, 200), kind: 'unknown' }], lines: [] });
    put(s, 0, 'cellar', 400, 400);
    const v = view(s);
    expect(v.names.map((n) => n.text).sort()).toEqual(['Cellar', 'The Hall']);
    expect(v.teleports).toContainEqual({ ...onMap('hall', 700, 200), kind: 'known' });
    // Cellar's T2 leads to a place of the hall that isn't explored: no line to it.
    expect(v.lines).toEqual([{ from: onMap('cellar', 200, 200), to: onMap('hall', 700, 200) }]);
  });

  it('nothing on it lies outside of what is explored, in 100 walks', { timeout: 20000 }, () => {
    useRooms(null);
    const world = theWorld()!;
    const layout = mapLayout(world);
    for (let walk = 0; walk < 100; walk++) {
      const s = createAdventure(walk);
      for (let i = 0; i < 6; i++) {
        const r = world.rooms[Math.floor(noise(walk * 31 + i) * world.rooms.length)]!;
        Object.assign(member(s, 0), { x: r.x + 20 + noise(walk * 17 + i) * (r.w - 40), y: r.y + 20 + noise(walk * 13 + i) * (r.h - 40) });
        explore(s);
      }
      const v = view(s);
      const explored = (p: Vec) => world.rooms.some((r, i) => {
        const at = { x: p.x - layout[i]!.x + r.x, y: p.y - layout[i]!.y + r.y };
        return at.x >= r.x && at.x <= r.x + r.w && at.y >= r.y && at.y <= r.y + r.h && placeExplored(s, i, r, at);
      });
      const wrong: unknown[] = [];
      for (const r of [...v.floors, ...v.walls]) for (const [x, y] of [[1, 1], [r.w - 1, 1], [1, r.h - 1], [r.w - 1, r.h - 1]] as const) if (!explored({ x: r.x + x, y: r.y + y })) wrong.push(r);
      for (const p of [...v.teleports, ...v.shops, ...v.items, ...v.lines.flatMap((l) => [l.from, l.to]), ...(v.exit ? [v.exit] : [])]) if (!explored(p)) wrong.push(p);
      // And all that is explored has its floor.
      world.rooms.forEach((r, i) => {
        for (let x = 40; x < r.w; x += 80) for (let y = 40; y < r.h; y += 80) if (holds(v.floors, { x: layout[i]!.x + x, y: layout[i]!.y + y }) !== placeExplored(s, i, r, { x: r.x + x, y: r.y + y })) wrong.push([r.id, x, y]);
      });
      expect(wrong, `walk ${walk}`).toEqual([]);
    }
  });
});

describe('Items on the map', () => {
  /** hall (2 × 2 screens, start at its top left), cellar with a boss that guards a key, and attic that nobody enters. */
  beforeEach(() =>
    useRooms({
      attic: roomFile(960, 640, [teleport('T', 200, 200, 'hall/A'), item('shield', 500, 300)]),
      cellar: roomFile(960, 640, [teleport('T', 150, 150, 'hall/C'), enemy('laser-boss', 700, 400), appears(item('key', 500, 150, 'Gold key'), 'boss-defeated'), item('piercing', 300, 500)]),
      hall: roomFile(1920, 1280, [start(200, 200), exit(1700, 200), teleport('A', 1700, 1100, 'attic/T'), teleport('C', 1500, 1100, 'cellar/T'), item('heart', 600, 300), item('dynamite', 400, 500), item('key', 700, 500, 'Copper key'), item('letter', 300, 500, 'Old note', 'Hello'), item('turret', 1500, 300), enemy('chaser', 1700, 600)]),
    }),
  );
  it('is a world without mistakes', () => expect(worldMistakes()).toEqual([]));

  const group = (...names: string[]) => {
    const s = createAdventure(1, undefined, 'group');
    for (const n of names) addMember(s, n);
    s.players.forEach((m) => (m.invulnerableTicks = 1e6));
    return s;
  };
  const names = (s: GameState, i = 0) => view(s, i).items.flatMap((p) => p.names).sort();

  it('what lies in the explored part of a room, with its kind, name and place', () => {
    const s = createAdventure(1);
    step(s, input());
    expect(view(s).items).toEqual([
      { ...onMap('hall', 600, 300), kind: 'heart', names: ['Heart'] },
      { ...onMap('hall', 400, 500), kind: 'dynamite', names: ['Dynamite'] },
      { ...onMap('hall', 700, 500), kind: 'key', names: ['Copper key'] },
      { ...onMap('hall', 300, 500), kind: 'letter', names: ['Old note'] },
    ]);
    put(s, 0, 'hall', 1400, 400);
    expect(names(s)).toContain('Turret');
    // Still there from another room; what is in the attic nobody knows.
    put(s, 0, 'cellar', 200, 500);
    expect(names(s)).toEqual(['Copper key', 'Dynamite', 'Heart', 'Old note', 'Piercing power', 'Turret']);
  });

  it('coins and enemies are not on it', () => {
    const s = createAdventure(1);
    step(s, input());
    const before = view(s).items;
    s.coins = [{ x: member(s, 0).x + 200, y: member(s, 0).y, value: 50 }];
    expect(view(s).items).toEqual(before);
  });

  it('what someone takes is gone for everyone, and what they leave is there, all in one place', () => {
    const s = group('Ana', 'Ben');
    put(s, 1, 'hall', 600, 300);
    for (const i of [0, 1]) expect(names(s, i)).toEqual(['Copper key', 'Dynamite', 'Old note']);
    put(s, 1, 'hall', 700, 500);
    member(s, 1).items = [...member(s, 1).items, powerUpNumber('dynamite'), powerUpNumber('dynamite')];
    put(s, 1, 'hall', 800, 400);
    expect(names(s)).toEqual(['Dynamite', 'Old note']);
    removeMember(s, member(s, 1).slot);
    expect(view(s).items.at(-1)).toEqual({ ...onMap('hall', 800, 400), kind: 'key', names: ['Heart', 'Copper key', 'Dynamite × 2'] });
  });

  it('dynamite is back at its first place after it went off', () => {
    const s = createAdventure(1);
    put(s, 0, 'hall', 400, 500);
    expect(names(s)).not.toContain('Dynamite');
    step(s, input({ grenade: true }));
    for (let t = 0; t < 240; t++) step(s, input({ left: true }));
    expect(view(s).items).toContainEqual({ ...onMap('hall', 400, 500), kind: 'dynamite', names: ['Dynamite'] });
  });

  it('what a boss guards only once it is defeated, and what it leaves for damage', () => {
    const s = group('Ana');
    put(s, 0, 'cellar', 200, 500);
    expect(names(s)).not.toContain('Gold key');
    s.dropped = [{ item: powerUpNumber('damage'), x: member(s, 0).x + 200, y: member(s, 0).y }];
    expect(view(s).items).toContainEqual({ ...onMap('cellar', 400, 500), kind: 'damage', names: ['Damage'] });
    s.bosses = [];
    expect(names(s)).toContain('Gold key');
  });
});

describe('Players on the map', () => {
  beforeEach(() => useRooms(testRooms()));

  it('shows each where they are, you last, and who is dead', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    put(s, 1, 'cellar', 400, 300);
    member(s, 1).out = true;
    expect(view(s).players).toEqual([
      { ...onMap('cellar', 400, 300), slot: 2, name: 'Ben', you: false, dead: true },
      { ...onMap('hall', member(s, 0).x - theWorld()!.rooms[room('hall')]!.x, member(s, 0).y), slot: 1, name: 'Ana', you: true, dead: false },
    ]);
    expect(view(s, 1).players.at(-1)).toMatchObject({ name: 'Ben', you: true });
  });
});
