import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS } from '../game/constants';
import { addMember } from '../game/group';
import { noise } from '../game/recordedRun';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { groundAt, isHole } from './ground';
import { respawn } from './respawn';
import { sendTo } from './sendTo';
import { enemy, exit, ground, item, roomFile, start, teleport, wall } from './testRooms';
import { theWorld, useRooms } from './theWorld';
import { roomAt } from './world';

/** Hall: snow on the left, a large field of ice in the middle, one of 8 × 6 plates on the right. Den: all ice, with a teleport each way. */
const rooms = () => ({
  hall: roomFile(3840, 1280, [
    start(200, 640), teleport('T1', 1900, 1200, 'den/T1'), exit(3700, 1200),
    ground('snow', 400, 200, 400, 800), ground('ice', 1000, 0, 1000, 1280), ground('thin-ice', 2400, 400, 640, 480), wall(1500, 200, 20, 200),
  ]),
  den: roomFile(960, 640, [teleport('T1', 200, 320, 'hall/T1'), ground('ice', 0, 0, 960, 640)]),
});
beforeAll(() => useRooms(rooms()));
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const hallX = () => at(0, 0).x;
const put = (s: GameState, p: Vec, i = 0) => Object.assign(member(s, i), { x: p.x, y: p.y, glide: null });
const run = (s: GameState, keys: Partial<InputState>, ticks: number, seen: () => void = () => {}) => {
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
    seen();
  }
};
const adventure = (p: Vec): GameState => {
  const s = createAdventure(1);
  put(s, p);
  return s;
};
const pair = () => {
  const s = createAdventure(1, undefined, 'group');
  addMember(s, 'Ana');
  addMember(s, 'Ben');
  return s;
};

describe('Deep snow', () => {
  it.each([[0, 144], [5, 216]])('lets someone with %i speed buffs walk %i units in a second', (buffs, far) => {
    const s = adventure(at(410, 600));
    useRooms({ hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 640), ground('snow', 400, 0, 800, 1280), item('speed', 300, 100)]) });
    try {
      put(s, { x: 410, y: 600 });
      member(s, 0).items = Array.from({ length: buffs }, () => 0);
      run(s, { right: true }, 60);
      expect(member(s, 0).x - 410).toBeCloseTo(far);
    } finally {
      useRooms(rooms());
    }
  });

  it('begins and ends at once at its edge', () => {
    const s = adventure(at(780, 600));
    const steps: number[] = [];
    let x = member(s, 0).x;
    run(s, { right: true }, 20, () => {
      steps.push(Math.round((member(s, 0).x - x) * 10) / 10);
      x = member(s, 0).x;
    });
    expect([...new Set(steps)]).toEqual([2.4, 4]);
  });
});

describe('Who feels the ground', () => {
  it("slows a player down but not the enemy behind them, and doesn't stop bullets or enemies at a hole", () => {
    useRooms({ hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 1000), ground('snow', 400, 400, 400, 400), ground('thin-ice', 1000, 600, 80, 80), enemy('chaser', 1250, 640, 1), enemy('chaser', 420, 200)]) });
    try {
      const s = createAdventure(1);
      const foe = s.enemies[1]!;
      Object.assign(foe, { x: 430, y: 600, awake: true });
      put(s, { x: 600, y: 600 });
      const before = foe.x;
      run(s, { right: true }, 30);
      expect(member(s, 0).x).toBeCloseTo(600 + 72);
      expect(foe.x - before).toBeCloseTo(60);

      const t = createAdventure(1);
      t.cracks = [{ plate: 0, ticks: 100 }];
      put(t, { x: 940, y: 640 });
      const other = t.enemies[0]!;
      run(t, {}, 60);
      expect(other.x).toBeLessThan(1250 - 100);
      expect(other.y).toBeCloseTo(640);
      run(t, { fire: true }, 30);
      step(t, input());
      const u = createAdventure(1);
      u.cracks = [{ plate: 0, ticks: 100 }];
      put(u, { x: 940, y: 640 });
      for (let i = 0; i < 60; i++) step(u, input({ fire: true, aim: { x: 1250, y: 640 } }));
      expect(u.enemies.some((e) => e.id === other.id)).toBe(false);
    } finally {
      useRooms(rooms());
    }
  });
});

