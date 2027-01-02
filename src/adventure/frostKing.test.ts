import { afterAll, describe, expect, it } from 'vitest';
import { BULLET_SPEED, PLAYER_RADIUS } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect, gapBetween } from '../game/walls';
import { continueAdventure } from './checkpoints';
import { createAdventure } from './adventure';
import { arenaBoss } from './arena';
import { powerUpNumber } from './carried';
import { DIFFICULTIES, DIFFICULTY_ORDER } from './difficulty';
import { marked, shieldStops } from './frostEnemies';
import { CIRCLES_APART } from './frostKing';
import { groundAt, isHole, plateThere } from './ground';
import { FROST_RADIUS, wallGlows, wallStands } from './iceWalls';
import { appears, enemy, exit, ground, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/** `arena` (1920 × 1280) with the king at (960, 640), and `hall` where the adventure starts. */
function rooms(...things: TestObject[]): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('frost-king', 960, 640), ...things]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterAll(() => useRooms(null));

const at = (x: number, y: number): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === 'arena')!.x + x, y });
const put = (s: GameState, i: number, p: Vec, safe = true): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, glide: null, invulnerableTicks: safe ? 1e7 : 0 });
const king = (s: GameState) => s.bosses[0]!;
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}, each?: () => void) => {
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
    each?.();
  }
};
const until = (s: GameState, done: () => boolean, max = 1500): number => {
  for (let t = 1; t <= max; t++) {
    run(s);
    if (done()) return t;
  }
  throw new Error('never');
};
const arena = (d: Difficulty, where: Vec[] | (() => Vec[]), ...things: TestObject[]): GameState => {
  rooms(...things);
  const s = createAdventure(7, undefined, 'solo', d);
  const places = typeof where === 'function' ? where() : where;
  places.forEach((p, i) => {
    if (i > 0) addMember(s, `P${i}`);
    put(s, i, p);
  });
  return s;
};
/** Nothing but the king: what comes to help him would be in the way. */
const alone = (s: GameState) => Object.assign(s, { enemies: [], shooters: [], coming: [] });
const blizzardSoon = (s: GameState) => Object.assign(king(s), { next: 1, shotTicks: 1, attack: null });
const hit = (s: GameState, from: number, damage = 1) => {
  const b = king(s);
  s.bullets.push({ x: b.x + Math.cos(from) * 48, y: b.y + Math.sin(from) * 48, vx: -Math.cos(from) * BULLET_SPEED, vy: -Math.sin(from) * BULLET_SPEED, damage, owner: 1 });
  const before = b.hp;
  run(s);
  return before - b.hp;
};

describe('Frost King', () => {
  it('begins 2 seconds after he wakes, makes his attacks in turn, and waits 2 seconds after each', () => {
    const s = arena('easy', () => [at(300, 640)]);
    const log: [string, number, number][] = [];
    let was: string | undefined;
    run(s, 30 * 60, {}, () => {
      const now = king(s).attack?.what;
      if (now !== was) log.push([now ?? '-', s.runTicks, s.iceWalls.length + s.frost.filter(marked).length]);
      was = now;
    });
    expect(log.map(([what]) => what).slice(0, 5)).toEqual(['ice-walls', '-', 'blizzard', '-', 'ice-walls']);
    expect(log[0]![1]).toBe(120);
    expect(log[1]![1] - log[0]![1]).toBe(360);
    expect(log[2]![1] - log[1]![1]).toBe(120);
    expect(log[3]![1] - log[2]![1]).toBe(150);
    // The attack is over when the last wall has shattered or the last circle has struck.
    expect([log[1]![2], log[3]![2]]).toEqual([0, 0]);
  });

  it('is called Frost King, has 20000 health on Easy and 30000 on Medium and Hard', () => {
    for (const [d, hp] of [['easy', 20000], ['medium', 30000], ['hard', 30000]] as const) {
      const s = arena(d, () => [at(300, 640)]);
      run(s);
      expect(arenaBoss(s, member(s, 0))).toEqual({ name: 'Frost King', hp, maxHp: hp });
    }
  });

  it('walks through his own walls towards players', () => {
    const s = arena('easy', () => [at(300, 640)]);
    until(s, () => s.iceWalls.some(wallStands));
    const b = king(s);
    // One right in front of him.
    Object.assign(s.iceWalls[0]!, { x: b.x - 70, y: b.y - 60, w: 20, h: 120 });
    const { x, y } = b;
    run(s, 200);
    expect(x - b.x).toBeCloseTo(150, 0);
    expect(b.y).toBeCloseTo(y, 0);
  });
});

