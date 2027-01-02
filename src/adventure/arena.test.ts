import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { BOSS_RADIUS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Member, Progress, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { inventoryLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { arenaBoss, arenaPlaces, atClosedTeleport, updateArenas } from './arena';
import { countOf, extraDamage, isPowerUp, itemOf, type PowerUpKind, powerUpNumber } from './carried';
import { enemiesLeft } from './enemies';
import { itemsOnGround } from './items';
import { appears, clearedDoor, enemy, exit, item, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const ARENA = 0;
const HALL = 1;
/** `arena` (1920 × 1280) with a laser boss at (1200, 640), and `hall` (960 × 640) where the adventure starts. */
function rooms({ hits = 1000, arena = [], hall = [] }: { hits?: number; arena?: TestObject[]; hall?: TestObject[] } = {}): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('laser-boss', 1200, 640, hits), wall(700, 300, 20, 600), ...arena]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1'), ...hall]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterEach(() => useRooms(null));
afterAll(() => useRooms(null));

const at = (x: number, y: number, room = ARENA): Vec => ({ x: theWorld()!.rooms[room]!.x + x, y });
const roomOf = (p: Vec) => theWorld()!.rooms.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w);
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const boss = (s: GameState) => s.bosses[0]!;
/** Nobody can be hurt, so that only what the test does counts. */
const safe = (s: GameState) => s.players.forEach((m) => (m.invulnerableTicks = 1e6));
const inArena = (progress?: Progress, p = at(300, 1000)) => {
  const s = createAdventure(3, progress);
  put(s, 0, p);
  safe(s);
  return s;
};
const group = (...names: string[]): GameState => {
  const s = createAdventure(3, undefined, 'group');
  for (const n of names) addMember(s, n);
  safe(s);
  return s;
};
const hit = (s: GameState, damage = 1) => {
  s.bullets.push({ x: boss(s).x - BOSS_RADIUS - 8, y: boss(s).y, vx: 600, vy: 0, damage, owner: 1 });
  run(s);
};
const powerUps = (s: GameState) => s.dropped.filter((d) => isPowerUp(d.item));
const give = (s: GameState, i: number, ...kinds: PowerUpKind[]) => (member(s, i).items = [...member(s, i).items, ...kinds.map(powerUpNumber)]);

describe('No way out of an arena', () => {
  it('keeps a player in while the boss lives, tells them, and lets them out afterwards', () => {
    rooms();
    const s = createAdventure(1);
    put(s, 0, at(150, 200, HALL));
    run(s, { up: true }, 15);
    expect(roomOf(member(s, 0))).toBe(ARENA);
    expect(atClosedTeleport(s, member(s, 0))).toBe(true);
    safe(s);
    put(s, 0, at(150, 150));
    run(s, { right: true }, 20);
    expect([atClosedTeleport(s, member(s, 0)), member(s, 0).arrivedOn]).toEqual([false, null]);
    run(s, { left: true }, 20);
    expect(distance(member(s, 0), at(150, 150))).toBeLessThan(5);
    expect(roomOf(member(s, 0))).toBe(ARENA);
    run(s, { right: true }, 20);
    boss(s).hp = 1;
    hit(s);
    expect(s.beaten).toEqual([ARENA]);
    run(s, { left: true }, 20);
    expect(roomOf(member(s, 0))).toBe(HALL);
    expect(atClosedTeleport(s, member(s, 0))).toBe(false);
  });

  it('lets a teammate in, who then can\'t leave either', () => {
    rooms();
    const s = group('Ana', 'Ben');
    put(s, 0, at(400, 1000));
    put(s, 1, at(150, 200, HALL));
    const both = (keys: Partial<InputState>, ticks: number) => {
      for (let t = 0; t < ticks; t++) step(s, [input(), input(keys)]);
    };
    both({ up: true }, 15);
    expect(roomOf(member(s, 1))).toBe(ARENA);
    put(s, 1, at(150, 150));
    both({ right: true }, 20);
    both({ left: true }, 20);
    expect(distance(member(s, 1), at(150, 150))).toBeLessThan(5);
    expect(roomOf(member(s, 1))).toBe(ARENA);
  });

  it('leaves a teleport within the arena open', () => {
    rooms({ arena: [teleport('A', 300, 1000, 'arena/B'), teleport('B', 1700, 200)] });
    const s = inArena(undefined, at(300, 1000));
    run(s);
    expect(member(s, 0)).toMatchObject(at(1700, 200));
  });
});

describe('Arena boss', () => {
  it('wakes as soon as someone is there, behind a wall and far away', () => {
    rooms();
    const s = inArena(undefined, at(150, 640));
    run(s);
    expect(boss(s).awake).toBe(true);
    run(s, {}, 118);
    expect(boss(s).attack).toBeFalsy();
    run(s);
    expect(boss(s).attack).toBeTruthy();
  });

  const KINGDOM = ['laser-boss', 'wave-boss', 'charge-boss'] as const;
  /** `a` and `b` with a boss each, and `hall`, where nobody is in a fight. */
  const twoArenas = (first: string, second: string) => {
    useRooms({
      a: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy(first, 1200, 640, 1000), wall(700, 300, 20, 600)]),
      b: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T2'), enemy(second, 1200, 640, 1000), wall(700, 300, 20, 600)]),
      hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'a/T1'), teleport('T2', 450, 150, 'b/T1')]),
    });
    expect(worldMistakes()).toEqual([]);
  };
  /** What the boss regains in 10 seconds in which nothing hits it. */
  const regained = (s: GameState, i: number) => {
    const b = s.bosses.find((x) => x.id === i)!;
    b.hp = b.maxHp - 100;
    run(s, {}, 600);
    return b.hp - (b.maxHp - 100);
  };

  it.each(['medium', 'hard'] as const)('regains 1 health a second on %s as the first one, up to its full health', (difficulty) => {
    for (const kind of KINGDOM) {
      twoArenas(kind, 'laser-boss');
      const s = Object.assign(inArena(), { difficulty });
      run(s);
      expect([boss(s).maxHp, regained(s, 0)]).toEqual([1000, 10]);
      boss(s).hp = 998;
      run(s, {}, 120);
      expect(boss(s).hp).toBe(1000);
      run(s, {}, 120);
      expect(boss(s).hp).toBe(1000);
    }
  });

  it.each(['medium', 'hard'] as const)('regains 5 health a second on %s as a later one', (difficulty) => {
    for (const kind of KINGDOM) {
      twoArenas('laser-boss', kind);
      const s = Object.assign(inArena(undefined, at(200, 500, 2)), { difficulty });
      s.beaten = [0];
      s.bosses = s.bosses.filter((b) => b.id !== 0);
      run(s);
      put(s, 0, at(300, 1000, 1));
      run(s);
      expect([boss(s).maxHp, regained(s, 1)]).toEqual([4000, 50]);
    }
  });

  it.each(['medium', 'hard'] as const)('regains 5 health a second on %s as a great one, whoever is defeated', (difficulty) => {
    for (const kind of ['main-boss', 'frost-king', 'volcano-king']) {
      for (const beaten of [[], [0]]) {
        twoArenas('laser-boss', kind);
        const s = Object.assign(inArena(undefined, at(200, 500, 2)), { difficulty });
        s.beaten = [...beaten];
        run(s);
        put(s, 0, at(300, 1000, 1));
        run(s);
        expect(regained(s, 1)).toBe(50);
      }
    }
  });

  it('keeps its slow healing when a teammate defeats another one, until the fight starts over', () => {
    twoArenas('laser-boss', 'wave-boss');
    const s = Object.assign(group('Ana', 'Ben'), { difficulty: 'medium' as const });
    put(s, 0, at(300, 1000, 0));
    put(s, 1, at(300, 1000, 1));
    run(s);
    boss(s).hp = 1;
    hit(s);
    expect(s.beaten).toEqual([0]);
    expect([boss(s).maxHp, regained(s, 1)]).toEqual([1000, 10]);
    put(s, 1, at(200, 500, 2));
    run(s);
    put(s, 1, at(300, 1000, 1));
    run(s);
    expect([boss(s).maxHp, regained(s, 1)]).toEqual([4000, 50]);
  });

  it('regains none on easy, and has full health again when the fight starts over', () => {
    rooms();
    const s = group('Ana', 'Ben');
    put(s, 0, at(300, 1000));
    put(s, 1, at(200, 500, HALL));
    run(s);
    boss(s).hp = 900;
    run(s, {}, 600);
    expect(boss(s).hp).toBe(900);
    put(s, 0, at(200, 500, HALL));
    run(s);
    expect(boss(s).hp).toBe(1000);
  });

  it('is the only one that heals', () => {
    rooms({ hall: [enemy('boss', 600, 300, 40)] });
    const s = Object.assign(inArena(undefined, at(400, 500, HALL)), { difficulty: 'medium' as const });
    const plain = s.bosses[1]!;
    plain.hp = 20;
    run(s, {}, 300);
    expect(plain.hp).toBe(20);
  });

  it('is what the large health bar shows, only in its arena', () => {
    rooms();
    const s = inArena();
    boss(s).hp = 640;
    expect(arenaBoss(s, member(s, 0))).toEqual({ name: 'Laser boss', hp: 640, maxHp: 1000 });
    expect(arenaBoss(s, at(200, 500, HALL))).toBeNull();
    s.bosses = [];
    expect(arenaBoss(s, member(s, 0))).toBeNull();
  });
});

