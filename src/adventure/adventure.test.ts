import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { cameraOf, inputAim, viewOf } from '../game/maps';
import { step, stepAhead } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Vec } from '../game/types';
import { adventureTime, createAdventure, exitLine, roomTitle, sameRoom } from './adventure';
import { roomFile, exit, start, testRooms, wall } from './testRooms';
import { theWorld, useRooms } from './theWorld';
import type { Room } from './world';

beforeAll(() => useRooms(testRooms()));
afterAll(() => useRooms(null));

const room = (id: string): Room => theWorld()!.rooms.find((r) => r.id === id)!;
/** A point of a room on the hidden map. */
const inRoom = (id: string, x: number, y: number): Vec => ({ x: room(id).x + x, y: room(id).y + y });
const pad = (key: string) => theWorld()!.teleports.find((t) => t.key === key)!;
const put = (s: GameState, i: number, p: Vec) => Object.assign(member(s, i), { x: p.x, y: p.y });
const run = (s: GameState, keys: Partial<InputState>, ticks: number) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const group = (names = ['Ana', 'Ben', 'Cy']): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const where = (m: Vec) => ({ x: m.x, y: m.y });

describe('Starting an adventure', () => {
  it('puts a solo player on the start point with the time at 0', () => {
    const s = createAdventure(1);
    expect(s.phase).toBe('playing');
    expect(where(member(s, 0))).toEqual(inRoom('hall', 300, 640));
    expect(adventureTime(s)).toBe('0:00');
    run(s, {}, 61);
    expect(adventureTime(s)).toBe('0:01');
  });

  it("begins a group's with the first member, and lets later ones join at the start without changing the time", () => {
    const s = group([]);
    expect(s.players).toHaveLength(0);
    addMember(s, 'Ana');
    expect(s.phase).toBe('playing');
    put(s, 0, inRoom('cellar', 300, 300));
    run(s, {}, 600);
    const ben = addMember(s, 'Ben')!;
    expect(ben.inRun).toBe(true);
    expect(Math.hypot(ben.x - inRoom('hall', 300, 640).x, ben.y - 640)).toBeCloseTo(60);
    expect(s.runTicks).toBe(600);
    const x = ben.x;
    step(s, [input(), input({ right: true })]);
    expect(ben.x).toBe(x + 4);
  });
});

describe('Rooms bound what is in them', () => {
  it.each([
    ['right', 'hall', 1920 - PLAYER_RADIUS, 900],
    ['left', 'hall', PLAYER_RADIUS, 900],
    ['up', 'hall', 1500, PLAYER_RADIUS],
    ['down', 'cellar', 500, 640 - PLAYER_RADIUS],
  ] as const)('stops a player at the %s edge', (key, id, x, y) => {
    const s = createAdventure(1);
    put(s, 0, inRoom(id, key === 'left' ? 100 : key === 'right' ? 1850 : x, key === 'up' ? 60 : key === 'down' ? 600 : y));
    run(s, { [key]: true }, 60);
    expect(where(member(s, 0))).toEqual(inRoom(id, x, y));
  });

  it('slides along an edge and is stopped by walls', () => {
    const s = createAdventure(1);
    put(s, 0, inRoom('hall', 400, PLAYER_RADIUS));
    run(s, { up: true, right: true }, 30);
    expect(member(s, 0).y).toBe(PLAYER_RADIUS);
    expect(member(s, 0).x).toBeGreaterThan(inRoom('hall', 480, 0).x);
    run(s, { right: true }, 300);
    expect(member(s, 0).x).toBeCloseTo(inRoom('hall', 900 - PLAYER_RADIUS, 0).x);
  });

  it('never leaves the room or enters a wall through a gap that is too narrow', () => {
    useRooms({ hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 640), wall(600, 20, 300, 20), wall(1000, 300, 200, 20), wall(1000, 340, 200, 20)]) });
    try {
      const keys = ['up', 'down', 'left', 'right'] as const;
      for (const from of [{ x: 580, y: 30 }, { x: 750, y: 60 }, { x: 980, y: 330 }, { x: 1220, y: 330 }]) {
        for (let k = 0; k < 40; k++) {
          const s = createAdventure(1);
          put(s, 0, from);
          for (let t = 0; t < 60; t++) {
            const i = (k + Math.floor(t / 10)) % 4;
            step(s, input({ [keys[i]!]: true, [keys[(i + 1 + (k % 3)) % 4]!]: true }));
            const m = member(s, 0);
            expect(m.x >= 14 && m.y >= 14).toBe(true);
            for (const w of s.walls) expect(Math.hypot(Math.max(w.x - m.x, 0, m.x - w.x - w.w), Math.max(w.y - m.y, 0, m.y - w.y - w.h))).toBeGreaterThan(13.99);
          }
        }
      }
    } finally {
      useRooms(testRooms());
    }
  });
});

