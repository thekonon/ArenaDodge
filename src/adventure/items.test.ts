import { afterAll, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { currentPlayerSpeed } from '../game/player';
import { DEFAULT_PROGRESS } from '../game/state';
import { step } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { AWAY_TICKS } from './away';
import { countOf, itemOf } from './carried';
import { atCrackedWall, FUSE_TICKS, itemsOnGround, missingKey, turretToTake } from './items';
import type { ItemKind } from './room';
import { cracked, door, exit, item, roomFile, start, teleport, wall } from './testRooms';
import { theWorld, useRooms } from './theWorld';

/** Hall: the start on the left, items along y 200, a door at x 1000 and a cracked wall at x 1400 across the room, the exit behind both. */
const rooms = {
  attic: roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), cracked(400, 0, 20, 100), item('turret', 600, 300)]),
  hall: roomFile(1920, 1280, [
    start(300, 640), exit(1700, 640), teleport('T1', 300, 1100, 'attic/T1'), door(1000, 0, 20, 1280, 'Cellar key'), cracked(1400, 0, 20, 1280), wall(700, 900, 100, 20),
    ...[1, 2, 3, 4, 5, 6].flatMap((i) => [item('speed', i * 100, 100), item('attack-speed', i * 100, 200)]),
    item('key', 500, 400, 'Cellar key'), item('dynamite', 500, 800), item('turret', 800, 500), item('letter', 800, 700, 'Torn note', 'The key is\nin the garden'),
  ]),
};
useRooms(rooms);
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y });
const run = (s: GameState, keys: Partial<InputState>, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const group = (...names: string[]): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const itemsOf = (kind: ItemKind) => theWorld()!.items.flatMap((i, n) => (i.kind === kind ? [n] : []));
const give = (s: GameState, i: number, kind: ItemKind, n = 1) => {
  const picked = itemsOf(kind).filter((x) => !s.taken.includes(x)).slice(0, n);
  s.taken = [...s.taken, ...picked];
  member(s, i).items.push(...picked);
};
const kinds = (s: GameState, i: number) => member(s, i).items.map((n) => itemOf(n)!.kind);
const free = at(600, 600);

it('is a world without mistakes', () => expect(theWorld()).not.toBeNull());

describe('Picking up items', () => {
  it('gives an item within 30 units to the first player there, and to nobody else', () => {
    const s = group('Ana', 'Ben');
    put(s, 0, at(500, 431));
    put(s, 1, at(500, 300));
    run(s, {});
    expect(kinds(s, 0)).toEqual([]);
    put(s, 0, at(500, 430));
    run(s, {});
    expect(kinds(s, 0)).toEqual(['key']);
    expect(itemsOnGround(s).some((g) => itemOf(g.item)!.kind === 'key')).toBe(false);
    put(s, 1, at(500, 400));
    run(s, {});
    expect(kinds(s, 1)).toEqual([]);
  });

  it('gives it to exactly one of two who arrive in the same moment', () => {
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) put(s, i, at(500, 400));
    run(s, {});
    expect(kinds(s, 0).length + kinds(s, 1).length).toBe(1);
  });

  it('never skips an item or a teleport at full speed', () => {
    for (let x = 0; x < 8; x++) {
      const s = createAdventure(1);
      give(s, 0, 'speed', 6);
      put(s, 0, at(400 + x, 400));
      run(s, { right: true }, 40);
      expect(kinds(s, 0)).toContain('key');
      put(s, 0, at(200 + x, 1100));
      run(s, { right: true }, 40);
      expect(member(s, 0).x).toBeLessThan(960);
    }
  });
});

describe('Buffs', () => {
  it.each([[0, 240], [1, 264], [2, 288], [5, 360], [6, 360]])('%i movement speed buffs walk %i units a second', (n, units) => {
    const s = createAdventure(1);
    give(s, 0, 'speed', n);
    put(s, 0, at(300, 600));
    run(s, { right: true }, 60);
    expect(member(s, 0).x - at(300, 0).x).toBeCloseTo(units);
  });

  const shots = (n: number, ticks: number) => {
    const s = group('Ana');
    give(s, 0, 'attack-speed', n);
    put(s, 0, free);
    run(s, { fire: true }, ticks);
    return member(s, 0).shotsFired;
  };
  it('fires 20% more often with each attack speed buff, to twice as often', () => {
    expect(shots(0, 60)).toBe(6);
    expect(Math.abs(shots(1, 600) - 72)).toBeLessThanOrEqual(1);
    expect(Math.abs(shots(5, 600) - 120)).toBeLessThanOrEqual(1);
    expect(shots(6, 600)).toBe(shots(5, 600));
  });

  it('only work for whoever has them, and upgrades and rank still change no walking speed', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'speed');
    expect(currentPlayerSpeed(s, member(s, 1))).toBe(240);
    const solo = createAdventure(1, progressOf({ speedLevel: 5 }));
    member(solo, 0).rank = 10;
    expect(currentPlayerSpeed(solo, member(solo, 0))).toBe(240);
  });
});

