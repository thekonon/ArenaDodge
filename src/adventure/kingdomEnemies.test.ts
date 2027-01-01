import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, TURRET_HP } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { BOMB_REACH, BOMBER_STOPS, RUNNER_SPEED, sentryFires, sentryStrip } from './kingdomEnemies';
import { enemy, exit, inWave, mapProps, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/** `den` (1920 × 1280) with these things, and `hall` (960 × 640) where the adventure starts. */
function rooms(den: TestObject[], props: Record<string, unknown> = {}): void {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...den], mapProps(props)),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterEach(() => useRooms(null));
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, invulnerableTicks: 0 });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
/** Runs until `done`, at most so many seconds. Returns the ticks it took. */
const until = (s: GameState, done: () => boolean, keys: Partial<InputState> = {}, seconds = 10): number => {
  for (let t = 0; t < seconds * 60; t++) {
    if (done()) return t;
    run(s, keys);
  }
  throw new Error('it never happened');
};
/** A solo player at p in a den with these things. */
const inDen = (p: [number, number], ...things: TestObject[]): GameState => {
  rooms(things);
  const s = createAdventure(1);
  put(s, 0, at(...p));
  return s;
};
const me = (s: GameState) => member(s, 0);
const shoot = (s: GameState, foe: Vec, damage = 1) => {
  s.bullets.push({ x: foe.x - 24, y: foe.y, vx: 600, vy: 0, damage, owner: 1 });
  run(s, {}, 3);
};
const turretAt = (p: Vec) => ({ x: p.x, y: p.y, hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 });

describe('Runner', () => {
  it('wakes as a pack, and leaves those further away asleep', () => {
    const pack: [number, number][] = [[1000, 600], [1100, 600], [1300, 650], [1500, 700], [1550, 600]];
    const s = inDen([620, 600], ...pack.map(([x, y]) => enemy('runner', x, y)), enemy('runner', 1600, 1200), enemy('chaser', 1050, 1100));
    run(s);
    expect(s.enemies.map((e) => [e.kind, e.awake])).toEqual([...pack.map(() => ['runner', true]), ['runner', false], [undefined, false]]);
  });

  it('is slower than a player without buffs, and faster than a chaser', () => {
    const s = inDen([500, 700], enemy('runner', 400, 700), enemy('chaser', 400, 760));
    for (const e of s.enemies) e.awake = true;
    const [runner, chaser] = s.enemies;
    const from = { x: runner!.x, y: runner!.y };
    run(s, { right: true }, 180);
    expect(distance(from, runner!)).toBeCloseTo(3 * RUNNER_SPEED, 0);
    expect(distance(runner!, me(s))).toBeGreaterThan(100);
    expect(chaser!.x).toBeLessThan(runner!.x - 200);
    expect(me(s).lives).toBe(2);
  });

  it('takes its hits like a chaser, costs a life by touching, and is gone then', () => {
    const s = inDen([500, 700], enemy('runner', 800, 700, 3));
    s.enemies[0]!.awake = true;
    shoot(s, s.enemies[0]!);
    expect(s.enemies[0]).toMatchObject({ kind: 'runner', tier: 2 });
    until(s, () => me(s).lives === 1);
    expect(s.enemies).toEqual([]);
    expect(s.coins).toEqual([]);
  });

  it('goes back to its place and sleeps when nobody is left', () => {
    const s = inDen([500, 700], enemy('runner', 800, 700));
    run(s, {}, 30);
    put(s, 0, at(200, 500, 'hall'));
    run(s);
    expect(s.enemies[0]).toMatchObject({ ...at(800, 700), awake: false });
    expect(s.enemies[0]).not.toHaveProperty('shotTicks');
  });
});