describe('Ice walls', () => {
  it('marks 4 for a second, raises them for 5, lets them glow in the last one, and then each bursts into 8 shards', () => {
    const s = arena('easy', () => [at(300, 640)]);
    until(s, () => s.iceWalls.length > 0);
    expect(s.iceWalls.map((w) => Math.max(w.w, w.h) + Math.min(w.w, w.h))).toEqual([140, 140, 140, 140]);
    expect(until(s, () => s.iceWalls.some(wallStands))).toBe(60);
    expect(until(s, () => s.iceWalls.some(wallGlows))).toBe(240);
    const walls = s.iceWalls;
    expect(until(s, () => s.iceWalls.length === 0)).toBe(60);
    expect(s.shooterShots).toHaveLength(32);
    for (const shot of s.shooterShots) {
      expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(150);
      expect(Math.min(...walls.map((w) => distanceToRect(shot, w)))).toBeGreaterThan(0);
    }
  });

  it('they stop shots, bullets and players, and sight', () => {
    const s = arena('easy', () => [at(300, 640)]);
    until(s, () => s.iceWalls.some(wallStands));
    alone(s);
    const w = s.iceWalls[0]!;
    const c = { x: w.x + w.w / 2, y: w.y + w.h / 2 };
    const across = w.w > w.h ? { x: 0, y: 1 } : { x: 1, y: 0 };
    const side = (d: number) => ({ x: c.x + across.x * d, y: c.y + across.y * d });
    put(s, 0, side(30), false);
    Object.assign(king(s), at(1700, 1100));
    s.shooterShots.push({ ...side(-40), vx: across.x * 150, vy: across.y * 150 });
    s.bullets.push({ ...side(-60), vx: across.x * 600, vy: across.y * 600, damage: 1, owner: 1 });
    run(s, 40);
    expect([s.shooterShots, s.bullets, member(s, 0).lives]).toEqual([[], [], 2]);
    run(s, 60, across.x ? { left: true } : { up: true });
    expect(distanceToRect(member(s, 0), w)).toBeCloseTo(PLAYER_RADIUS);
  });

  it('whoever stays on a mark is next to the wall, unhurt; so are enemies', () => {
    const s = arena('easy', () => [at(300, 640)], enemy('chaser', 400, 400));
    until(s, () => s.iceWalls.length > 0);
    const w = s.iceWalls[0]!;
    const foe = s.enemies[0]!;
    run(s, 59);
    put(s, 0, { x: w.x + w.w / 2 + 3, y: w.y + w.h / 2 + 3 }, false);
    Object.assign(foe, { x: w.x + 4, y: w.y + 4 });
    // Not hurt by each other.
    member(s, 0).invulnerableTicks = 5;
    run(s);
    expect(distanceToRect(member(s, 0), w)).toBeGreaterThanOrEqual(PLAYER_RADIUS - 1e-6);
    expect(distanceToRect(foe, w)).toBeGreaterThan(5);
    expect(member(s, 0).lives).toBe(2);
  });

  it('a shard costs a life, misses who stands between two ways, and is stopped by a wall of the arena', () => {
    const shattered = (place: (shot: { vx: number; vy: number }, c: Vec) => Vec, cover = false) => {
      const s = arena('easy', () => [at(300, 640)]);
      until(s, () => s.iceWalls.length > 0);
      const w = s.iceWalls[0]!;
      s.iceWalls = [{ ...w, ticks: 358 }];
      Object.assign(king(s), at(1700, 1100), { attack: null, shotTicks: 1e6 });
      // The ways are known once it has burst.
      const twin = structuredClone(s);
      run(twin, 2);
      const c = { x: w.x + w.w / 2, y: w.y + w.h / 2 };
      const shots = twin.shooterShots.map(({ vx, vy }) => ({ vx, vy }));
      const a = Math.atan2(shots[0]!.vy, shots[0]!.vx);
      const p = place({ vx: Math.cos(a), vy: Math.sin(a) }, c);
      put(s, 0, p, false);
      Object.assign(king(s), at(1700, 1100), { attack: null, shotTicks: 1e6 });
      if (cover) s.walls = theWorld()!.rooms.find((r) => r.id === 'arena')!.walls;
      run(s, 120);
      return member(s, 0).lives;
    };
    expect(shattered((d, c) => ({ x: c.x + d.vx * 100, y: c.y + d.vy * 100 }))).toBe(1);
    const between = Math.PI / 8;
    expect(shattered((d, c) => ({ x: c.x + (d.vx * Math.cos(between) - d.vy * Math.sin(between)) * 100, y: c.y + (d.vx * Math.sin(between) + d.vy * Math.cos(between)) * 100 }))).toBe(2);
    // Behind a wall of the arena.
    const s = arena('easy', () => [at(640, 300)], wall(600, 200, 20, 200));
    alone(s);
    Object.assign(king(s), at(1700, 1100), { shotTicks: 1e6 });
    put(s, 0, at(640, 300), false);
    s.shooterShots = [{ ...at(500, 300), vx: 150, vy: 0 }];
    run(s, 120);
    expect([member(s, 0).lives, s.shooterShots]).toEqual([2, []]);
  });

  it('in 1000 attacks none is near another, a wall, the king or a teleport, and nobody ends up inside one', () => {
    rooms(wall(500, 300, 20, 200), wall(1380, 780, 20, 200), wall(860, 200, 200, 20), wall(860, 1060, 200, 20));
    const room = theWorld()!.rooms.find((r) => r.id === 'arena')!;
    let fewest = 9;
    for (let k = 0; k < 1000; k++) {
      const s = createAdventure(k + 1, undefined, 'solo', DIFFICULTY_ORDER[k % 3]!);
      const random = (n: number) => ((k * 7919 + n * 104729) % 1000) / 1000;
      put(s, 0, at(60 + random(1) * 1800, 60 + random(2) * 1160));
      if (k % 2) addMember(s, 'Ben');
      if (k % 2) put(s, 1, at(60 + random(3) * 1800, 60 + random(4) * 1160));
      run(s);
      Object.assign(king(s), at(200 + random(5) * 1500, 200 + random(6) * 880), { shotTicks: 1 });
      run(s);
      const walls = s.iceWalls;
      fewest = Math.min(fewest, walls.length - DIFFICULTIES[s.difficulty].boss.iceWalls);
      walls.forEach((w, i) => {
        const others = [...room.walls, ...walls.slice(i + 1), { x: room.x - 1, y: -1, w: 1, h: 1282 }, { x: room.x + 1920, y: -1, w: 1, h: 1282 }, { x: room.x, y: -1, w: 1920, h: 1 }, { x: room.x, y: 1280, w: 1920, h: 1 }];
        for (const o of others) if (gapBetween(w, o) < 100 - 1e-6) expect([k, w, o]).toBe('far enough');
        if (distanceToRect(king(s), w) < 59 || distanceToRect(at(150, 150), w) < 60) expect([k, w]).toBe('free');
      });
      // Everyone walks somewhere, over the marks too.
      const keys = { right: k % 4 === 0, left: k % 4 === 1, up: k % 4 === 2, down: k % 4 === 3 };
      for (let t = 0; t < 62; t++) step(s, s.players.map(() => input(keys)));
      for (const m of s.players) for (const w of s.iceWalls) if (distanceToRect(m, w) < PLAYER_RADIUS - 1e-6) expect([k, m.slot]).toBe('not inside');
    }
    expect(fewest).toBe(0);
  }, 30_000);

  it('are gone without shards when he is defeated, or the fight is over', () => {
    const s = arena('easy', () => [at(300, 640)]);
    until(s, () => s.iceWalls.some(wallStands));
    const before = s.walls.length;
    king(s).hp = 1;
    hit(s, 0, 5);
    expect([s.bosses, s.iceWalls, s.shooterShots]).toEqual([[], [], []]);
    expect(s.walls.length).toBe(before - 4);
    const other = arena('easy', () => [at(300, 640)]);
    until(other, () => other.iceWalls.some(wallStands));
    Object.assign(member(other, 0), { x: theWorld()!.start.x, y: theWorld()!.start.y });
    run(other);
    expect([other.iceWalls, king(other).attack, king(other).hp]).toEqual([[], null, 20000]);
  });
});

