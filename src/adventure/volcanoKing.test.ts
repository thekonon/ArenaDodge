import { afterAll, describe, expect, it } from 'vitest';
import { BULLET_SPEED, PLAYER_RADIUS } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { arenaBoss } from './arena';
import { DIFFICULTY_ORDER, rulesOf } from './difficulty';
import { FROST_MARK_TICKS, marked } from './frostEnemies';
import { FROST_RADIUS } from './iceWalls';
import { CIRCLES_APART } from './frostKing';
import { groundAt } from './ground';
import { lasersOf, lasersOn, laserStrips } from './laserBoss';
import { appears, enemy, exit, ground, mapProps, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { VOLCANO_TICKS } from './volcanoKing';

/** `arena` (1920 × 1280), hot, with the king in the middle, and `hall` where the adventure starts. */
const arena = (d: Difficulty, where: [number, number][], ...things: TestObject[]): GameState => {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('volcano-king', 960, 640), ground('water', 40, 1100, 200, 100), ...things], mapProps({ hot: true })),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(7, undefined, where.length > 1 ? 'group' : 'solo', d);
  if (where.length > 1) where.forEach((_, i) => addMember(s, `P${i}`));
  where.forEach((p, i) => put(s, i, at(...p)));
  return s;
};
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
const until = (s: GameState, done: () => boolean, max = 3000): void => {
  for (let t = 0; t < max; t++) {
    run(s);
    if (done()) return;
  }
  throw new Error('never');
};
/** His next attack (0 volcanoes, 1 fissures, 2 rocks, 3 charges) comes now. */
const soon = (s: GameState, next: number) => Object.assign(king(s), { next, shotTicks: 1, attack: null });
const half = (s: GameState) => (king(s).hp = king(s).maxHp / 2);

describe('Volcano King', () => {
  it('begins 2 seconds after he wakes, makes his four attacks in turn, and waits 2 seconds after each', () => {
    const s = arena('easy', [[300, 640]]);
    const log: [string, number][] = [];
    let was: string | undefined;
    run(s, 40 * 60, {}, () => {
      const b = king(s);
      const now = b.attack ? (b.attack.what ?? 'lasers') : undefined;
      if (now !== was) log.push([now ?? '-', s.runTicks]);
      was = now;
    });
    expect(log.slice(0, 9).map(([what]) => what)).toEqual(['volcanoes', '-', 'lasers', '-', 'rocks', '-', 'charge', '-', 'volcanoes']);
    expect(log[0]![1]).toBe(120);
    for (const i of [2, 4, 6, 8]) expect(log[i]![1] - log[i - 1]![1]).toBe(120);
  });

  it.each([['easy', 25000], ['medium', 37500], ['hard', 37500]] as const)('has his name and health on %s', (d, hp) => {
    const s = arena(d, [[300, 640]]);
    run(s);
    expect(arenaBoss(s, member(s, 0))).toEqual({ name: 'Volcano King', hp, maxHp: hp });
  });
});