describe('New enemies in an arena', () => {
  it('10 are marked every 10 seconds and there, awake, a second later', () => {
    rooms();
    const s = inArena();
    run(s, {}, 599);
    expect(s.coming).toEqual([]);
    run(s);
    expect(s.coming.map((c) => c.kind)).toEqual([...Array(8).fill('chaser'), 'shooter', 'shooter']);
    expect(enemiesLeft(s, ARENA)).toBe(11);
    const marks = s.coming.map(({ x, y }) => ({ x, y }));
    run(s, {}, 59);
    expect(s.enemies).toEqual([]);
    run(s);
    expect([s.enemies.length, s.shooters.length, s.coming.length]).toEqual([8, 2, 0]);
    for (const [i, foe] of [...s.enemies, ...s.shooters].entries()) expect(distance(foe, marks[i] as Vec)).toBeLessThan(3);
    expect(s.enemies.every((e) => e.awake && e.tier === 1)).toBe(true);
    expect(s.shooters.every((e) => e.awake && e.hp === 1)).toBe(true);
  });

  it('goes on while they are not shot', () => {
    rooms();
    const s = inArena();
    let came = 0;
    let last = 0;
    for (let t = 0; t < 1860; t++) {
      run(s);
      if (s.coming.length > last) came += s.coming.length - last;
      last = s.coming.length;
      expect(new Set(s.enemies.map((e) => e.id)).size).toBe(s.enemies.length);
    }
    expect(came).toBe(30);
  });

  it('come as many as ever while 180 wait in a room without players', () => {
    rooms({ hall: Array.from({ length: 60 }, (_, i) => enemy('chaser', 420 + (i % 20) * 20, 100 + Math.floor(i / 20) * 20)) });
    const s = inArena();
    run(s, {}, 599);
    s.enemies.push(...[2000, 3000].flatMap((first) => s.enemies.map((e, i) => ({ ...e, id: first + i, room: HALL }))));
    run(s);
    expect(s.coming).toHaveLength(10);
  });

  it('are never more than 150 in the rooms with players', () => {
    rooms();
    const s = inArena();
    run(s, {}, 599);
    s.enemies.push(...Array.from({ length: 145 }, (_, i) => ({ ...at(1000 + (i % 40) * 20, 1100 + Math.floor(i / 40) * 20), id: 2000 + i, room: ARENA, awake: false, tier: 4 as const })));
    run(s);
    expect(s.coming).toHaveLength(4);
    run(s, {}, 1300);
    expect(s.enemies.length + s.shooters.length + s.bosses.length + s.coming.length).toBeLessThanOrEqual(150);
  });

  it('1000 times: every place is free, reachable, spread out and away from the players', () => {
    rooms({ arena: [wall(1500, 0, 20, 400), wall(1500, 380, 420, 20)] });
    const s = group('Ana', 'Ben');
    const places = new Set(arenaPlaces(theWorld()!, ARENA).map((p) => `${p.x},${p.y}`));
    const quarters = new Set<string>();
    for (let k = 0; k < 1000; k++) {
      put(s, 0, at(100 + ((k * 337) % 1300), 60 + ((k * 211) % 1100)));
      put(s, 1, at(100 + ((k * 97) % 1300), 60 + ((k * 571) % 1100)));
      Object.assign(boss(s), { awake: true, awakeTicks: 600 });
      s.coming = [];
      updateArenas(s, []);
      expect(s.coming).toHaveLength(10);
      const marks = s.coming.map((c) => ({ x: c.x!, y: c.y! }));
      for (const [i, p] of marks.entries()) {
        expect(places.has(`${p.x},${p.y}`)).toBe(true);
        // The closed-off corner at the top right can't be reached.
        expect(p.x > at(1500, 0).x && p.y < 400).toBe(false);
        for (const w of s.walls) expect(distanceToRect(p, w)).toBeGreaterThanOrEqual(20);
        for (const m of s.players) expect(distance(p, m)).toBeGreaterThanOrEqual(200);
        for (const q of marks.slice(0, i)) expect(distance(p, q)).toBeGreaterThanOrEqual(60);
        quarters.add(`${p.x > at(960, 0).x} ${p.y > 640}`);
      }
    }
    expect(quarters.size).toBe(4);
  });

  it('take the furthest places when nothing is far enough away', () => {
    useRooms({
      arena: roomFile(960, 640, [teleport('T1', 100, 100, 'hall/T1'), enemy('laser-boss', 600, 400), wall(300, 40, 20, 560), wall(320, 200, 600, 20)]),
      hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1')]),
    });
    expect(worldMistakes()).toEqual([]);
    const s = group('A', 'B', 'C', 'D');
    [[120, 120], [120, 500], [500, 400], [800, 400]].forEach(([x, y], i) => put(s, i, at(x!, y!)));
    Object.assign(boss(s), { awake: true, awakeTicks: 600 });
    updateArenas(s, []);
    expect(s.coming).toHaveLength(10);
    for (const c of s.coming) expect(Math.min(...s.players.map((m) => distance(m, c as Vec)))).toBeGreaterThan(100);
  });
});

