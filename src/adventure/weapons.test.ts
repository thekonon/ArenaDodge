import { afterAll, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { SHOOTER_RADIUS, TURRET_HP } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { addMember, removeMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Enemy, GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure, startAdventure } from './adventure';
import { countOf, itemOf, powerUpNumber, type NumberedKind } from './carried';
import { itemsOnGround } from './items';
import { door, enemy, exit, item, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { itemDescription } from './itemText';
import { botAt, movePushed, PLAYER_WAVE_REACH } from './weapons';
import { roomWallsWith } from './world';

const WEAPONS = ['laser-bot', 'blast-wave', 'ring-cannon'] as const;
/** `den` (1920 × 1280) with these things, and `hall` (960 × 640) where the adventure starts, with the three weapons. */
function rooms(...den: TestObject[]): void {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...den]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1'), ...WEAPONS.map((kind, i) => item(kind, 400 + i * 100, 200))]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null });
const give = (s: GameState, i: number, ...kinds: NumberedKind[]) => {
  member(s, i).items = [...member(s, i).items, ...kinds.map(powerUpNumber)];
  useGear(member(s, i), ['fit']);
};
/** Nobody is hurt, so that only the weapons matter. */
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1, each?: () => void) => {
  for (let t = 0; t < ticks; t++) {
    for (const m of s.players) m.invulnerableTicks = 100;
    step(s, input(keys));
    each?.();
  }
};
/** A solo player at (600, 600) of a den with these things, carrying these weapons. */
const inDen = (kinds: NumberedKind[], ...things: TestObject[]): GameState => {
  rooms(...things);
  const s = createAdventure(1);
  put(s, 0, at(600, 600));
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
/** Frozen: it stays where it is, whatever it notices. */
const still = (s: GameState) => {
  const places = [...s.enemies, ...s.shooters, ...s.bosses].map((e) => [e, e.x, e.y] as const);
  return () => places.forEach(([e, x, y]) => Object.assign(e, { x, y }));
};

describe('Weapons that exist once', () => {
  it('the first one there has it, and nobody else; a player can have all three', () => {
    const s = group('Ana', 'Ben');
    put(s, 0, at(400, 200, 'hall'));
    run(s);
    put(s, 0, at(200, 500, 'hall'));
    put(s, 1, at(400, 200, 'hall'));
    run(s);
    expect([countOf(member(s, 0), 'laser-bot'), countOf(member(s, 1), 'laser-bot')]).toEqual([1, 0]);
    for (const x of [500, 600]) {
      put(s, 0, at(x, 200, 'hall'));
      run(s);
    }
    expect(WEAPONS.map((k) => countOf(member(s, 0), k))).toEqual([1, 1, 1]);
    expect(lying(s)).toEqual([]);
  });

  it('lies where its owner died, for a teammate, stays with one who leaves, and all are back when it starts again', () => {
    const s = group('Ana', 'Ben');
    const ana = put(s, 0, at(500, 200, 'hall'));
    run(s);
    put(s, 0, at(700, 500, 'hall'));
    Object.assign(ana, { lives: 1, invulnerableTicks: 0 });
    s.shooterShots = [{ x: ana.x, y: ana.y, vx: 0.01, vy: 0 }];
    step(s, input());
    expect([ana.out, countOf(ana, 'blast-wave')]).toEqual([true, 0]);
    put(s, 1, at(700, 500, 'hall'));
    give(s, 1, 'heart');
    run(s, {}, 3);
    expect([ana.out, countOf(ana, 'blast-wave'), countOf(member(s, 1), 'blast-wave')]).toEqual([false, 0, 1]);
    removeMember(s, member(s, 1).slot);
    expect(lying(s).sort()).toEqual(WEAPONS.filter((k) => k !== 'blast-wave').sort());
    expect(countOf(s.away[0]!.member, 'blast-wave')).toBe(1);
    run(s);
    startAdventure(s);
    expect([lying(s), member(s, 0).items]).toEqual([[...WEAPONS], []]);
  });

  it('a second one of a kind stays on the ground', () => {
    const s = group('Ana');
    for (const kind of WEAPONS) give(s, 0, kind);
    for (const x of [400, 500, 600]) {
      put(s, 0, at(x, 200, 'hall'));
      run(s);
    }
    expect(lying(s)).toEqual([...WEAPONS]);
  });

  it('the numbers of all other items are as they were', () => {
    const kinds = ['damage', 'attack-speed', 'speed', 'shield', 'life', 'heart', 'piercing', 'heavy-rounds', 'dynamite', 'turret', ...WEAPONS] as const;
    expect(kinds.map(powerUpNumber)).toEqual(kinds.map((_, i) => 1000 + i));
  });
});

describe('Laser bot', () => {
  it.each([['easy', 60, [9, 10]], ['medium', 180, [3, 4]], ['hard', 180, [3, 4]]] as const)('on %s fires every %i ticks for 5 damage at a boss in reach', (difficulty, every, shots) => {
    const s = inDen(['laser-bot'], enemy('boss', 800, 600, 500));
    s.difficulty = difficulty;
    const keep = still(s);
    const at: number[] = [];
    let hp = 500;
    run(s, {}, 540, () => {
      keep();
      if (s.bosses[0]!.hp === hp) return;
      expect(hp - s.bosses[0]!.hp).toBe(5);
      hp = s.bosses[0]!.hp;
      at.push(s.runTicks);
    });
    expect(shots).toContain(at.length);
    expect(at.slice(1).map((t, i) => t - at[i]!)).toEqual(Array(at.length - 1).fill(every));
  });

  it('has both times in its description', () => {
    expect(itemDescription(itemOf(powerUpNumber('laser-bot'))!)).toContain('Every 3 seconds, or every second on Easy, it shoots');
  });

  it('adds the extra damage of its owner', () => {
    const s = inDen(['laser-bot', 'piercing', 'damage', 'damage'], enemy('boss', 800, 600, 500));
    run(s);
    expect(s.bosses[0]!.hp).toBe(492);
  });

  it('hits the nearest one only, and wakes one that sleeps', () => {
    const s = inDen(['laser-bot'], enemy('chaser', 750, 600, 4), enemy('shooter', 600, 900, 2), enemy('chaser', 600, 1100));
    run(s);
    expect(s.enemies.map((e) => e.y)).toEqual([1100]);
    expect(s.shooters[0]!.hp).toBe(2);
    expect(s.botShots).toHaveLength(1);
    run(s, {}, 20);
    expect(s.botShots).toEqual([]);
    // Coins as for a bullet.
    expect(s.coins.map((c) => c.value)).toEqual([20]);
  });

  it('waits while a wall is in between or nobody is near, and then fires at once', () => {
    const s = inDen(['laser-bot'], wall(700, 500, 20, 200), enemy('chaser', 800, 600, 4));
    const keep = still(s);
    run(s, {}, 200, keep);
    expect([s.enemies.length, member(s, 0).botTicks]).toEqual([1, 0]);
    put(s, 0, at(800, 400));
    run(s);
    expect(s.enemies).toEqual([]);
    const far = inDen(['laser-bot'], enemy('chaser', 1010, 600));
    run(far, {}, 60);
    expect(far.enemies).toHaveLength(1);
  });

  it('two owners in one room each have their own, and it flies with its owner into another room', () => {
    rooms(enemy('boss', 800, 600, 500));
    const s = createAdventure(1, undefined, 'group');
    for (const n of ['Ana', 'Ben']) addMember(s, n);
    for (const i of [0, 1]) {
      put(s, i, at(600, 500 + i * 200));
      give(s, i, 'laser-bot');
    }
    run(s);
    expect(s.bosses[0]!.hp).toBe(490);
    const ana = put(s, 0, at(150, 150));
    run(s);
    expect(distance(ana, at(150, 150, 'hall'))).toBeLessThan(1);
    expect(distance(botAt(ana, s.runTicks), ana)).toBeCloseTo(40);
  });
});

describe('Blast wave', () => {
  const blast = (s: GameState) => run(s, { laser: true });

  it('defeats ten red chasers around the player within half a second', () => {
    const s = inDen(['blast-wave'], ...Array.from({ length: 10 }, (_, i) => enemy('chaser', Math.round(600 + 180 * Math.cos(i * 0.628)), Math.round(600 + 180 * Math.sin(i * 0.628)))));
    blast(s);
    run(s, {}, 30);
    expect(s.enemies).toEqual([]);
    expect(s.coins).toHaveLength(10);
  });

  it('takes exactly 1 from each, whatever bonuses the player has, and 1 from a boss', () => {
    const s = inDen(['blast-wave', 'heavy-rounds', 'damage', 'piercing'], enemy('chaser', 700, 600, 3), enemy('shooter', 600, 700, 4), enemy('boss', 450, 600, 500));
    blast(s);
    run(s, {}, 40);
    expect([s.enemies[0]!.tier, s.shooters[0]!.hp, s.bosses[0]!.hp]).toEqual([2, 3, 499]);
  });

  it('reaches nobody 400 units away, nor behind a wall or a closed door', () => {
    const s = inDen(['blast-wave'], enemy('chaser', 1000, 600), enemy('chaser', 600, 480), enemy('chaser', 600, 720), wall(500, 530, 200, 20), door(500, 650, 200, 20, 'K'), item('key', 1800, 1200, 'K'));
    const keep = still(s);
    blast(s);
    run(s, {}, 40, keep);
    expect(s.enemies).toHaveLength(3);
    expect(s.playerWaves).toEqual([]);
  });

  it('is ready again after 5 seconds, not before', () => {
    const s = inDen(['blast-wave']);
    blast(s);
    expect(s.playerWaves).toHaveLength(1);
    run(s, {}, 179);
    blast(s);
    expect(s.playerWaves).toEqual([]);
    run(s, {}, 119);
    blast(s);
    expect(s.playerWaves).toHaveLength(1);
  });

  it('does nothing without it, and leaves players and turrets alone', () => {
    const none = inDen([]);
    blast(none);
    expect([none.playerWaves, none.laserBeams]).toEqual([[], []]);
    const s = inDen(['blast-wave']);
    s.turrets = [{ ...at(700, 600), hp: TURRET_HP, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    const lives = member(s, 0).lives;
    blast(s);
    for (let t = 0; t < 40; t++) step(s, input());
    expect([s.turrets[0]!.hp, member(s, 0).lives]).toEqual([TURRET_HP, lives]);
  });

  it('grows to 250 units within half a second', () => {
    const s = inDen(['blast-wave']);
    blast(s);
    let furthest = 0;
    let ticks = 1;
    while (s.playerWaves.length > 0) {
      furthest = s.playerWaves[0]!.radius;
      run(s);
      ticks++;
    }
    expect(furthest).toBeCloseTo(PLAYER_WAVE_REACH);
    expect(ticks).toBeLessThanOrEqual(31);
  });
});

describe('Pushing enemies away', () => {
  const blast = (s: GameState, ticks: number) => run(s, { laser: true }, 1, () => run(s, {}, ticks));

  it('120 units on open floor within a quarter of a second, and then it comes back', () => {
    const s = inDen(['blast-wave'], enemy('chaser', 680, 600, 2));
    run(s, { laser: true });
    const e = s.enemies[0]!;
    while (!e.push) run(s);
    const from = e.x;
    run(s, {}, 15);
    expect(e.push).toBeUndefined();
    expect(e.x - from).toBeCloseTo(120);
    expect(distance(e, at(600, 600))).toBeGreaterThan(180);
    const there = e.x;
    run(s, {}, 30);
    expect(e.x).toBeLessThan(there - 40);
  });

  it.each(['chaser', 'runner', 'shooter', 'sentry', 'bomber'])('a %s stops at a wall, and can go on from there', (kind) => {
    const s = inDen(['blast-wave'], enemy(kind, 700, 600, 4), wall(765, 400, 20, 400));
    blast(s, 30);
    const e = [...s.enemies, ...s.shooters][0]! as Enemy;
    const r = e.tier ? enemyRadius(e.tier) : SHOOTER_RADIUS;
    const gap = at(765, 0).x - e.x - r;
    expect(gap).toBeGreaterThanOrEqual(-1e-6);
    if (kind === 'sentry') return expect(gap).toBeLessThan(1.01);
    const was = { x: e.x, y: e.y };
    run(s, {}, 60);
    if (kind !== 'bomber') expect(distance(e, was)).toBeGreaterThan(5);
  });

  it('a boss is not pushed, and goes on with what it does', () => {
    const s = inDen(['blast-wave'], enemy('charge-boss', 800, 600));
    const boss = s.bosses[0]!;
    while (boss.attack?.stage !== 'running') run(s);
    const hp = boss.hp;
    const { angle } = boss.attack;
    put(s, 0, { x: boss.x + 60 * Math.sin(angle), y: boss.y - 60 * Math.cos(angle) });
    let pushed = false;
    blast(s, 0);
    for (let t = 0; t < 10 && boss.attack?.stage === 'running'; t++) {
      const [x, y] = [boss.x, boss.y];
      run(s);
      if (boss.attack?.stage === 'running') pushed ||= Math.abs(Math.atan2(Math.sin(Math.atan2(boss.y - y, boss.x - x) - angle), Math.cos(Math.atan2(boss.y - y, boss.x - x) - angle))) > 0.01;
    }
    run(s, {}, 20);
    expect([boss.hp, pushed]).toEqual([hp - 1, false]);
  });

  it("a sentry loses its marked laser, and a bomber explodes where it was pushed to", () => {
    const s = inDen(['blast-wave'], enemy('sentry', 750, 600, 2));
    while (!s.shooters[0]!.attack) run(s);
    blast(s, 25);
    expect([s.shooters[0]!.hp, s.shooters[0]!.attack]).toEqual([1, null]);

    const b = inDen(['blast-wave'], enemy('bomber', 690, 600, 2));
    while (!b.shooters[0]?.attack) run(b);
    const left = b.shooters[0].attack.ticks;
    let ticks = 0;
    const was = b.shooters[0].x;
    run(b, { laser: true });
    while (b.waves.length === 0) {
      run(b);
      ticks++;
    }
    expect(ticks + 1).toBe(left);
    expect(b.waves[0]!.x - was).toBeCloseTo(120);
  });

  it('never leaves anyone in a wall or outside of the room, in 1000 pushes all over the real world', () => {
    useRooms(null);
    const world = theWorld()!;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let stopped = 0;
    for (let n = 0; n < 1000; ) {
      const index = n % world.rooms.length;
      const room = world.rooms[index]!;
      const walls = roomWallsWith(world, index, []);
      const r = [12, 14, 16, 18, SHOOTER_RADIUS][n % 5]!;
      const a = random() * 2 * Math.PI;
      const foe: Enemy = { x: room.x + r + random() * (room.w - 2 * r), y: room.y + r + random() * (room.h - 2 * r), tier: 1, push: { x: Math.cos(a), y: Math.sin(a), ticks: 15 } };
      if (walls.some((w) => distanceToRect(foe, w) < r)) continue;
      n++;
      const from = { x: foe.x, y: foe.y };
      while (foe.push) {
        movePushed({ room, walls } as unknown as GameState, foe, r);
        expect(walls.every((w) => distanceToRect(foe, w) >= r), `${room.id} ${foe.x},${foe.y}`).toBe(true);
        expect(foe.x >= room.x + r && foe.y >= room.y + r && foe.x <= room.x + room.w - r && foe.y <= room.y + room.h - r).toBe(true);
      }
      if (distance(from, foe) < 119) stopped++;
    }
    // Some of them were in the way of a wall.
    expect(stopped).toBeGreaterThan(50);
  });
});

describe('Ring cannon', () => {
  it('fires 12 bullets to all sides, the first along the aim: four chasers around the player are gone', () => {
    const s = inDen(['ring-cannon'], enemy('chaser', 750, 600), enemy('chaser', 450, 600), enemy('chaser', 600, 450), enemy('chaser', 600, 750));
    const keep = still(s);
    run(s, { fire: true, aimDir: { x: 1, y: 0 } });
    // One of the gun too.
    expect(s.bullets).toHaveLength(13);
    const angles = s.bullets.slice(1).map((b) => Math.round((Math.atan2(b.vy, b.vx) * 180) / Math.PI + 360) % 360).sort((a, b) => a - b);
    expect(angles).toEqual(Array.from({ length: 12 }, (_, i) => i * 30));
    run(s, {}, 30, keep);
    expect(s.enemies).toEqual([]);
  });

  /** How many bullets are fired within so many seconds. */
  const fired = (kinds: NumberedKind[], ticks: number, fire: (t: number) => boolean) => {
    const s = inDen(kinds);
    let n = 0;
    for (let t = 0; t < ticks; t++) {
      s.bullets = [];
      run(s, { fire: fire(t) });
      n += s.bullets.length;
    }
    return n;
  };

  it('once every 2 seconds while shooting, whatever the attack speed, and the gun as without it', () => {
    for (const buffs of [[], ['attack-speed', 'attack-speed', 'attack-speed']] as NumberedKind[][]) {
      const rings = (fired([...buffs, 'ring-cannon'], 600, () => true) - fired(buffs, 600, () => true)) / 12;
      expect([5, 6]).toContain(rings);
    }
    const taps = (t: number) => t % 12 === 0;
    expect(fired(['ring-cannon'], 60, taps) - fired([], 60, taps)).toBe(12);
    expect(fired(['ring-cannon'], 200, () => false)).toBe(0);
  });

  it("hits as hard as the gun", () => {
    const s = inDen(['ring-cannon', 'heavy-rounds'], enemy('boss', 400, 600, 500));
    run(s, { fire: true, aimDir: { x: 1, y: 0 } });
    // Only the one that flies straight back.
    s.bullets = s.bullets.filter((b) => b.vx < -599);
    expect(s.bullets).toHaveLength(1);
    run(s, {}, 30);
    expect(s.bosses[0]!.hp).toBe(496);
  });
});

it('damage of the bot and the wave counts for the power-ups of an arena', () => {
  const s = inDen(['laser-bot', 'blast-wave'], enemy('laser-boss', 750, 600));
  run(s, { laser: true }, 1);
  run(s, {}, 30);
  expect(s.bosses[0]!.dealt).toBe(6);
});
