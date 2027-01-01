import { afterEach, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { COMING_TICKS } from './enemies';
import { mapLayout } from './mapLayout';
import { entrances, findRoom, roomList, sendTo } from './sendTo';
import { door, enemy, exit, inWave, item, mapProps, roomFile, shop, start, teleport, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterEach(() => useRooms(null));

/** hall (start) -> den -> pit (fight room) and hall -> arena; `den` is also reached from pit, at its other end. */
function rooms(): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T2'), enemy('laser-boss', 1200, 640), wall(600, 500, 20, 300)], {}, 'The Arena'),
    den: roomFile(1920, 640, [teleport('T2', 1700, 320, 'pit/T1'), teleport('T1', 150, 320, 'hall/T1'), shop(900, 320)], {}, 'The Den'),
    gym: roomFile(960, 640, [teleport('T1', 150, 320, 'hall/T3'), enemy('chaser', 700, 320)], mapProps({ title: 'The Gym', practice: true })),
    hall: roomFile(1920, 640, [
      start(300, 320), exit(1800, 500), teleport('T1', 700, 150, 'den/T1'), item('key', 300, 520, 'Key'), door(1000, 0, 20, 640, 'Key'), teleport('T2', 1300, 150, 'arena/T1'), teleport('T3', 700, 500, 'gym/T1'),
    ], {}, 'The Hall'),
    pit: roomFile(1920, 640, [teleport('T1', 150, 320, 'den/T2'), inWave(enemy('chaser', 1500, 320), 1), inWave(enemy('chaser', 1700, 320), 2)], {}, 'The Pit'),
  });
  expect(worldMistakes()).toEqual([]);
}
const room = (id: string) => ({ room: findRoom(id)! });
const at = (id: string, x: number, y: number): Vec => ({ x: theWorld()!.rooms[findRoom(id)!]!.x + x, y });
const place = (m: Vec): Vec => ({ x: m.x, y: m.y });
const where = (p: Vec) => theWorld()!.rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w)?.id;
const group = (...names: string[]): GameState => {
  const s = createAdventure(3, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const run = (s: GameState, ticks = 1, keys: Partial<InputState>[] = []) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map((_, i) => input(keys[i] ?? {})));
};

describe('The entrance of a room', () => {
  it('is where the shortest way on foot first arrives, not the first teleport of its file', () => {
    rooms();
    expect(entrances(theWorld()!).map((t) => t?.key ?? null)).toEqual(['arena/T1', 'den/T1', 'gym/T1', null, 'pit/T1']);
  });

  it("is free in each room of the game's own world, and one teleport further than the room before", () => {
    const world = theWorld()!;
    const all = entrances(world);
    const roomOf = (p: Vec) => world.rooms.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w);
    expect(all.filter((t) => t === null)).toHaveLength(1);
    expect(all[roomOf(world.start)]).toBeNull();
    // The map has its columns by the number of teleports from the start, worked out on its own.
    const middles = world.rooms.map((r, i) => mapLayout(world)[i]!.x + r.w / 2);
    const columns = [...new Set(middles)].sort((a, b) => a - b);
    const column = (i: number) => columns.indexOf(middles[i]!);
    all.forEach((t, i) => {
      if (!t) return;
      expect(roomOf(t)).toBe(i);
      for (const w of world.walls) expect(distanceToRect(t, w)).toBeGreaterThanOrEqual(PLAYER_RADIUS);
      const before = world.teleports.filter((p) => p.to === t.key && p.portal === undefined).map((p) => column(roomOf(p)));
      expect(Math.min(...before)).toBe(column(i) - 1);
    });
  });
});