describe('Sliding ice', () => {
  const sliding = () => {
    const s = adventure(at(900, 600));
    run(s, { right: true }, 60);
    expect(groundAt(s, member(s, 0))).toBe('ice');
    expect(member(s, 0).glide).toEqual({ x: 240, y: 0 });
    return s;
  };

  it('is entered with the speed one had, and carries on for 72 units and 0.6 seconds', () => {
    const s = sliding();
    const { x } = member(s, 0);
    run(s, {}, 35);
    expect(member(s, 0).glide).not.toBeNull();
    run(s, {}, 1);
    expect(member(s, 0).glide).toBeNull();
    expect(member(s, 0).x - x).toBeGreaterThan(68);
    expect(member(s, 0).x - x).toBeLessThan(76);
    const stood = member(s, 0).x;
    run(s, {}, 10);
    expect(member(s, 0).x).toBe(stood);
  });

  it('takes 1.2 seconds to turn round', () => {
    const s = sliding();
    run(s, { left: true }, 71);
    expect(member(s, 0).glide!.x).toBeGreaterThan(-240);
    run(s, { left: true }, 1);
    expect(member(s, 0).glide!.x).toBeCloseTo(-240);
  });

  it('lets one glide on along a wall that is hit at an angle, and never into it', () => {
    const s = adventure(at(1400, 220));
    member(s, 0).glide = { x: 170, y: 170 };
    run(s, { right: true, down: true }, 40, () => expect(distanceToRect(member(s, 0), s.walls[0]!)).toBeGreaterThan(PLAYER_RADIUS - 1e-6));
    expect(member(s, 0).x).toBeCloseTo(at(1500 - PLAYER_RADIUS, 0).x);
    expect(member(s, 0).glide!.x).toBeCloseTo(0);
    expect(member(s, 0).glide!.y).toBeGreaterThan(150);
  });

  it('ends at its edge: without steering one stands still at once', () => {
    const s = adventure(at(1980, 600));
    member(s, 0).glide = { x: 240, y: 0 };
    run(s, {}, 10);
    const { x } = member(s, 0);
    expect(x).toBeGreaterThanOrEqual(at(2000, 0).x);
    expect(x).toBeLessThan(at(2005, 0).x);
    expect(member(s, 0).glide).toBeNull();
  });

  it('follows a half-pushed stick at half speed', () => {
    const s = adventure(at(1100, 600));
    run(s, { move: { x: 0.5, y: 0 } }, 60);
    expect(member(s, 0).glide).toEqual({ x: 120, y: 0 });
  });

  it('remembers no speed in rooms without ice', () => {
    useRooms({ hall: roomFile(960, 640, [start(200, 320), exit(800, 320)]) });
    const s = createAdventure(1);
    run(s, { right: true }, 5);
    expect(member(s, 0).glide).toBeNull();
    useRooms(rooms());
  });

  it('never takes anyone into a wall or out of the room in 1000 random walks', () => {
    for (let k = 0; k < 1000; k++) {
      const s = adventure(at(1020 + noise(k) * 460, 30 + noise(k + 5000) * 1200));
      for (let t = 0; t < 90; t++) {
        const turn = Math.floor(noise(k * 1000 + Math.floor(t / 15)) * 9);
        step(s, input({ up: turn % 3 === 0, down: turn % 3 === 1, left: turn < 3, right: turn >= 6 }));
        const m = member(s, 0);
        const room = roomAt(theWorld()!, m)!;
        if (!(m.x >= room.x + 14 && m.y >= 14 && m.x <= room.x + room.w - 14 && m.y <= room.h - 14 && s.walls.every((w) => distanceToRect(m, w) > PLAYER_RADIUS - 1e-6))) expect([k, t, m.x, m.y]).toBe('inside');
      }
    }
  }, 20_000);
});

describe('Nothing carries a glide along', () => {
  it('stands still on the ice behind a teleport, until they steer', () => {
    const s = adventure(at(1900, 1120));
    member(s, 0).glide = { x: 0, y: 240 };
    run(s, {}, 30);
    expect(roomAt(theWorld()!, member(s, 0))!.id).toBe('den');
    expect([member(s, 0).x, member(s, 0).y]).toEqual([at(200, 320, 'den').x, 320]);
    run(s, { right: true }, 10);
    expect(member(s, 0).x).toBeGreaterThan(at(200, 320, 'den').x);
  });

  it('nor does a move by command, or being brought back', () => {
    const s = adventure(at(1100, 600));
    member(s, 0).glide = { x: 240, y: 0 };
    sendTo(s, member(s, 0), { room: 0 });
    expect(member(s, 0).glide).toBeNull();
    Object.assign(member(s, 0), { out: true, lives: 0, glide: { x: 240, y: 0 } });
    respawn(s, member(s, 0));
    expect(member(s, 0).glide).toBeNull();
  });
});