describe('Blizzard', () => {
  it('on Easy marks 2 rounds of 8 circles, the first one under the player, with 40 units between any two', () => {
    const s = arena('easy', () => [at(300, 640)]);
    alone(s);
    blizzardSoon(s);
    run(s);
    const first = s.frost;
    expect(first).toHaveLength(8);
    expect(first[0]).toMatchObject({ x: member(s, 0).x, y: member(s, 0).y });
    first.forEach((c, i) => first.slice(i + 1).forEach((o) => expect(distance(c, o)).toBeGreaterThanOrEqual(CIRCLES_APART)));
    const ticks = until(s, () => s.frost.length > 8);
    expect([ticks, s.frost.length]).toEqual([90, 16]);
    expect(until(s, () => !king(s).attack)).toBe(60);
    run(s, 100);
    expect(s.frost).toHaveLength(16);
    expect(groundAt(s, first[0]!)).toBe('snow');
  });

  it('marks one circle for each of four players far apart, and one for two close together', () => {
    const s = arena('easy', () => [at(300, 300), at(700, 300), at(300, 900), at(1500, 900)]);
    blizzardSoon(s);
    run(s);
    expect(s.frost).toHaveLength(8);
    for (const m of s.players) expect(s.frost.filter((c) => distance(c, m) < 1)).toHaveLength(1);
    const pair = arena('easy', () => [at(300, 300), at(350, 300)]);
    blizzardSoon(pair);
    run(pair);
    expect(pair.frost.filter((c) => distance(c, at(325, 300)) < 200)).toHaveLength(1);
    expect(pair.frost).toHaveLength(8);
  });

  it('mages mark nothing until the last round has struck', () => {
    const s = arena('easy', () => [at(300, 640)], enemy('mage', 300, 300, 4), enemy('mage', 300, 980, 4));
    run(s, 2);
    for (const e of s.shooters) e.shotTicks = 20;
    blizzardSoon(s);
    run(s, 2);
    let most = 0;
    while (king(s).attack) {
      run(s);
      most = Math.max(most, s.frost.length);
    }
    expect(most).toBe(16);
    run(s, 2);
    expect(s.frost.length).toBeGreaterThan(16);
  });

  it('hurts once who stays, and in 1000 rounds on all kinds of ground nobody who walks out after 0.2 seconds', () => {
    rooms(ground('snow', 200, 200, 600, 400), ground('ice', 1000, 200, 600, 400), ground('thin-ice', 200, 700, 640, 400));
    const still = createAdventure(3);
    put(still, 0, at(1000, 900), false);
    alone(still);
    blizzardSoon(still);
    run(still, 64);
    expect(member(still, 0).lives).toBe(1);
    for (let k = 0; k < 1000; k++) {
      const s = createAdventure(k + 1);
      alone(s);
      const random = (n: number) => ((k * 7919 + n * 104729) % 9973) / 9973;
      const field = [at(210, 210), at(1010, 210), at(210, 710), at(1000, 700)][k % 4]!;
      for (let i = 0; i < 1 + (k % 4); i++) {
        if (i > 0) addMember(s, `P${i}`);
        put(s, i, i === 0 || k % 8 < 4 ? { x: field.x + random(2 * i + 1) * 580, y: field.y + random(2 * i + 2) * 380 } : at(300 + random(2 * i + 1) * 1300, 250 + random(2 * i + 2) * 800), false);
      }
      Object.assign(king(s), at(1750, 1150));
      // Some plates are holes by then.
      if (k % 4 === 2) s.cracks = Array.from({ length: 10 }, (_, i) => ({ plate: Math.floor(random(50 + i) * 40), ticks: 70 })).filter((c, i, all) => all.findIndex((o) => o.plate === c.plate) === i);
      blizzardSoon(s);
      run(s);
      Object.assign(king(s), at(1750, 1150));
      const mine = s.players.map((m) => s.frost.find((c) => distance(c, m) <= FROST_RADIUS + 2));
      run(s, 11);
      for (let t = 0; t < 50; t++) {
        step(s, s.players.map((m, i) => {
          const c = mine[i];
          if (!c || distance(c, m) >= FROST_RADIUS + 2) return input();
          const d = distance(c, m);
          return input({ move: d < 1 ? { x: 1, y: 0 } : { x: (m.x - c.x) / d, y: (m.y - c.y) / d } });
        }));
      }
      if (s.players.some((m) => m.lives < 2)) expect([k, s.players.map((m) => m.lives)]).toBe('unhurt');
    }
  }, 30_000);
});