describe('Listing the rooms', () => {
  it('names each with its id, title and kind', () => {
    rooms();
    expect(roomList().split('\n').map((l) => l.split(/\s{2,}/))).toEqual([
      ['arena', 'The Arena', 'arena'], ['den', 'The Den'], ['gym', 'The Gym', 'practice room'], ['hall', 'The Hall'], ['pit', 'The Pit', 'fight room'],
    ]);
  });

  it("has a line for every room of the game's own world", () => {
    const lines = roomList().split('\n');
    expect(lines).toHaveLength(theWorld()!.rooms.length);
    expect(lines.find((l) => l.startsWith('throne '))).toMatch(/Throne Room +arena$/);
  });
});

describe('Sending a player to a room', () => {
  it('puts only them at the entrance, with all they have, whatever is locked on the way', () => {
    rooms();
    const s = group('Ana', 'Ben');
    Object.assign(member(s, 0), { items: [powerUpNumber('speed')], purse: 70, lives: 1, fullLives: 3 });
    const ben = place(member(s, 1));
    expect(sendTo(s, member(s, 0), room('arena'), 'Ana')).toBe('Ana is now in arena (The Arena), at the entrance.');
    expect(place(member(s, 0))).toEqual(at('arena', 150, 150));
    expect(member(s, 0)).toMatchObject({ items: [powerUpNumber('speed')], purse: 70, lives: 1, fullLives: 3 });
    expect([place(member(s, 1)), s.opened]).toEqual([ben, []]);
  });

  it('works within the room they are in, and back to the start point', () => {
    rooms();
    const s = createAdventure(1);
    sendTo(s, member(s, 0), room('DEN'));
    run(s, 60, [{ right: true }]);
    expect(distance(member(s, 0), at('den', 150, 320))).toBeGreaterThan(100);
    expect(sendTo(s, member(s, 0), room('den'))).toBe('You are now in den (The Den), at the entrance.');
    expect(place(member(s, 0))).toEqual(at('den', 150, 320));
    sendTo(s, member(s, 0), room('hall'));
    expect(place(member(s, 0))).toEqual(place(theWorld()!.start));
  });
});

describe('Sending a player to a teammate', () => {
  it('puts them where that one is, who doesn\'t move', () => {
    rooms();
    const s = group('Ana', 'Ben');
    Object.assign(member(s, 1), at('den', 1200, 400));
    expect(sendTo(s, member(s, 0), { member: member(s, 1) }, 'Ana')).toBe('Ana is now in den (The Den), where Ben is.');
    run(s, 30);
    for (const i of [0, 1]) expect(place(member(s, i))).toEqual(at('den', 1200, 400));
  });

  it.each([0, 15, 28])('beside a teleport by %i, it takes nobody on until they have left it', (by) => {
    rooms();
    const s = group('Ana', 'Ben');
    Object.assign(member(s, 1), at('den', 1700 - by, 320), { arrivedOn: 'den/T2' });
    sendTo(s, member(s, 0), { member: member(s, 1) });
    run(s, 120);
    expect([0, 1].map((i) => where(member(s, i)))).toEqual(['den', 'den']);
    // Away and back again: now it does.
    run(s, 30, [{ left: true }]);
    run(s, 40, [{ right: true }]);
    expect(where(member(s, 0))).toBe('pit');
  });

  it('with a heart brings back a dead one', () => {
    rooms();
    const s = group('Ana', 'Ben');
    Object.assign(member(s, 1), at('den', 1200, 400), { out: true, lives: 0 });
    member(s, 0).items = [powerUpNumber('heart')];
    sendTo(s, member(s, 0), { member: member(s, 1) });
    run(s);
    expect(member(s, 1)).toMatchObject({ out: false, lives: 2 });
    expect(member(s, 0).items).toEqual([]);
  });
});