describe('Your view stays in your room', () => {
  it('stops at every corner of a room', () => {
    const s = createAdventure(1);
    for (const [x, y, vx, vy] of [[20, 20, 0, 0], [1900, 20, 960, 0], [20, 1260, 0, 640], [1900, 1260, 960, 640], [900, 700, 420, 380]] as const) {
      put(s, 0, inRoom('hall', x, y));
      expect(viewOf(s, member(s, 0))).toEqual({ ...inRoom('hall', vx, vy), w: 960, h: 640 });
    }
  });

  it('shows two members in different rooms their own room', () => {
    const s = group();
    put(s, 1, inRoom('cellar', 300, 300));
    expect(cameraOf(s, member(s, 0)).x).toBe(room('hall').x);
    expect(cameraOf(s, member(s, 1))).toEqual({ x: 0, y: 0 });
    expect(sameRoom(s, member(s, 0), member(s, 1))).toBe(false);
    expect(sameRoom(s, member(s, 0), member(s, 2))).toBe(true);
    expect([roomTitle(member(s, 0)), roomTitle(member(s, 1))]).toEqual(['The Hall', 'Cellar']);
  });

  it('aims at the point of the room under the cursor', () => {
    const s = createAdventure(1);
    const m = member(s, 0);
    step(s, input({ aim: inputAim(s, m, { x: m.x - room('hall').x, y: 100 }) }));
    expect(m.aimDir.x).toBeCloseTo(0);
    expect(m.aimDir.y).toBeCloseTo(-1);
  });
});

describe('Teleports', () => {
  it('moves only the player who walks onto one, to the centre of its destination', () => {
    const s = group(['Ana', 'Ben']);
    put(s, 0, inRoom('hall', 1500, 640));
    const ben = where(member(s, 1));
    for (let t = 0; t < 20; t++) step(s, [input({ right: true }), input()]);
    // 1500 to 1580 takes 20 ticks, and there the teleport takes her.
    expect(where(member(s, 0))).toEqual(where(pad('cellar/T1')));
    expect(where(member(s, 1))).toEqual(ben);
  });

  it('takes a player as soon as they are within 20 units', () => {
    const s = createAdventure(1);
    put(s, 0, inRoom('hall', 1575, 640));
    step(s, input({ right: true }));
    expect(member(s, 0).x).toBe(inRoom('hall', 1579, 0).x);
    step(s, input({ right: true }));
    expect(where(member(s, 0))).toEqual({ x: pad('cellar/T1').x, y: pad('cellar/T1').y });
  });

  it('does nothing on a teleport without a destination', () => {
    const s = createAdventure(1);
    put(s, 0, inRoom('hall', 1600, 1100));
    run(s, {}, 30);
    expect(where(member(s, 0))).toEqual(inRoom('hall', 1600, 1100));
  });

  it('takes two players at once', () => {
    const s = group(['Ana', 'Ben']);
    for (const i of [0, 1]) put(s, i, inRoom('hall', 1590 + 20 * i, 640));
    step(s, [input(), input()]);
    for (const i of [0, 1]) expect(where(member(s, i))).toEqual(where(pad('cellar/T1')));
  });

  it('never misses a player crossing it at full speed', () => {
    for (let k = 0; k <= 38; k++) {
      const s = createAdventure(1);
      put(s, 0, inRoom('hall', 1540 + (k % 4), 621 + k));
      run(s, { right: true }, 40);
      expect(sameRoom(s, member(s, 0), pad('cellar/T1'))).toBe(true);
    }
  });
});