describe('The king at half his health', () => {
  const weak = (d: Difficulty = 'easy', ...things: TestObject[]) => {
    const s = arena(d, () => [at(300, 640)], ...things);
    run(s);
    king(s).hp = king(s).maxHp * 0.46;
    run(s, 2);
    king(s).shotTicks = 1e6;
    return s;
  };

  it('loses no health from the front, but from behind, and a blast wave takes the shield down for 1.5 seconds', () => {
    const s = weak();
    expect(king(s).facing).toBeCloseTo(Math.PI);
    expect([hit(s, Math.PI, 30), hit(s, 0, 30)]).toEqual([0, 30]);
    const b = king(s);
    put(s, 0, { x: b.x - 150, y: b.y });
    member(s, 0).items = [powerUpNumber('blast-wave')];
    const { x } = b;
    run(s, 1, { laser: true });
    const waited = until(s, () => !!b.shieldDown);
    expect(waited).toBeLessThan(30);
    // Never pushed away, only walking on.
    expect(b.x).toBeLessThan(x);
    expect(hit(s, Math.PI, 30)).toBe(30);
    run(s, 92);
    expect(hit(s, Math.PI, 30)).toBe(0);
  });

  it('the laser bot does nothing from the front', () => {
    const s = weak();
    const b = king(s);
    put(s, 0, { x: b.x - 200, y: b.y });
    member(s, 0).items = [powerUpNumber('laser-bot')];
    const { hp } = b;
    run(s, 30);
    expect(s.botShots.length + member(s, 0).botTicks).toBeGreaterThan(0);
    expect(b.hp).toBe(hp);
  });

  it('someone who runs round him at 120 units in deep snow can hit his back within 8 seconds', () => {
    const s = weak('easy', ground('snow', 400, 200, 1200, 900));
    const b = king(s);
    put(s, 0, { x: b.x - 120, y: b.y });
    const m = member(s, 0);
    let ticks = 0;
    for (; ticks < 480; ticks++) {
      const a = Math.atan2(m.y - b.y, m.x - b.x);
      const d = distance(m, b);
      // Along the circle, and back to it.
      const pull = (120 - d) / 20;
      run(s, 1, { move: { x: -Math.sin(a) + Math.cos(a) * pull, y: Math.cos(a) + Math.sin(a) * pull } });
      if (!shieldStops(b, b.x - m.x, b.y - m.y)) break;
    }
    expect(ticks).toBeLessThan(480);
  });

  it('attacks go on, the shield stays when he heals, and is gone when the fight starts over', () => {
    const s = weak('medium');
    const b = king(s);
    b.hp = b.maxHp * 0.6;
    b.shotTicks = 1;
    run(s, 5);
    expect([b.facing !== undefined, !!b.attack, b.weakened]).toEqual([true, true, true]);
    Object.assign(member(s, 0), theWorld()!.start);
    run(s);
    expect([b.facing, b.weakened, b.hp]).toEqual([undefined, undefined, b.maxHp]);
  });
});