describe('Keys and locked doors', () => {
  const atDoor = at(1000 - PLAYER_RADIUS - 5, 600);

  it('opens for everyone when a player with the key touches it, and the key is kept', () => {
    const s = group('Ana', 'Ben');
    put(s, 1, free);
    give(s, 0, 'key');
    put(s, 0, { x: atDoor.x - 1, y: 600 });
    run(s, {});
    expect(s.opened).toEqual([]);
    put(s, 0, atDoor);
    run(s, {});
    expect(s.opened).toHaveLength(1);
    expect(kinds(s, 0)).toEqual(['key']);
    put(s, 1, at(950, 700));
    step(s, [input(), input()]);
    for (let t = 0; t < 60; t++) step(s, [input(), input({ right: true })]);
    expect(member(s, 1).x).toBeGreaterThan(at(1100, 0).x);
  });

  it('stops players and bullets without the key, says which one it needs, and is not opened by a teammate far away', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'key');
    put(s, 0, at(200, 200, 'attic'));
    put(s, 1, at(900, 600));
    expect(missingKey(s, member(s, 1))).toBeNull();
    for (let t = 0; t < 60; t++) step(s, [input(), input({ right: true, fire: true, aimDir: { x: 1, y: 0 } })]);
    expect(member(s, 1).x).toBeCloseTo(at(1000 - PLAYER_RADIUS, 0).x);
    expect(missingKey(s, member(s, 1))).toBe('Cellar key');
    expect(s.bullets.every((b) => b.x < at(1000, 0).x)).toBe(true);
    expect(s.opened).toEqual([]);
  });

  it('is opened by anyone with the key of a dead teammate who is here, and the key stays theirs', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'key');
    Object.assign(put(s, 0, at(200, 200, 'attic')), { out: true, lives: 0 });
    put(s, 1, atDoor);
    expect(missingKey(s, member(s, 1))).toBeNull();
    step(s, [input(), input()]);
    expect([s.opened.length, kinds(s, 0), kinds(s, 1)]).toEqual([1, ['key'], []]);
  });

  it('is not opened by a dead one at it, nor with the key of someone who has just lost the connection', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'key');
    Object.assign(put(s, 0, atDoor), { out: true, lives: 0 });
    put(s, 1, at(600, 600));
    step(s, [input(), input()]);
    expect(s.opened).toEqual([]);
    removeMember(s, 1, true);
    put(s, 0, atDoor);
    step(s, [input()]);
    expect([s.opened, missingKey(s, member(s, 0))]).toEqual([[], 'Cellar key']);
    // Gone for good, or for long: it lies where the body was.
    for (let t = 0; t < AWAY_TICKS; t++) step(s, [input()]);
    expect([kinds(s, 0), s.opened.length]).toEqual([['key'], 1]);
  });

  it('lets bullets through once it is open', () => {
    const s = group('Ana');
    give(s, 0, 'key');
    put(s, 0, atDoor);
    run(s, { fire: true, aimDir: { x: 1, y: 0 } }, 30);
    expect(s.bullets.some((b) => b.x > at(1050, 0).x)).toBe(true);
  });

  it('keeps the same list of walls while nothing opens', () => {
    const s = createAdventure(1);
    const { walls } = s;
    run(s, { right: true }, 20);
    expect(s.walls).toBe(walls);
    expect(walls).toHaveLength(4);
  });
});