describe('Sentry', () => {
  const marked = (p: [number, number], ...more: TestObject[]) => {
    const s = inDen(p, enemy('sentry', 1000, 640, 2), ...more);
    const ticks = until(s, () => s.shooters[0]!.attack != null);
    return { s, ticks, sentry: s.shooters[0]! };
  };

  it('marks a strip for a second, 1 to 3 seconds after waking, then fires for half a second, and again after 4', () => {
    const { s, ticks, sentry } = marked([700, 640]);
    expect(ticks).toBeGreaterThanOrEqual(60);
    expect(ticks).toBeLessThanOrEqual(181);
    me(s).invulnerableTicks = 9999;
    expect(sentryFires(sentry)).toBe(false);
    run(s, {}, 59);
    expect(sentryFires(sentry)).toBe(false);
    run(s);
    expect(sentryFires(sentry)).toBe(true);
    run(s, {}, 30);
    expect(sentry.attack).toBeNull();
    run(s, {}, 149);
    expect(sentry.attack).toBeNull();
    run(s);
    expect(sentry.attack).toBeTruthy();
    expect(sentry).toMatchObject(at(1000, 640));
  });

  it('costs one life when standing still, and none after stepping out', () => {
    const still = marked([700, 640]).s;
    run(still, {}, 100);
    expect(me(still).lives).toBe(1);
    const out = marked([700, 640]).s;
    run(out, { down: true }, 20);
    run(out, {}, 80);
    expect(me(out).lives).toBe(2);
  });

  it('marks nothing for a player who is too far away or behind a wall', () => {
    const far = inDen([400, 640], enemy('sentry', 1000, 640));
    far.shooters[0]!.awake = true;
    run(far, {}, 600);
    expect(far.shooters[0]).toMatchObject(at(1000, 640));
    expect(far.shooters[0]!.attack).toBeUndefined();
    const hidden = inDen([700, 640], enemy('sentry', 1000, 640), wall(850, 540, 20, 200));
    hidden.shooters[0]!.awake = true;
    run(hidden, {}, 600);
    expect(hidden.shooters[0]!.attack).toBeUndefined();
  });

  it('ends its strip after 500 units, or at a wall', () => {
    const { s, sentry } = marked([700, 640]);
    const room = theWorld()!.rooms.find((r) => r.id === 'den')!;
    const strip = sentryStrip(sentry, room, s.walls)!;
    expect(distance(sentry, strip.to) + strip.half).toBeCloseTo(500);
    const wallAt = [{ x: at(800, 0).x, y: 500, w: 20, h: 300 }];
    expect(sentryStrip(sentry, room, wallAt)!.to.x).toBeCloseTo(at(820, 0).x + 13);
  });

  it('fires nothing once it is defeated', () => {
    const { s, sentry } = marked([700, 640]);
    shoot(s, sentry, 2);
    expect(s.shooters).toEqual([]);
    run(s, {}, 120);
    expect(me(s).lives).toBe(2);
    expect(s.coins.map((c) => c.value)).toEqual([20]);
  });

  it('takes 5 health from a turret in its strip', () => {
    const s = inDen([300, 1100], enemy('sentry', 1000, 640));
    s.turrets = [turretAt(at(800, 640))];
    s.shooters[0]!.awake = true;
    until(s, () => sentryFires(s.shooters[0]!));
    run(s, {}, 10);
    expect(s.turrets[0]!.hp).toBe(TURRET_HP - 5);
  });

  it('is awake at once in a fight room, and still never moves', () => {
    const s = inDen([500, 640], inWave(enemy('sentry', 1300, 640), 1));
    until(s, () => s.shooters.length > 0);
    run(s, {}, 300);
    expect(s.shooters[0]).toMatchObject({ ...at(1300, 640), awake: true });
    expect(s.shooters[0]!.attack).toBeUndefined();
  });
});