describe('Ground that appears', () => {
  const things = [ground('snow', 600, 400, 400, 400), appears(ground('thin-ice', 800, 400, 400, 400), 'boss-half')];

  it('is there at half his health, over what was there, with whole plates that crack', () => {
    const s = arena('easy', () => [at(900, 600)], ...things);
    run(s);
    Object.assign(king(s), at(1700, 1100), { shotTicks: 1e6 });
    run(s, 30);
    expect([groundAt(s, at(700, 500)), groundAt(s, at(900, 500)), groundAt(s, at(1100, 500)), s.cracks]).toEqual(['snow', 'snow', null, []]);
    king(s).hp = 10000;
    run(s);
    expect([groundAt(s, at(700, 500)), groundAt(s, at(900, 500)), groundAt(s, at(1100, 500)), s.cracks]).toEqual(['snow', 'thin-ice', 'thin-ice', []]);
    run(s);
    expect(s.cracks.length).toBeGreaterThan(0);
    // Snow of a circle lies on top.
    s.frost.push({ ...at(1100, 500), ticks: 100 });
    expect(groundAt(s, at(1100, 500))).toBe('snow');
  });

  it('covers plates that were there: their cracks and holes are gone', () => {
    const s = arena('easy', () => [at(300, 300)], ground('thin-ice', 800, 400, 160, 80), appears(ground('snow', 880, 400, 80, 80), 'boss-half'));
    run(s);
    Object.assign(king(s), at(1700, 1100), { shotTicks: 1e6 });
    s.cracks = [{ plate: 0, ticks: 90 }, { plate: 1, ticks: 90 }];
    king(s).hp = 10000;
    run(s, 2);
    expect(s.cracks.map((c) => [c.plate, isHole(c)])).toEqual([[0, true]]);
    expect([plateThere(s, 0), plateThere(s, 1)]).toEqual([true, false]);
  });

  it('stays when he is defeated, and is gone when the fight starts over', () => {
    const s = arena('easy', () => [at(300, 640)], ...things);
    run(s);
    king(s).hp = 10000;
    run(s);
    king(s).hp = 1;
    hit(s, 0, 9);
    expect([s.bosses, groundAt(s, at(900, 500))]).toEqual([[], 'thin-ice']);
    const again = arena('easy', () => [at(900, 500)], ...things);
    run(again);
    king(again).hp = 10000;
    run(again, 3);
    expect(again.cracks.length).toBeGreaterThan(0);
    Object.assign(member(again, 0), theWorld()!.start);
    run(again, 2);
    expect([groundAt(again, at(900, 500)), again.cracks]).toEqual(['snow', []]);
  });
});