describe('Volcanoes under players', () => {
  it.each([['easy', 3], ['medium', 4], ['hard', 5]] as const)('on %s marks %i circles, one under the player, with a way between them', (d, n) => {
    const s = arena(d, [[300, 640]]);
    soon(s, 0);
    run(s);
    expect(s.frost).toHaveLength(n);
    expect(distance(s.frost[0]!, member(s, 0))).toBe(0);
    for (const a of s.frost) for (const b of s.frost) if (a !== b) expect(distance(a, b)).toBeGreaterThanOrEqual(CIRCLES_APART);
  });

  it('break out after a second, stand as lava for 8, and throw 8 fireballs every 2 seconds', () => {
    const s = arena('easy', [[300, 640]]);
    soon(s, 0);
    run(s);
    const [c] = s.frost;
    run(s, FROST_MARK_TICKS + 1);
    expect([groundAt(s, c!), king(s).attack]).toEqual(['lava', null]);
    Object.assign(king(s), { shotTicks: 1e6 });
    put(s, 0, at(1850, 1200));
    const thrown: [number, number][] = [];
    run(s, VOLCANO_TICKS + 2, {}, () => {
      const fresh = s.shooterShots.filter((b) => b.fire && distance(b, c!) < 40).length;
      // Single ones only fly past, from the others.
      if (fresh === 8 && (thrown.at(-1)?.[0] ?? -99) < s.runTicks - 20) thrown.push([s.runTicks, fresh]);
    });
    expect(thrown.map(([, n]) => n)).toEqual([8, 8, 8]);
    expect(thrown[1]![0] - thrown[0]![0]).toBe(120);
    expect(groundAt(s, c!)).toBeNull();
  });

  it('a player between two fireballs is not hit', () => {
    const s = arena('easy', [[300, 300]]);
    Object.assign(king(s), { shotTicks: 1e6 });
    s.frost = [{ ...at(1000, 300), ticks: FROST_MARK_TICKS + 118, fire: VOLCANO_TICKS, volcano: true }];
    until(s, () => s.shooterShots.length === 8);
    const angles = s.shooterShots.map((b) => Math.atan2(b.vy, b.vx)).sort((a, b) => a - b);
    const a = (angles[2]! + angles[3]!) / 2;
    put(s, 0, { x: at(1000, 300).x + 130 * Math.cos(a), y: 300 + 130 * Math.sin(a) }, false);
    run(s, 40);
    expect(member(s, 0).lives).toBe(2);
  });
});

describe('Fissures and rain of rocks', () => {
  it('fissures are marked for a second, as many as lasers, one towards the player, and hit who stays', () => {
    const s = arena('easy', [[300, 640]]);
    soon(s, 1);
    run(s);
    const b = king(s);
    const room = theWorld()!.rooms.find((r) => r.id === 'arena')!;
    expect(laserStrips(b, room, room.walls, rulesOf(s).boss.lasers)).toHaveLength(3);
    expect(Math.abs(Math.cos(lasersOf(b)!.angle - Math.PI))).toBeCloseTo(1);
    put(s, 0, at(300, 640), false);
    run(s, 58);
    expect([member(s, 0).lives, lasersOn(b)]).toEqual([2, false]);
    run(s, 5);
    expect([member(s, 0).lives, lasersOn(b)]).toEqual([1, true]);
  });

  it('rocks come in as many rounds as a blizzard, and leave lava for 4 seconds', () => {
    for (const d of DIFFICULTY_ORDER) {
      const s = arena(d, [[300, 640]]);
      soon(s, 2);
      let rounds = 0;
      let before = 0;
      run(s, 300, {}, () => {
        const fresh = s.frost.filter((c) => c.ticks <= 1).length;
        if (fresh > 0 && before === 0) rounds++;
        before = fresh;
        expect(s.frost.every((c) => c.fire === 240 && !c.volcano)).toBe(true);
      });
      expect([d, rounds]).toEqual([d, rulesOf(s).boss.rounds]);
    }
  });

  it('whoever walks straight out 0.2 seconds after a mark is unhurt, in 1000 attacks with one to four players', () => {
    let random = 7;
    const next = () => (random = (random * 48271) % 2147483647) / 2147483647;
    for (const count of [1, 2, 3, 4]) {
      const s = arena('hard', Array.from({ length: count }, (_, i) => [200 + 100 * i, 300] as [number, number]), wall(500, 400, 20, 160), wall(1400, 700, 20, 160));
      const ways = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)] as const);
      for (let n = 0; n < 250; n++) {
        Object.assign(s, { frost: [], shooterShots: [], shooters: [], enemies: [], coming: [] });
        Object.assign(king(s), at(1700, 1150), { hp: king(s).maxHp });
        s.players.forEach((_, i) => put(s, i, at(60 + next() * 1300, 60 + next() * 1000)));
        const inWall = s.players.some((m) => theWorld()!.walls.some((w) => m.x > w.x - 30 && m.x < w.x + w.w + 30 && m.y > w.y - 30 && m.y < w.y + w.h + 30));
        if (inWall) continue;
        soon(s, n % 2 === 0 ? 0 : 2);
        run(s);
        const first = s.frost.map((c) => ({ x: c.x, y: c.y }));
        for (const m of s.players) {
          // Somewhere within 48 ticks of walking (192 units), reached in a straight line, no circle is.
          const fits = ways.some(([x, y]) => [60, 100, 140, 180].some((far) => {
            const q = { x: m.x + x * far, y: m.y + y * far };
            return q.x > at(PLAYER_RADIUS, 0).x && q.x < at(1920 - PLAYER_RADIUS, 0).x && q.y > PLAYER_RADIUS && q.y < 1280 - PLAYER_RADIUS && first.every((c) => distance(c, q) > FROST_RADIUS + 0.5) && !theWorld()!.walls.some((w) => q.x > w.x - 15 && q.x < w.x + w.w + 15 && q.y > w.y - 15 && q.y < w.y + w.h + 15);
          }));
          expect([count, n, fits]).toEqual([count, n, true]);
        }
      }
    }
  }, 30_000);
});