describe('Arriving by command', () => {
  it('is safe for 1 second, and for no longer', () => {
    rooms();
    const s = createAdventure(1);
    member(s, 0).invulnerableTicks = 0;
    sendTo(s, member(s, 0), room('den'));
    for (let t = 0; t < 59; t++) {
      s.shooterShots = [{ ...at('den', 150, 320), vx: 0.001, vy: 0 }];
      run(s);
    }
    expect(member(s, 0).lives).toBe(2);
    run(s, 2);
    s.shooterShots = [{ ...at('den', 150, 320), vx: 0.001, vy: 0 }];
    run(s);
    expect(member(s, 0).lives).toBe(1);
  });

  it('explores what they see at once, and keeps whoever stands still there', () => {
    rooms();
    const s = createAdventure(1);
    sendTo(s, member(s, 0), room('den'));
    expect(s.explored[findRoom('den')!]).not.toBe('');
    run(s, 600);
    expect(place(member(s, 0))).toEqual(at('den', 150, 320));
  });
});

describe('Arenas and fight rooms by command', () => {
  const safe = (s: GameState) => s.players.forEach((m) => (m.invulnerableTicks = 1e6));

  it('the last one taken out of an arena starts its fight over', () => {
    rooms();
    const s = createAdventure(1);
    sendTo(s, member(s, 0), room('arena'));
    safe(s);
    run(s, 5);
    s.bosses[0]!.hp = 300;
    run(s);
    expect(s.bosses[0]!.hp).toBeLessThan(310);
    expect(sendTo(s, member(s, 0), room('hall'))).toBe('You are now in hall (The Hall), at the entrance. The fight in arena starts over.');
    run(s);
    expect(s.bosses[0]).toMatchObject({ hp: 1000, maxHp: 1000, awakeTicks: 0 });
  });

  it('goes on for a teammate who stays, and within the same room', () => {
    rooms();
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) sendTo(s, member(s, i), room('arena'));
    safe(s);
    run(s, 5);
    s.bosses[0]!.hp = 300;
    expect(sendTo(s, member(s, 0), room('den'), 'Ana')).not.toContain('starts over');
    expect(sendTo(s, member(s, 1), room('arena'), 'Ben')).not.toContain('starts over');
    run(s, 5);
    expect(s.bosses[0]!.hp).toBeLessThan(310);
    expect(where(member(s, 1))).toBe('arena');
  });

  it('a fight room: its waves begin, its teleport is closed, and they begin again after everyone was taken out', () => {
    rooms();
    const s = createAdventure(1);
    sendTo(s, member(s, 0), room('pit'));
    safe(s);
    run(s, COMING_TICKS + 2);
    expect(s.enemies.filter((e) => e.room === undefined && theWorld()!.enemies[e.id!]!.wave === 1)).toHaveLength(1);
    // Off the teleport and onto it again.
    Object.assign(member(s, 0), at('pit', 150, 450));
    run(s, 2);
    Object.assign(member(s, 0), at('pit', 150, 320));
    run(s, 5);
    expect(where(member(s, 0))).toBe('pit');
    expect(sendTo(s, member(s, 0), room('den'))).toContain('The fight in pit starts over.');
    run(s, 2);
    expect([s.fights, s.coming]).toEqual([[], []]);
    expect(s.enemies.some((e) => theWorld()!.enemies[e.id!]!.room === findRoom('pit'))).toBe(false);
    sendTo(s, member(s, 0), room('pit'));
    run(s, 2);
    expect(s.fights).toEqual([{ room: findRoom('pit'), wave: 1 }]);
  });

  it('says nothing of a fight that is won, and a practice room is as new when its last player is taken out', () => {
    rooms();
    const s = createAdventure(1);
    s.beaten = [findRoom('arena')!];
    s.bosses = [];
    sendTo(s, member(s, 0), room('arena'));
    expect(sendTo(s, member(s, 0), room('gym'))).not.toContain('starts over');
    const there = () => s.enemies.filter((e) => theWorld()!.enemies[e.id!]!.room === findRoom('gym')).length;
    s.enemies = [];
    run(s);
    expect(there()).toBe(0);
    expect(sendTo(s, member(s, 0), room('hall'))).not.toContain('starts over');
    run(s);
    expect(there()).toBe(1);
  });
});