describe('The Frost King on Medium and Hard', () => {
  it.each([['easy', 4, 2, 8, 120, 45], ['medium', 5, 3, 10, 75, 70], ['hard', 6, 4, 12, 45, 95]] as const)('on %s raises %i walls and sends %i rounds of %i circles', (d, walls, rounds, circles, pause, speed) => {
    const s = arena(d, () => [at(60, 640)]);
    alone(s);
    until(s, () => s.iceWalls.length > 0);
    const from = king(s).x;
    expect(s.iceWalls).toHaveLength(walls);
    run(s, 59);
    expect(king(s).x).toBe(from);
    expect(until(s, () => !king(s).attack)).toBe(301);
    const before = king(s).x;
    run(s, 30);
    expect(before - king(s).x).toBeCloseTo(speed / 2, 0);
    expect(until(s, () => !!king(s).attack) + 30).toBe(pause);
    const marks = new Set<string>();
    while (king(s).attack) {
      for (const c of s.frost.filter(marked)) marks.add(`${c.x},${c.y},${s.runTicks - c.ticks}`);
      run(s);
    }
    expect(marks.size).toBe(rounds * circles);
    expect(member(s, 0).lives).toBe(2);
  });

  it('brings the main boss\'s crowd at half his health, heals, and leaves as many power-ups', () => {
    const s = arena('hard', () => [at(300, 640)]);
    run(s);
    const b = king(s);
    b.hp = b.maxHp / 2;
    run(s);
    const { mainCrowd } = DIFFICULTIES.hard.boss;
    expect(s.coming).toHaveLength(Object.values(mainCrowd!).reduce((x, y) => x + y));
    const { hp } = b;
    run(s, 60);
    expect(b.hp).toBe(hp + 5);
    b.hp = 1;
    hit(s, 0, 9);
    expect(s.dropped).toHaveLength(3);
  });

  it('when everyone dies there is nothing of his left, also after continuing', () => {
    const s = arena('easy', () => [at(300, 640)]);
    until(s, () => s.iceWalls.some(wallStands));
    Object.assign(member(s, 0), { lives: 1, invulnerableTicks: 0 }, { x: king(s).x, y: king(s).y });
    run(s, 2);
    expect(s.phase).toBe('lost');
    continueAdventure(s);
    expect([s.phase, s.iceWalls, s.frost]).toEqual(['playing', [], []]);
  });
});