describe('Power-ups for damage', () => {
  it('one appears for each 100 damage dealt, whatever has healed since', () => {
    rooms();
    const s = inArena();
    hit(s, 99);
    run(s, {}, 60);
    expect(powerUps(s)).toEqual([]);
    hit(s);
    expect(powerUps(s)).toHaveLength(1);
    boss(s).dealt = 160;
    boss(s).hp = 990;
    hit(s, 40);
    expect(powerUps(s)).toHaveLength(2);
  });

  it('two appear when one hit passes two hundreds', () => {
    rooms();
    const s = inArena();
    Object.assign(boss(s), { dealt: 195, given: 1 });
    hit(s, 106);
    expect(boss(s).dealt).toBe(301);
    expect(powerUps(s)).toHaveLength(2);
  });

  it('half are damage and the others equal, at places players can get to', () => {
    rooms();
    const s = inArena();
    const count = new Map<string, number>();
    const places = new Set(arenaPlaces(theWorld()!, ARENA).map((p) => `${p.x},${p.y}`));
    for (let k = 0; k < 2000; k++) {
      s.dropped = [];
      Object.assign(boss(s), { awake: true, awakeTicks: 1, dealt: 100, given: 0 });
      put(s, 0, at(100 + ((k * 337) % 1700), 1000));
      updateArenas(s, []);
      const [p] = powerUps(s);
      count.set(itemOf(p!.item)!.kind, (count.get(itemOf(p!.item)!.kind) ?? 0) + 1);
      expect(places.has(`${p!.x},${p!.y}`)).toBe(true);
      expect(distance(p!, member(s, 0))).toBeGreaterThanOrEqual(60);
      expect(distance(p!, boss(s))).toBeGreaterThanOrEqual(120);
    }
    expect(count.get('damage')! / 2000).toBeGreaterThan(0.45);
    expect(count.get('damage')! / 2000).toBeLessThan(0.55);
    for (const kind of ['attack-speed', 'speed', 'shield', 'life']) {
      expect(count.get(kind)! / 2000).toBeGreaterThan(0.09);
      expect(count.get(kind)! / 2000).toBeLessThan(0.16);
    }
  });

  it('none is of a kind that nobody there could use', () => {
    rooms();
    const s = group('Ana', 'Ben');
    put(s, 0, at(300, 1000));
    give(s, 0, 'shield', ...Array<PowerUpKind>(5).fill('speed'), ...Array<PowerUpKind>(5).fill('attack-speed'));
    const kinds = () => {
      const seen = new Set<string>();
      for (let k = 0; k < 300; k++) {
        s.dropped = [];
        Object.assign(boss(s), { awake: true, awakeTicks: 1, dealt: 100, given: 0 });
        updateArenas(s, []);
        seen.add(itemOf(s.dropped[0]!.item)!.kind);
      }
      return [...seen].sort();
    };
    // Ben is in the hall: only Ana counts.
    expect(kinds()).toEqual(['damage', 'life']);
    put(s, 1, at(400, 1000));
    expect(kinds()).toEqual(['attack-speed', 'damage', 'life', 'shield', 'speed']);
  });
});