describe('Dynamite and cracked walls', () => {
  it.each([[50, true], [120, true], [121, false], [200, false]])('lit %i units away after 3 seconds: opened %s, and it comes back', (d, opens) => {
    const s = createAdventure(1);
    give(s, 0, 'dynamite');
    const [stick] = itemsOf('dynamite');
    put(s, 0, at(1400 - d, 600));
    run(s, { grenade: true });
    expect(kinds(s, 0)).toEqual([]);
    expect(s.fuses).toHaveLength(1);
    run(s, {}, FUSE_TICKS - 1);
    expect(s.opened).toEqual([]);
    expect(s.taken).toContain(stick);
    const before = { ...member(s, 0) };
    run(s, {});
    expect(s.opened).toHaveLength(opens ? 1 : 0);
    expect(s.fuses).toEqual([]);
    expect(s.blasts).toHaveLength(1);
    expect(member(s, 0)).toMatchObject({ x: before.x, y: before.y, out: false, lives: before.lives });
    expect(itemsOnGround(s)).toContainEqual({ item: stick, ...at(500, 800) });
    run(s, {}, 30);
    expect(s.blasts).toEqual([]);
  });

  it('goes through walls, but never into another room, and leaves turrets and doors standing', () => {
    const s = createAdventure(1);
    give(s, 0, 'dynamite');
    give(s, 0, 'turret');
    put(s, 0, at(1000 + 380, 640));
    s.turrets = [{ ...at(1300, 640), hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    run(s, { grenade: true });
    run(s, {}, FUSE_TICKS);
    expect(s.opened.map((i) => theWorld()!.gates[i]!.key)).toEqual([null]);
    expect(s.opened.map((i) => theWorld()!.gates[i]!.x)).toEqual([at(1400, 0).x]);
    expect(s.turrets).toHaveLength(1);
  });

  it('a player within 20 units of touching a cracked wall is at it, unless dynamite is about to blow it up', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'dynamite');
    const reach = 1400 - PLAYER_RADIUS - 20;
    for (const [x, there] of [[1300, false], [reach - 1, false], [reach, true], [1400 - PLAYER_RADIUS, true]] as const) {
      put(s, 1, at(x, 300));
      expect(atCrackedWall(s, member(s, 1)), String(x)).toBe(there);
    }
    // Too far away to open it, then near enough.
    put(s, 0, at(1200, 600));
    step(s, [input({ grenade: true }), input()]);
    expect([s.fuses.length, atCrackedWall(s, member(s, 1))]).toEqual([1, true]);
    s.fuses[0]!.x = at(1280, 0).x;
    for (let t = 0; t < FUSE_TICKS + 30; t++) {
      expect(atCrackedWall(s, member(s, 1))).toBe(false);
      step(s, [input(), input()]);
    }
    expect(s.opened).toHaveLength(1);
    const dead = createAdventure(1);
    put(dead, 0, at(1380, 300));
    expect(atCrackedWall(dead, member(dead, 0))).toBe(true);
    member(dead, 0).out = true;
    expect(atCrackedWall(dead, member(dead, 0))).toBe(false);
  });

  it('does nothing without dynamite', () => {
    const s = createAdventure(1);
    run(s, { grenade: true });
    expect(s.fuses).toEqual([]);
    expect(s.grenades).toEqual([]);
  });
});

describe('Turrets from the ground', () => {
  const placed = () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'turret');
    put(s, 0, free);
    put(s, 1, at(300, 1000));
    step(s, [input({ turret: true })]);
    expect(member(s, 0).placing).toBe('turret');
    return s;
  };

  it('is placed with key 3 and a click where it fits, and anyone takes it back', () => {
    const s = placed();
    step(s, [input({ place: true, aim: at(750, 910) })]);
    expect(s.turrets).toEqual([]);
    expect(member(s, 0).placing).toBe('turret');
    step(s, [input({ place: true, aim: at(700, 600) })]);
    expect(s.turrets).toHaveLength(1);
    expect(kinds(s, 0)).toEqual([]);
    expect(member(s, 0).placing).toBeNull();
    put(s, 1, at(659, 600));
    step(s, [input(), input({ turret: true })]);
    expect(s.turrets).toHaveLength(1);
    put(s, 1, at(660, 600));
    expect(turretToTake(s, member(s, 1))).toBeDefined();
    step(s, [input(), input({ turret: true })]);
    expect(s.turrets).toEqual([]);
    expect(kinds(s, 1)).toEqual(['turret']);
  });

  it('is never placed in another room or on its edge, and Esc or 3 stops placing', () => {
    const s = placed();
    for (const aim of [at(500, 400, 'attic'), at(5, 600), at(-100, 600)]) step(s, [input({ place: true, aim })]);
    expect(s.turrets).toEqual([]);
    step(s, [input({ close: true })]);
    expect(member(s, 0).placing).toBeNull();
    expect(kinds(s, 0)).toEqual(['turret']);
  });

  it('is placed ahead by the touch button, stops nobody and shoots at nothing', () => {
    const s = createAdventure(1);
    give(s, 0, 'turret');
    put(s, 0, free);
    run(s, { turretTap: true });
    expect(s.turrets[0]).toMatchObject(at(720, 600));
    run(s, { right: true, fire: true }, 90);
    expect(member(s, 0).x).toBeGreaterThan(at(900, 0).x);
    expect(s.bullets.every((b) => b.owner === 1 && b.y === 600)).toBe(true);
    expect(s.turrets).toHaveLength(1);
  });

  it('has nothing to do with the turrets bought in Survival', () => {
    const progress = progressOf({ turrets: 2 });
    const s = createAdventure(1, progress);
    put(s, 0, free);
    run(s, { turret: true });
    expect(member(s, 0).placing).toBeNull();
    run(s, { turretTap: true });
    expect(s.turrets).toEqual([]);
    expect(progress.turrets).toBe(2);
  });
});