describe('Bomber', () => {
  /** A bomber that has just begun to swell next to the player at p. */
  const swelling = (p: [number, number], ...more: TestObject[]) => {
    const s = inDen(p, enemy('bomber', p[0] + 250, p[1]), ...more);
    until(s, () => s.shooters[0]!.attack != null);
    return s;
  };

  it('walks up, stops within 100, swells for a second, and becomes a ring that ends 160 away', () => {
    const s = swelling([700, 640]);
    expect(distance(s.shooters[0]!, me(s))).toBeLessThanOrEqual(BOMBER_STOPS);
    const p = { x: s.shooters[0]!.x, y: s.shooters[0]!.y };
    me(s).invulnerableTicks = 9999;
    run(s, {}, 59);
    expect(s.shooters[0]).toMatchObject(p);
    run(s);
    expect(s.shooters).toEqual([]);
    expect(s.waves).toEqual([{ ...p, radius: expect.closeTo(PLAYER_RADIUS + 160 / 60) as number, reach: BOMB_REACH }]);
    let most = 0;
    until(s, () => {
      most = Math.max(most, ...s.waves.map((w) => w.radius));
      return s.waves.length === 0;
    }, {}, 2);
    expect(most).toBeGreaterThan(BOMB_REACH - 4);
    expect(most).toBeLessThanOrEqual(BOMB_REACH);
    expect(s.coins).toEqual([]);
  });

  it('costs a life when standing still, and none when running away', () => {
    const still = swelling([700, 640]);
    run(still, {}, 120);
    expect(me(still).lives).toBe(1);
    const away = swelling([700, 640]);
    run(away, { left: true }, 120);
    expect(me(away).lives).toBe(2);
  });

  it('does no harm when shot in time, and leaves coins', () => {
    const s = swelling([700, 640]);
    run(s, {}, 30);
    shoot(s, s.shooters[0]!);
    run(s, {}, 120);
    expect([s.shooters, s.waves, me(s).lives]).toEqual([[], [], 2]);
    expect(s.coins.map((c) => c.value)).toEqual([10]);
  });

  it('does not hurt behind a wall, nor stop on its other side', () => {
    const s = swelling([700, 640]);
    // Behind a wall now, 80 away from it.
    const b = s.shooters[0]!;
    s.waves = [];
    rooms([enemy('bomber', b.x - at(0, 0).x, b.y), wall(b.x - at(0, 0).x - 50, 500, 20, 280)]);
    const t = createAdventure(1);
    put(t, 0, { x: b.x - 80, y: b.y });
    t.shooters[0]!.attack = { ticks: 5, angle: 0 };
    t.shooters[0]!.awake = true;
    run(t, {}, 120);
    expect([t.shooters.length, me(t).lives]).toEqual([0, 2]);
  });

  it('takes 5 health from a turret', () => {
    const s = inDen([300, 1100], enemy('bomber', 1000, 640));
    s.turrets = [turretAt(at(800, 640))];
    s.shooters[0]!.awake = true;
    until(s, () => s.shooters.length === 0);
    run(s, {}, 70);
    expect(s.turrets[0]!.hp).toBe(TURRET_HP - 5);
  });
});

describe('Practice rooms', () => {
  const practice = (...things: TestObject[]) => {
    rooms(things, { practice: true });
    return createAdventure(1);
  };

  it('costs no life and no shield, says so, and what touched the player is gone', () => {
    const s = practice(enemy('chaser', 700, 640), enemy('shooter', 1500, 1200));
    const m = put(s, 0, at(500, 640));
    m.lives = 1;
    m.items = [powerUpNumber('shield'), powerUpNumber('heart')];
    m.shielded = true;
    until(s, () => !s.enemies.length);
    expect(m).toMatchObject({ savedTick: null, items: [powerUpNumber('shield'), powerUpNumber('heart')] });
    expect(m).toMatchObject({ lives: 1, shielded: true, shieldTicks: 0, out: false, sparedTick: s.runTicks });
    expect(m.invulnerableTicks).toBeGreaterThan(60);
    expect(s.phase).toBe('playing');
  });

  it('is as new when nobody is left in it, and leaves no coins', () => {
    const s = practice(enemy('chaser', 700, 640, 2), enemy('shooter', 1500, 1200, 3), enemy('runner', 1200, 200));
    put(s, 0, at(200, 1200));
    for (let round = 0; round < 3; round++) {
      put(s, 0, at(200, 1200));
      shoot(s, s.enemies.find((e) => !e.kind)!, 2);
      shoot(s, s.shooters[0]!);
      expect([s.enemies.length, s.shooters[0]!.hp]).toEqual([1, 2]);
      put(s, 0, at(200, 500, 'hall'));
      run(s);
      expect(s.enemies.map((e) => e.tier).sort()).toEqual([1, 2]);
      expect(s.shooters).toMatchObject([{ hp: 3, awake: false, ...at(1500, 1200) }]);
    }
    expect(s.coins).toEqual([]);
  });

  it('waits until the last one has left', () => {
    rooms([enemy('chaser', 700, 640)], { practice: true });
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    for (const i of [0, 1]) put(s, i, at(200, 1200));
    shoot(s, s.enemies[0]!);
    put(s, 0, at(200, 500, 'hall'));
    run(s, {}, 10);
    expect(s.enemies).toEqual([]);
    put(s, 1, at(200, 500, 'hall'));
    run(s);
    expect(s.enemies).toHaveLength(1);
  });

  it('costs lives as usual in every other room', () => {
    const s = inDen([500, 640], enemy('chaser', 700, 640));
    until(s, () => me(s).lives === 1);
    expect(me(s).sparedTick).toBeNull();
  });
});