describe('Breaking ice', () => {
  const crack = (s: GameState, plate: number) => s.cracks.find((c) => c.plate === plate);

  it('breaks behind whoever walks across it, and is whole again 5 seconds later', () => {
    // Along the middle of the top row, from left to right.
    const s = adventure(at(2370, 440));
    const held = new Map<number, number>();
    run(s, { right: true }, 190);
    expect(member(s, 0).x).toBeGreaterThan(at(3054, 0).x);
    expect(s.cracks.filter(isHole).map((c) => c.plate)).toEqual(expect.arrayContaining([0, 1, 2, 3]));
    for (let t = 0; t < 400; t++) {
      for (const c of s.cracks) if (isHole(c)) held.set(c.plate, (held.get(c.plate) ?? 0) + 1);
      step(s, input());
    }
    expect(s.cracks).toEqual([]);
    expect(held.get(7)).toBe(300);
  });

  it('stays cracked under someone who stands on it, and breaks when they step off', () => {
    const s = adventure(at(2440, 440));
    run(s, {}, 600);
    expect(s.cracks).toEqual([{ plate: 0, ticks: 60 }]);
    run(s, { left: true }, 20);
    expect(isHole(crack(s, 0)!)).toBe(true);
  });

  it('bears enemies and bodies', () => {
    const s = pair();
    Object.assign(member(s, 0), at(3300, 600));
    Object.assign(member(s, 1), at(2440, 440), { out: true, lives: 0 });
    run(s, {}, 30);
    expect(s.cracks).toEqual([]);
    s.cracks = [{ plate: 0, ticks: 30 }];
    run(s, {}, 300);
    expect(s.cracks).toEqual([{ plate: 0, ticks: 60 }]);
  });

  it('goes on without anybody near', () => {
    const s = adventure(at(300, 300));
    s.cracks = [{ plate: 9, ticks: 0 }];
    run(s, {}, 360);
    expect(s.cracks).toHaveLength(1);
    run(s, {}, 1);
    expect(s.cracks).toEqual([]);
  });
});

describe('Holes block the way', () => {
  it('stops a player at the edge, who can walk along it', () => {
    const s = adventure(at(2370, 440));
    s.cracks = [{ plate: 0, ticks: 61 }];
    run(s, { right: true }, 60);
    expect(member(s, 0).x).toBeCloseTo(at(2400 - PLAYER_RADIUS, 0).x);
    const { y } = member(s, 0);
    run(s, { right: true, down: true }, 5);
    expect(member(s, 0).y).toBeGreaterThan(y + 10);
  });

  it('lets someone shut in by holes walk on after at most 5 seconds', () => {
    const s = adventure(at(2400 + 3.5 * 80, 400 + 2.5 * 80));
    const own = 2 * 8 + 3;
    s.cracks = [own - 9, own - 8, own - 7, own - 1, own + 1, own + 7, own + 8, own + 9].map((plate) => ({ plate, ticks: 61 }));
    run(s, { right: true }, 200);
    expect(member(s, 0).x).toBeLessThan(at(2720, 0).x);
    run(s, { right: true }, 110);
    expect(member(s, 0).x).toBeGreaterThan(at(2720, 0).x);
  });

  it('is whole at once where a command puts someone, also half over it', () => {
    const s = pair();
    Object.assign(member(s, 0), at(2392, 440));
    s.cracks = [{ plate: 0, ticks: 100 }, { plate: 5, ticks: 100 }];
    Object.assign(member(s, 1), at(300, 300));
    member(s, 0).x = at(2386, 0).x;
    sendTo(s, member(s, 1), { member: member(s, 0) });
    member(s, 1).x += 10;
    step(s, [input(), input({ right: true })]);
    expect(s.cracks.map((c) => [c.plate, c.ticks > 60])).toEqual([[5, true], [0, false]]);
    run(s, {}, 1);
    const { x } = member(s, 1);
    for (let t = 0; t < 10; t++) step(s, [input(), input({ right: true })]);
    expect(member(s, 1).x).toBeGreaterThan(x + 30);
  });

  it('never keeps anyone from moving for more than 6 seconds, nor lets them over a hole, in 1000 random walks', () => {
    for (let k = 0; k < 1000; k++) {
      const s = adventure(at(2420 + noise(k) * 600, 420 + noise(k + 5000) * 440));
      const m = member(s, 0);
      // Wanders for a while, then wants out to one side.
      for (let t = 0; t < 240; t++) {
        const turn = Math.floor(noise(k * 1000 + Math.floor(t / 20)) * 9);
        step(s, input({ up: turn % 3 === 0, down: turn % 3 === 1, left: turn < 3, right: turn >= 6 }));
        if (s.cracks.some((c) => isHole(c) && distanceToRect(m, theWorld()!.plates[c.plate]!) < PLAYER_RADIUS - 1e-6)) expect([k, t]).toBe('no hole');
      }
      const from = m.x;
      let waited = 0;
      while (Math.abs(m.x - from) < 20 && m.x - hallX() > 2400 && waited <= 360) {
        step(s, input({ left: true }));
        waited++;
      }
      if (waited > 360) expect([k, waited]).toBe('free');
    }
  }, 20_000);
});