describe('Leaving with items', () => {
  it('leaves keys and dynamite where the player was, for anyone, and the rest stays theirs', () => {
    const s = group('Ana', 'Ben');
    for (const kind of ['speed', 'attack-speed', 'key', 'dynamite', 'turret', 'letter'] as const) give(s, 0, kind);
    put(s, 0, at(600, 1000));
    removeMember(s, 1);
    expect(s.dropped.map((d) => itemOf(d.item)!.kind)).toEqual(['key', 'dynamite']);
    expect(s.dropped[0]).toMatchObject(at(600, 1000));
    put(s, 0, at(600, 1000));
    run(s, {});
    expect(kinds(s, 0)).toEqual(['key', 'dynamite']);
    expect(s.dropped).toEqual([]);
    expect(addMember(s, 'Cy')!.items).toEqual([]);
    expect(s.away[0]!.member.items.map((i) => itemOf(i)!.kind)).toEqual(['speed', 'attack-speed', 'turret', 'letter']);
  });

  it('brings dynamite that was left behind back to its first place after it exploded', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'dynamite');
    put(s, 0, free);
    removeMember(s, 1);
    put(s, 0, free);
    run(s, { grenade: true });
    run(s, { grenade: true });
    put(s, 0, at(300, 640));
    run(s, {}, FUSE_TICKS + 5);
    expect(itemsOnGround(s).filter((g) => itemOf(g.item)!.kind === 'dynamite')).toEqual([{ item: itemsOf('dynamite')[0], ...at(500, 800) }]);
  });

  it('keeps burning dynamite, placed turrets and opened doors', () => {
    const s = group('Ana', 'Ben');
    s.opened = [1];
    give(s, 0, 'dynamite');
    give(s, 0, 'turret');
    put(s, 0, free);
    put(s, 1, at(300, 1000));
    step(s, [input({ grenade: true, turretTap: true })]);
    removeMember(s, 1);
    expect([s.fuses.length, s.turrets.length, s.opened.length, s.dropped.length]).toEqual([1, 1, 1, 0]);
  });
});

describe('Items start fresh', () => {
  it('when the adventure is played again', () => {
    const s = group('Ana');
    for (const kind of ['speed', 'key', 'dynamite', 'turret'] as const) give(s, 0, kind, 1);
    put(s, 0, at(985, 600));
    run(s, { grenade: true, turretTap: true });
    expect(s.opened).toHaveLength(1);
    s.phase = 'complete';
    run(s, {}, 40);
    run(s, { action: true });
    expect(s).toMatchObject({ phase: 'playing', taken: [], dropped: [], opened: [], fuses: [], turrets: [] });
    expect(member(s, 0).items).toEqual([]);
    expect(s.walls).toHaveLength(4);
    expect(itemsOnGround(s)).toHaveLength(theWorld()!.items.length);
  });

  it('keeps nothing in the saved progress', () => {
    const progress = progressOf({ coins: 900 });
    const s = createAdventure(1, progress);
    give(s, 0, 'speed', 3);
    run(s, { right: true, fire: true }, 60);
    expect(countOf(member(s, 0), 'speed')).toBe(3);
    expect(progress).toEqual({ ...DEFAULT_PROGRESS, coins: 900 });
    expect(s.progressRevision).toBe(0);
  });
});