describe('The volcano awakens', () => {
  const things = [ground('lava', 700, 20, 300, 100), appears(ground('lava', 1100, 20, 300, 100), 'boss-half'), appears(enemy('hound', 1500, 1100), 'boss-half')];

  it('at half his health it gets 1.5 times as hot, lava appears and his hounds come; a new fight begins as at first', () => {
    const s = arena('easy', [[300, 640]], ...things);
    Object.assign(king(s), { shotTicks: 1e6 });
    const warmer = () => {
      s.frost = [];
      Object.assign(put(s, 0, at(300, 640)), { heat: 0 });
      run(s, 60);
      return member(s, 0).heat;
    };
    expect(warmer()).toBeCloseTo(2);
    expect(groundAt(s, at(1200, 60))).toBeNull();
    half(s);
    run(s, 2);
    king(s).shotTicks = 1e6;
    expect(warmer()).toBeCloseTo(3);
    expect(groundAt(s, at(1200, 60))).toBe('lava');
    run(s, 60);
    expect(s.shooters.some((e) => e.kind === 'hound')).toBe(true);
    put(s, 0, { x: theWorld()!.start.x, y: theWorld()!.start.y });
    run(s, 3);
    expect([king(s).hp, groundAt(s, at(1200, 60))]).toEqual([25000, null]);
    king(s).shotTicks = 1e6;
    expect(warmer()).toBeCloseTo(2);
  });

  it('then his last charge ends with 12 fireballs', () => {
    for (const weak of [false, true]) {
      const s = arena('medium', [[300, 640]]);
      run(s, 2);
      if (weak) half(s);
      run(s, 2);
      Object.assign(s, { shooters: [], enemies: [], coming: [], frost: [] });
      soon(s, 3);
      const ends: number[] = [];
      let had = 0;
      until(s, () => {
        const n = s.shooterShots.filter((b) => b.fire).length;
        if (n > had) ends.push(n - had);
        had = n;
        return !king(s).attack;
      });
      expect([weak, ends]).toEqual([weak, weak ? [12] : []]);
    }
  });

  it.each([['easy', 0], ['medium', 2], ['hard', 2]] as const)('on %s his burning fissures then raise %i volcanoes for two players', (d, n) => {
    const s = arena(d, [[300, 640], [1500, 200]]);
    run(s, 2);
    half(s);
    run(s, 2);
    soon(s, 1);
    run(s);
    s.frost = [];
    until(s, () => lasersOn(king(s)));
    run(s, 2);
    expect(s.frost.filter((c) => c.volcano && marked(c))).toHaveLength(n);
  });

  it('defeated, his arena is as hot as any other, and the way out is open', () => {
    const s = arena('easy', [[300, 640]], ...things);
    half(s);
    run(s, 2);
    king(s).hp = 1;
    s.bullets = [{ x: king(s).x - 48, y: king(s).y, vx: BULLET_SPEED, vy: 0, damage: 1, owner: 1 }];
    run(s, 2);
    expect(s.bosses).toEqual([]);
    Object.assign(member(s, 0), { ...at(300, 640), heat: 0 });
    run(s, 60);
    expect(member(s, 0).heat).toBeCloseTo(2);
  });
});