describe('Arriving does not send you back', () => {
  it('keeps a player who stands still, and one who stays within 30 units', () => {
    const s = createAdventure(1);
    put(s, 0, pad('hall/T1'));
    run(s, {}, 120);
    expect(where(member(s, 0))).toEqual(where(pad('cellar/T1')));
    run(s, { right: true }, 7);
    run(s, { left: true }, 7);
    expect(roomTitle(member(s, 0))).toBe('Cellar');
  });

  it('takes them back once they have walked 40 units away and return', () => {
    const s = createAdventure(1);
    put(s, 0, pad('hall/T1'));
    run(s, {}, 1);
    run(s, { right: true }, 10);
    expect(roomTitle(member(s, 0))).toBe('Cellar');
    run(s, { left: true }, 10);
    expect(roomTitle(member(s, 0))).toBe('The Hall');
  });
});

describe('Shooting in an adventure', () => {
  it('fires 6 bullets in a second without upgrades', () => {
    const s = group(['Ana']);
    run(s, { fire: true }, 60);
    expect(member(s, 0).shotsFired).toBe(6);
  });

  it("uses a solo player's gun upgrades, cannons and rank", () => {
    const s = createAdventure(1, progressOf({ fireLevel: 5, cannonSpeedLevel: 4, cannons: [90, 180], pierceLevel: 3 }));
    run(s, { fire: true }, 1);
    expect(s.bullets).toHaveLength(3);
    run(s, { fire: true }, 59);
    expect(member(s, 0).shotsFired).toBe(12);
    const ranked = createAdventure(1, progressOf({ fireLevel: 5 }));
    member(ranked, 0).rank = 10;
    run(ranked, { fire: true }, 60);
    expect(member(ranked, 0).shotsFired).toBe(16);
  });

  it('fires along the aim stick, with auto-fire on or off', () => {
    for (const autoFire of [true, false]) {
      const s = createAdventure(1);
      step(s, input({ aimDir: { x: 0, y: 1 }, fire: true, autoFire }));
      expect(s.bullets[0]).toMatchObject({ vx: 0, vy: 600 });
    }
  });
});

describe('Bullets in rooms', () => {
  it('end at walls and at the edge of their room', () => {
    const s = createAdventure(1);
    put(s, 0, inRoom('cellar', 900, 100));
    let furthest = 0;
    step(s, input({ fire: true, aimDir: { x: 1, y: 0 } }));
    for (let t = 0; t < 60; t++) {
      step(s, input());
      for (const b of s.bullets) furthest = Math.max(furthest, b.x);
    }
    expect(s.bullets).toHaveLength(0);
    expect(furthest).toBeGreaterThan(930);
    expect(furthest).toBeLessThanOrEqual(956);
    put(s, 0, inRoom('hall', 800, 200));
    step(s, input({ fire: true, aimDir: { x: 1, y: 0 } }));
    run(s, {}, 12);
    expect(s.bullets).toHaveLength(0);
  });

  it('fly over players and teleports', () => {
    const s = group(['Ana', 'Ben']);
    put(s, 0, inRoom('hall', 1500, 640));
    put(s, 1, inRoom('hall', 1540, 640));
    step(s, [input({ fire: true, aimDir: { x: 1, y: 0 } }), input()]);
    for (let t = 0; t < 24; t++) step(s, [input(), input()]);
    expect(s.bullets).toHaveLength(1);
    expect(s.bullets[0]!.x).toBeCloseTo(inRoom('hall', 1750, 0).x);
    expect(s.bullets[0]!.y).toBe(640);
    expect(member(s, 1).lives).toBe(2);
  });
});

it('The same walking speed for everyone', () => {
  const s = createAdventure(1, progressOf({ speedLevel: 5 }));
  member(s, 0).rank = 10;
  put(s, 0, inRoom('hall', 300, 900));
  run(s, { right: true }, 60);
  expect(member(s, 0).x).toBeCloseTo(inRoom('hall', 540, 0).x);
  run(s, { move: { x: -0.5, y: 0 } }, 60);
  expect(member(s, 0).x).toBeCloseTo(inRoom('hall', 420, 0).x);
});