describe('The fight starts over', () => {
  it('when the last one alive in the arena dies and a teammate comes later', () => {
    rooms({ arena: [enemy('chaser', 1700, 1100), enemy('chaser', 1700, 200)] });
    const s = group('Ana', 'Ben');
    put(s, 0, at(300, 1000));
    run(s, {}, 700);
    s.enemies = s.enemies.filter((e) => e.id !== 2);
    expect(enemiesLeft(s, ARENA)).toBe(12);
    hit(s, 150);
    boss(s).hp = 300;
    const [left] = powerUps(s);
    Object.assign(member(s, 0), { invulnerableTicks: 0, lives: 1 });
    s.shooterShots.push({ x: member(s, 0).x, y: member(s, 0).y, vx: 0.01, vy: 0 });
    run(s);
    expect(member(s, 0).out).toBe(true);
    run(s, {}, 300);
    expect(s.phase).toBe('playing');
    expect(boss(s)).toMatchObject({ ...at(1200, 640), hp: 1000, awake: false, attack: null, dealt: 0, given: 0 });
    expect(s.enemies).toMatchObject([{ ...at(1700, 1100), id: 1, awake: false }]);
    expect([s.shooters, s.coming]).toEqual([[], []]);
    expect(powerUps(s)).toEqual([left]);
    put(s, 1, at(300, 1000));
    run(s, {}, 599);
    expect(s.coming).toEqual([]);
    run(s);
    expect(s.coming).toHaveLength(10);
  });

  it('but a solo player has lost', () => {
    rooms();
    const s = inArena();
    Object.assign(member(s, 0), { invulnerableTicks: 0, lives: 1 });
    s.shooterShots.push({ x: member(s, 0).x, y: member(s, 0).y, vx: 0.01, vy: 0 });
    run(s);
    expect(s.phase).toBe('lost');
    run(s, {}, 40);
    run(s, { action: true });
    expect([s.beaten, s.bosses.length, boss(s).hp, s.dropped]).toEqual([[], 1, 1000, []]);
  });
});

