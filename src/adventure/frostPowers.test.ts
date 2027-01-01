import { afterAll, describe, expect, it } from 'vitest';
import { BULLET_RADIUS, BULLET_SPEED, PLAYER_RADIUS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { noise } from '../game/recordedRun';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { countOf, itemOf, powerUpNumber, type NumberedKind } from './carried';
import { findGift, give as giveGift } from './gifts';
import { isHole } from './ground';
import { itemsOnGround } from './items';
import { enemy, exit, ground, item, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const POWERS = ['dash', 'ricochet', 'frost-rounds'] as const;
/** `den` (1920 × 1280) with these things, and `hall` where the adventure starts, with the three power-ups at x 400, 500 and 600. */
function rooms(...den: TestObject[]): void {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...den]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1'), ...POWERS.map((kind, i) => item(kind, 400 + i * 100, 200))]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, glide: null, invulnerableTicks: 0 });
const give = (s: GameState, i: number, ...kinds: NumberedKind[]) => (member(s, i).items = [...member(s, i).items, ...kinds.map(powerUpNumber)]);
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1, each?: () => void) => {
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
    each?.();
  }
};
/** A solo player at p of a den with these things, with these powers and 10 lives. */
const inDen = (p: [number, number], kinds: NumberedKind[], ...things: TestObject[]): GameState => {
  rooms(...things);
  const s = createAdventure(1);
  Object.assign(put(s, 0, at(...p)), { lives: 10, fullLives: 10 });
  give(s, 0, ...kinds);
  return s;
};
const group = (...names: string[]): GameState => {
  rooms();
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const lying = (s: GameState) => itemsOnGround(s).map((g) => itemOf(g.item)!.kind);
const den = () => theWorld()!.rooms.find((r) => r.id === 'den')!;

describe('Dash', () => {
  it('goes 200 units in 0.2 seconds, where the player steers or aims, and then they walk on', () => {
    for (const [keys, x, y] of [[{ right: true }, 200, 0], [{ up: true, left: true }, -141.42, -141.42], [{ move: { x: 0, y: 0.3 } }, 0, 200], [{ aimDir: { x: -1, y: 0 } }, -200, 0]] as const) {
      const s = inDen([900, 600], ['dash']);
      const m = member(s, 0);
      if ('aimDir' in keys) run(s, keys);
      run(s, { ...keys, dash: true });
      run(s, keys, 11);
      expect(m.x - at(900, 0).x).toBeCloseTo(x, 1);
      expect(m.y - 600).toBeCloseTo(y, 1);
      expect(m.dash).toBeNull();
    }
    const s = inDen([900, 600], ['dash']);
    run(s, { right: true, dash: true });
    run(s, { right: true }, 26);
    expect(member(s, 0).x).toBeCloseTo(at(1100 + 15 * 4, 0).x);
  });

  it('gets through three chasers and a shot without losing a life, and they are still there', () => {
    const s = inDen([600, 600], ['dash'], enemy('chaser', 660, 600), enemy('chaser', 690, 590), enemy('chaser', 690, 612));
    s.shooterShots = [{ ...at(740, 600), vx: -100, vy: 0 }];
    run(s, { right: true, dash: true });
    run(s, {}, 11);
    expect(member(s, 0).x).toBeCloseTo(at(800, 0).x);
    expect([member(s, 0).lives, s.enemies.length]).toEqual([10, 3]);
    // Right after it they can be hurt as always.
    put(s, 0, s.enemies[0]!);
    run(s);
    expect(member(s, 0).lives).toBe(9);
  });

  it('stops at a wall, a closed edge and a hole', () => {
    const walled = inDen([600, 600], ['dash'], wall(680 + PLAYER_RADIUS, 400, 20, 400));
    run(walled, { right: true, dash: true });
    run(walled, {}, 20);
    expect(member(walled, 0).x).toBeCloseTo(at(680, 0).x);
    const edge = inDen([60, 600], ['dash']);
    run(edge, { left: true, dash: true });
    run(edge, {}, 20);
    expect(member(edge, 0).x).toBe(at(PLAYER_RADIUS, 0).x);
    const hole = inDen([600, 640], ['dash'], ground('thin-ice', 700, 600, 80, 80));
    hole.cracks = [{ plate: 0, ticks: 100 }];
    run(hole, { right: true, dash: true });
    run(hole, {}, 20);
    expect(member(hole, 0).x).toBeCloseTo(at(700 - PLAYER_RADIUS, 0).x);
  });

  it('works every 4 seconds', () => {
    const s = inDen([300, 600], ['dash']);
    run(s, { dash: true });
    run(s, {}, 119);
    const { x } = member(s, 0);
    run(s, { dash: true });
    run(s, {}, 119);
    expect([member(s, 0).x, member(s, 0).dashWait]).toEqual([x, 1]);
    run(s, { dash: true });
    expect(member(s, 0).dash).not.toBeNull();
  });

  it('snow does not slow it, and on ice they stand still after it', () => {
    for (const kind of ['snow', 'ice']) {
      const s = inDen([600, 600], ['dash'], ground(kind, 0, 0, 1920, 1280));
      run(s, { right: true, dash: true });
      run(s, {}, 30);
      expect([Math.round(member(s, 0).x - at(0, 0).x), member(s, 0).glide]).toEqual([800, null]);
    }
  });

  it('nothing happens without it', () => {
    const s = inDen([600, 600], []);
    run(s, { dash: true }, 5);
    expect([member(s, 0).x, member(s, 0).dash, member(s, 0).dashWait]).toEqual([at(600, 0).x, null, 0]);
  });

  it('nobody is ever in a wall, a hole or outside in 1000 dashes', () => {
    const s = inDen([600, 600], ['dash'], ground('thin-ice', 200, 200, 640, 800), wall(900, 200, 20, 600), wall(1000, 300, 400, 20), wall(1420, 300, 20, 300), wall(1000, 900, 20, 20));
    const r = den();
    const m = member(s, 0);
    let dashes = 0;
    for (let i = 0; i < 4000 && dashes < 1000; i++) {
      const p = { x: r.x + PLAYER_RADIUS + noise(i * 3) * (1920 - 2 * PLAYER_RADIUS), y: PLAYER_RADIUS + noise(i * 3 + 1) * (1280 - 2 * PLAYER_RADIUS) };
      s.cracks = theWorld()!.plates.flatMap((plate, n) => (distanceToRect(p, plate) < PLAYER_RADIUS || noise(i * 500 + n) < 0.5 ? [] : [{ plate: n, ticks: 100 }]));
      if (s.walls.some((w) => distanceToRect(p, w) < PLAYER_RADIUS) || Math.hypot(p.x - r.x - 150, p.y - 150) < 300) continue;
      put(s, 0, p);
      Object.assign(m, { dash: null, dashWait: 0 });
      dashes++;
      const a = noise(i * 3 + 2) * 2 * Math.PI;
      for (let t = 0; t < 13; t++) {
        run(s, { dash: t === 0, move: { x: Math.cos(a), y: Math.sin(a) } });
        const holes = s.cracks.filter(isHole).map((c) => theWorld()!.plates[c.plate]!);
        if ([...s.walls, ...holes].some((w) => distanceToRect(m, w) < PLAYER_RADIUS - 1e-6) || m.x < r.x + PLAYER_RADIUS || m.x > r.x + 1920 - PLAYER_RADIUS || m.y < PLAYER_RADIUS || m.y > 1280 - PLAYER_RADIUS) expect({ i, t, x: m.x, y: m.y }).toBeNull();
      }
    }
    expect(dashes).toBe(1000);
  }, 20_000);
});

describe('Dash for everyone', () => {
  it('each can take it once, also someone who joins late, and it stays there', () => {
    const s = group('Ana', 'Ben');
    for (const i of [0, 1, 0]) {
      put(s, i, at(400, 200, 'hall'));
      run(s, {}, 3);
      put(s, i, at(300, 400, 'hall'));
      run(s);
    }
    addMember(s, 'Cleo');
    put(s, 2, at(400, 200, 'hall'));
    run(s);
    expect(s.players.map((m) => countOf(m, 'dash'))).toEqual([1, 1, 1]);
    expect(lying(s)).toContain('dash');
  });

  it('stays with the dead, and is gone with one who leaves', () => {
    const s = group('Ana', 'Ben');
    give(s, 0, 'dash', 'ricochet', 'frost-rounds', 'heart');
    const ana = put(s, 0, at(700, 500, 'hall'));
    Object.assign(ana, { lives: 1 });
    s.shooterShots = [{ x: ana.x, y: ana.y, vx: 0.01, vy: 0 }];
    run(s);
    expect([ana.out, POWERS.map((k) => countOf(ana, k)), s.dropped.length]).toEqual([true, [1, 1, 1], 1]);
    removeMember(s, ana.slot);
    expect(s.dropped.map((d) => itemOf(d.item)!.kind)).toEqual(['heart']);
  });
});

describe('Ricochet', () => {
  /** One shot from p along (x, y), followed until it is gone: where it was. */
  const shot = (s: GameState, x: number, y: number): Vec[] => {
    const length = Math.hypot(x, y);
    run(s, { fire: true, aimDir: { x: x / length, y: y / length } });
    s.bullets = s.bullets.slice(0, 1);
    const path: Vec[] = [];
    for (let t = 0; t < 600 && s.bullets.length > 0; t++) {
      path.push({ x: s.bullets[0]!.x, y: s.bullets[0]!.y });
      run(s);
    }
    return path;
  };

  it('bounces off the first wall at the angle it came, and is gone at the second', () => {
    const s = inDen([600, 600], ['ricochet'], wall(800, 300, 20, 600));
    const path = shot(s, 2, 1);
    const turn = path.findIndex((p, i) => i > 0 && p.x < path[i - 1]!.x);
    expect(path[turn - 1]!.x).toBeLessThan(at(800, 0).x);
    const [a, b] = [path[turn + 1]!, path[turn + 2]!];
    expect([(b.x - a.x) / (b.y - a.y), path.at(-1)!.x < at(20, 0).x]).toEqual([expect.closeTo(-2), true]);
    // Without it: gone at the wall.
    const plain = inDen([600, 600], [], wall(800, 300, 20, 600));
    expect(shot(plain, 2, 1).every((p) => p.x < at(800, 0).x)).toBe(true);
    expect(shot(plain, 2, 1).length).toBeLessThan(40);
  });

  it('bounces off the edge of the room too, and back out of a corner', () => {
    const s = inDen([300, 1000], ['ricochet']);
    const up = shot(s, 0, 1);
    expect(up.at(-1)!.y).toBeLessThan(20);
    put(s, 0, at(400, 900));
    const corner = shot(s, -400, 380);
    const end = corner.at(-1)!;
    expect(end.x > at(500, 0).x && end.y < 900).toBe(true);
    expect(corner.every((p) => p.x >= at(BULLET_RADIUS, 0).x - 0.01 && p.y <= 1280 - BULLET_RADIUS + 0.01)).toBe(true);
  });

  it('hits a guard from behind after passing it, keeps its damage, and its shield stops it', () => {
    const s = inDen([500, 600], ['ricochet', 'damage'], wall(900, 300, 20, 600), enemy('guard', 800, 600, 4));
    const guard = s.shooters[0]!;
    const hold = () => Object.assign(guard, { ...at(800, 600), facing: Math.PI, awake: true });
    hold();
    for (let t = 0; t < 30; t++) {
      hold();
      run(s, { fire: t === 0, aimDir: { x: 1, y: 0 } });
    }
    expect([guard.hp, s.bullets]).toEqual([4, []]);
    // Past it above, off the wall, and into its back.
    s.bullets = [{ ...at(856, 464), vx: BULLET_SPEED * Math.SQRT1_2, vy: BULLET_SPEED * Math.SQRT1_2, damage: 2, owner: 1, bounces: 1 }];
    for (let t = 0; t < 30 && guard.hp === 4; t++) {
      hold();
      run(s);
    }
    expect(guard.hp).toBe(2);
  });

  it('cannons and the ring cannon bounce too, and only for the one who has it', () => {
    const s = group('Ana', 'Ben');
    s.progress.cannons = [90];
    s.progress.cannonSpeedLevel = 4;
    for (const i of [0, 1]) give(s, i, 'ring-cannon');
    put(s, 0, at(500, 200, 'hall'));
    run(s);
    expect(countOf(member(s, 0), 'ricochet')).toBe(1);
    put(s, 0, at(300, 400, 'hall'));
    put(s, 1, at(600, 400, 'hall'));
    step(s, [input({ fire: true }), input({ fire: true })]);
    expect(s.bullets.filter((b) => b.owner === 1).map((b) => b.bounces)).toEqual(Array.from({ length: 14 }, () => 1));
    expect(s.bullets.filter((b) => b.owner === 2).every((b) => b.bounces === undefined)).toBe(true);
  });

  it('no bullet of 1000 random ones is ever in a wall, and all end', () => {
    const s = inDen([150, 1100], [], wall(300, 300, 20, 500), wall(300, 300, 600, 20), wall(880, 320, 20, 20), wall(1100, 500, 20, 20), wall(1200, 500, 20, 20), wall(1400, 200, 300, 300));
    const r = den();
    const free = (p: Vec) => s.walls.every((w) => distanceToRect(p, w) >= BULLET_RADIUS - 1e-3) && p.x >= r.x + BULLET_RADIUS - 1e-3 && p.x <= r.x + 1920 - BULLET_RADIUS + 1e-3 && p.y >= BULLET_RADIUS - 1e-3 && p.y <= 1280 - BULLET_RADIUS + 1e-3;
    for (let i = 0; s.bullets.length < 1000; i++) {
      const p = { x: r.x + noise(i * 3) * 1920, y: noise(i * 3 + 1) * 1280 };
      const a = noise(i * 3 + 2) * 2 * Math.PI;
      if (s.walls.every((w) => distanceToRect(p, w) >= PLAYER_RADIUS) && free(p)) s.bullets.push({ ...p, vx: Math.cos(a) * BULLET_SPEED, vy: Math.sin(a) * BULLET_SPEED, damage: 1, owner: 1, bounces: 1 });
    }
    for (let t = 0; t < 600 && s.bullets.length > 0; t++) {
      run(s);
      expect(s.bullets.filter((b) => !free(b))).toEqual([]);
    }
    expect(s.bullets).toEqual([]);
  });
});

describe('Frost rounds', () => {
  const hit = (s: GameState, p: Vec, damage = 1) => s.bullets.push({ x: p.x - 20, y: p.y, vx: BULLET_SPEED, vy: 0, damage, owner: 1, frost: true });

  it('a runner that survives runs at 126 units per second for 2 seconds, and more hits do not add up', () => {
    const s = inDen([300, 600], ['frost-rounds'], enemy('runner', 690, 600, 3));
    const wolf = s.enemies[0]!;
    run(s);
    hit(s, wolf);
    run(s);
    const way = (ticks: number) => {
      const { x } = wolf;
      run(s, {}, ticks);
      return x - wolf.x;
    };
    expect([wolf.tier, wolf.slow]).toEqual([2, 120]);
    expect(way(30)).toBeCloseTo(63);
    hit(s, wolf);
    run(s);
    expect(wolf.slow).toBe(120);
    expect(way(20)).toBeCloseTo(42);
    wolf.x = at(690, 0).x;
    run(s, {}, 100);
    expect([wolf.slow, way(20)]).toEqual([undefined, expect.closeTo(70, 0)]);
  });

  it("come from the gun of whoever has them, and a guard's shield keeps them off", () => {
    const s = inDen([300, 600], ['frost-rounds'], enemy('guard', 500, 600, 2));
    run(s, { fire: true, aimDir: { x: 1, y: 0 } });
    expect(s.bullets[0]!.frost).toBe(true);
    Object.assign(s.shooters[0]!, { facing: Math.PI, awake: true });
    run(s, {}, 40);
    expect(s.shooters[0]!.slow).toBeUndefined();
  });

  it("an arena's boss walks at 80%, and charges as fast as before", () => {
    const pace = (slowed: boolean) => {
      const s = inDen([300, 600], [], enemy('charge-boss', 1500, 600));
      const boss = s.bosses[0]!;
      const ways: number[] = [];
      run(s, {}, 21);
      for (let t = 0; t < 200 && ways.length < 3; t++) {
        if (slowed) {
          s.bullets = [];
          hit(s, { x: boss.x - 30, y: boss.y });
        }
        const { x } = boss;
        const stage = boss.attack?.stage;
        run(s);
        if (t === 5) ways.push(x - boss.x);
        if (stage === 'running' && ways.length === 1) ways.push(x - boss.x);
        if (ways.length === 2) break;
      }
      return ways;
    };
    const [usual, slow] = [pace(false), pace(true)];
    expect(slow[0]! / usual[0]!).toBeCloseTo(0.8);
    expect(slow[1]).toBeCloseTo(usual[1]!);
  });
});

it('the host can give each of them, and a second one does nothing', () => {
  const s = group('Ben');
  for (const kind of POWERS) {
    expect(giveGift(s, member(s, 0), findGift(kind)!, 'Ben')).toMatch(/^Ben now has /);
    expect(countOf(member(s, 0), kind)).toBe(1);
    expect(giveGift(s, member(s, 0), findGift(kind)!, 'Ben')).toMatch(/already has/);
  }
  run(s, { fire: true });
  expect(s.bullets[0]).toMatchObject({ bounces: 1, frost: true });
  // A second one stays on the ground.
  put(s, 0, at(500, 200, 'hall'));
  run(s);
  expect(lying(s)).toEqual([...POWERS]);
});