describe('Completing the adventure', () => {
  let atExit: Vec;
  beforeAll(() => void (atExit = inRoom('cellar', 700, 400)));

  it('ends when a solo player reaches the exit', () => {
    const s = createAdventure(1);
    put(s, 0, { x: atExit.x - 63, y: atExit.y });
    step(s, input());
    expect(s.phase).toBe('playing');
    step(s, input({ right: true }));
    expect(s.phase).toBe('complete');
  });

  it('waits for everyone, says how many are there, and ends when the missing one leaves', () => {
    const s = group();
    expect(exitLine(s)).toBeNull();
    put(s, 0, atExit);
    put(s, 1, { x: atExit.x + 59, y: atExit.y });
    step(s, [input(), input(), input()]);
    expect(s.phase).toBe('playing');
    expect(exitLine(s)).toBe('At the exit: 2 / 3');
    removeMember(s, 3);
    step(s, [input(), input()]);
    expect(s.phase).toBe('complete');
  });

  it("never ends in a browser's own copy", () => {
    const s = group(['Ana']);
    put(s, 0, atExit);
    stepAhead(s, [input()]);
    expect(s.phase).toBe('playing');
  });
});

describe('Adventure complete screen', () => {
  const complete = (names?: string[]) => {
    const s = names ? group(names) : createAdventure(1);
    s.players.forEach((_, i) => put(s, i, inRoom('cellar', 700, 400)));
    s.runTicks = Math.round(125.4 * 60) - 1;
    step(s, s.players.map(() => input()));
    return s;
  };

  it('shows the time in minutes and seconds, and it stands still', () => {
    const s = complete();
    expect(adventureTime(s)).toBe('2:05');
    run(s, {}, 300);
    expect(adventureTime(s)).toBe('2:05');
  });

  it('starts again on Space, but not in the first half second', () => {
    const s = complete(['Ana', 'Ben']);
    for (let t = 1; t < SHOP_INPUT_GUARD_TICKS; t++) step(s, [input({ action: true }), input()]);
    expect(s.phase).toBe('complete');
    step(s, [input(), input({ action: true })]);
    expect(s.phase).toBe('playing');
    expect(s.runTicks).toBe(0);
    for (const m of s.players) expect(roomTitle(m)).toBe('The Hall');
  });

  it('is what someone sees who joins then', () => {
    const s = complete(['Ana']);
    addMember(s, 'Ben');
    expect(s.phase).toBe('complete');
  });
});

it('waits while everyone is gone, and goes on for whoever joins then', () => {
  const s = group(['Ana']);
  put(s, 0, inRoom('cellar', 300, 300));
  run(s, {}, 100);
  removeMember(s, 1);
  expect(s.phase).toBe('playing');
  step(s, []);
  addMember(s, 'Ben');
  expect(s.runTicks).toBe(100);
  expect(roomTitle(member(s, 0))).toBe('The Hall');
  step(s, [input()]);
  expect(s.runTicks).toBe(101);
});

it('Nothing else happens in an adventure', () => {
  const progress = progressOf({ coins: 900, turrets: 2, lifeLevel: 3, cannons: [90] });
  const s = createAdventure(1, progress);
  const every = Object.fromEntries(Object.entries(input()).filter(([, v]) => v === false).map(([k]) => [k, true]));
  for (let t = 0; t < 60 * 40; t++) step(s, input(t % 7 === 0 ? { ...every, up: false, left: false } : { fire: true }));
  expect(s).toMatchObject({ phase: 'playing', paused: false, wave: 1, score: 0, hits: 0, enemies: [], shooters: [], boss: null, pickup: null, turrets: [], builtWalls: [], grenades: [], laserBeams: [] });
  expect(s.progress).toEqual({ ...progress, turrets: 0 });
  expect(s.progressRevision).toBe(0);
  expect(progress).toEqual(progressOf({ coins: 900, turrets: 2, lifeLevel: 3, cannons: [90] }));
});