describe('The arena after the fight', () => {
  it('has no enemies, marks or shots any more, opens its cleared door, and leaves other rooms alone', () => {
    rooms({
      arena: [clearedDoor(1800, 0, 20, 1280), enemy('chaser', 1700, 1100, 3), appears(enemy('chaser', 1700, 200), 'boss-half'), appears(item('key', 1200, 800, 'K'), 'boss-defeated')],
      hall: [enemy('chaser', 600, 300)],
    });
    const s = inArena();
    run(s, {}, 1800);
    expect(s.coming).toHaveLength(10);
    expect(enemiesLeft(s, ARENA)).toBeGreaterThan(20);
    s.shooterShots.push({ ...at(500, 1100), vx: 1, vy: 0 });
    boss(s).hp = 1;
    hit(s);
    expect(enemiesLeft(s, ARENA)).toBe(0);
    expect([s.coming, s.shooterShots, s.opened]).toEqual([[], [], [0]]);
    expect(enemiesLeft(s, HALL)).toBe(1);
    expect(member(s, 0).lives).toBe(3);
    expect(itemsOnGround(s).some((g) => itemOf(g.item)!.kind === 'key')).toBe(true);
    const lying = powerUps(s).length;
    run(s, {}, 1300);
    expect([enemiesLeft(s, ARENA), powerUps(s).length]).toEqual([0, lying]);
  });
});

describe('Arena power-ups', () => {
  const lay = (s: GameState, kind: PowerUpKind, p: Vec) => (s.dropped = [...s.dropped, { item: powerUpNumber(kind), x: p.x, y: p.y }]);

  it('damage adds up, also with the powers from the ground and from Survival, only for its owner', () => {
    rooms({ hall: [item('piercing', 500, 300)] });
    const s = group('Ana', 'Ben');
    give(s, 0, 'damage', 'damage', 'damage');
    member(s, 0).items = [...member(s, 0).items, 0];
    useGear(member(s, 0), ['fit']);
    put(s, 0, at(900, 640));
    put(s, 1, at(900, 1000));
    step(s, [input({ fire: true, aimDir: { x: 1, y: 0 } }), input({ fire: true, aimDir: { x: 1, y: 0 } })]);
    expect(s.bullets.map((b) => b.damage)).toEqual([5, 1]);
    step(s, [input(), input()]);
    s.bullets = s.bullets.slice(0, 1);
    for (let t = 0; t < 60; t++) step(s, [input(), input()]);
    expect(boss(s).dealt).toBe(5);
    const solo = inArena(progressOf({ pierceLevel: 3 }), at(900, 1000));
    give(solo, 0, 'damage');
    useGear(member(solo, 0), ['fit']);
    run(solo, { fire: true, aimDir: { x: 1, y: 0 } });
    expect(solo.bullets.map((b) => b.damage)).toEqual([3]);
  });

  it('are taken one at a time, though they have the same number', () => {
    rooms();
    const s = inArena();
    lay(s, 'damage', at(300, 1000));
    lay(s, 'damage', at(500, 1000));
    run(s);
    expect(countOf(member(s, 0), 'damage')).toBe(1);
    expect(powerUps(s)).toMatchObject([at(500, 1000)]);
    put(s, 0, at(500, 1000));
    run(s);
    expect(countOf(member(s, 0), 'damage')).toBe(2);
    expect(powerUps(s)).toEqual([]);
    give(s, 0, 'damage');
    const [line] = inventoryLines(s, member(s, 0));
    expect(line).toMatchObject({ name: 'Damage', count: 3, use: { label: 'Put into your Pistol' } });
    expect(line!.description).toContain('by 1');
  });

  it('a life is used at once, and the others are the buffs and the shield there already are', () => {
    rooms();
    const s = inArena();
    member(s, 0).lives = 1;
    lay(s, 'life', at(300, 1000));
    run(s);
    expect(member(s, 0)).toMatchObject({ lives: 2, fullLives: 3, items: [] });
    for (const kind of ['speed', 'attack-speed', 'shield'] as const) lay(s, kind, at(300, 1000));
    run(s, {}, 2);
    expect((['speed', 'attack-speed', 'shield'] as const).map((k) => countOf(member(s, 0), k))).toEqual([1, 1, 1]);
    expect(member(s, 0).shielded).toBe(true);
    const from = member(s, 0).x;
    run(s, { right: true }, 60);
    expect(member(s, 0).x - from).toBeCloseTo(264, 0);
  });

  it('stay with the dead, and are gone with who leaves', () => {
    rooms();
    const s = group('Ana', 'Ben');
    give(s, 1, 'damage', 'damage');
    useGear(member(s, 1), ['fit']);
    put(s, 1, at(300, 1000));
    Object.assign(member(s, 1), { invulnerableTicks: 0, lives: 1 });
    s.shooterShots.push({ x: member(s, 1).x, y: member(s, 1).y, vx: 0.01, vy: 0 });
    run(s);
    expect(member(s, 1).out).toBe(true);
    expect([extraDamage(member(s, 1)), s.dropped]).toEqual([2, []]);
    removeMember(s, 2);
    expect(s.dropped).toEqual([]);
    expect(addMember(s, 'Ben')).toMatchObject({ items: [] });
  });
});
