import { afterAll, describe, expect, it } from 'vitest';
import { BULLET_SPEED } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Enemy, GameState, InputState, Member, Shooter, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { powerUpNumber, type NumberedKind } from './carried';
import { FROST_SNOW_TICKS, HARMLESS_TICKS, shieldStops } from './frostEnemies';
import { FROST_RADIUS } from './iceWalls';
import { groundAt, isHole } from './ground';
import { enemy, exit, ground, inWave, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/** `den` (1920 × 1280) with these things, and `hall` where the adventure starts. */
function rooms(...den: TestObject[]): void {
  useRooms({ den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...den]), hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]) });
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
/** A solo player at p of a den with these things. */
const inDen = (p: [number, number], ...things: TestObject[]): GameState => {
  rooms(...things);
  const s = createAdventure(1);
  put(s, 0, at(...p));
  return s;
};
const withLives = (s: GameState, lives = 10) => Object.assign(member(s, 0), { lives, fullLives: lives });
const ofKind = (s: GameState, kind: string) => [...s.enemies, ...s.shooters].filter((e) => e.kind === kind);
const small = (s: GameState) => ofKind(s, 'small-snowball') as Enemy[];
/** A bullet about to hit someone at p from the side `from` (an angle). */
const shootAt = (s: GameState, p: Vec, from: number, damage = 1, owner = 1) =>
  s.bullets.push({ x: p.x + Math.cos(from) * 20, y: p.y + Math.sin(from) * 20, vx: -Math.cos(from) * BULLET_SPEED, vy: -Math.sin(from) * BULLET_SPEED, damage, owner });
const coins = (s: GameState) => s.coins.map((c) => c.value);

describe('Snowball', () => {
  it('rolls at 150 units per second, takes its hits, and splits into two small ones 40 units apart that run at 200', () => {
    const s = inDen([300, 600], enemy('snowball', 650, 600, 2));
    const ball = s.enemies[0]!;
    run(s, {}, 2);
    const x = ball.x;
    run(s, {}, 30);
    expect(x - ball.x).toBeCloseTo(75);
    shootAt(s, ball, Math.PI);
    run(s);
    expect([ball.tier, small(s)]).toEqual([1, []]);
    shootAt(s, ball, Math.PI);
    run(s);
    const [a, b] = small(s);
    expect(s.enemies).toEqual([a, b]);
    expect(distance(a!, b!)).toBeCloseTo(40);
    expect([a!.tier, a!.room, a!.awake, a!.id !== b!.id]).toEqual([1, theWorld()!.rooms.findIndex((r) => r.id === 'den'), true, true]);
    const way = distance(a!, member(s, 0));
    run(s, {}, 15);
    expect(way - distance(a!, member(s, 0))).toBeCloseTo(50);
  });

  it('shot from close up, its small ones hurt nobody in the first half second, and then they do', () => {
    const s = inDen([600, 600], enemy('snowball', 640, 600));
    withLives(s);
    member(s, 0).aimDir = { x: 1, y: 0 };
    for (let t = 0; t < 5 && small(s).length === 0; t++) run(s, { fire: true, aimDir: { x: 1, y: 0 } });
    s.bullets = [];
    expect(small(s)).toHaveLength(2);
    for (let t = 1; t < HARMLESS_TICKS; t++) run(s);
    expect(member(s, 0).lives).toBe(10);
    run(s, {}, 20);
    expect([member(s, 0).lives, small(s).length]).toEqual([9, 1]);
  });

  it('touching a player costs a life and it is gone without small ones; so it is at a turret', () => {
    const s = inDen([600, 600], enemy('snowball', 700, 600));
    withLives(s);
    run(s, {}, 60);
    expect([member(s, 0).lives, s.enemies, s.coins]).toEqual([9, [], []]);
    const t = inDen([200, 1000], enemy('snowball', 500, 1000));
    t.turrets = [{ ...at(450, 1000), hp: 10, owner: 1, cooldownTicks: 1000, bossTouchTicks: 0 }];
    run(t, {}, 40);
    expect([t.enemies, t.turrets[0]!.hp]).toEqual([[], 9]);
  });

  it('splits from a turret\'s shot, a laser bot and a blast wave, whose ring leaves the small ones alone', () => {
    const turret = inDen([200, 1000], enemy('snowball', 600, 1000));
    turret.turrets = [{ ...at(400, 1000), hp: 10, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    for (let t = 0; t < 60 && ofKind(turret, 'snowball').length > 0; t++) run(turret);
    expect(small(turret)).toHaveLength(2);
    for (const kind of ['laser-bot', 'blast-wave'] as const) {
      const s = inDen([600, 600], enemy('snowball', 750, 600));
      give(s, 0, kind);
      for (let t = 0; t < 60 && small(s).length === 0; t++) run(s, { laser: t === 0 });
      if (kind === 'blast-wave') run(s, {}, 20);
      expect(small(s)).toHaveLength(2);
    }
  });

  it('near walls and the edge, the small ones are in the room and in no wall', () => {
    for (const [x, y] of [[700, 20], [700, 580], [1900, 640]] as const) {
      const s = inDen([400, y], wall(600, 600, 300, 20), enemy('snowball', x, y));
      shootAt(s, s.enemies[0]!, Math.PI);
      run(s);
      expect(small(s)).toHaveLength(2);
      for (const e of small(s)) {
        expect(e.y > 0 && e.x < at(1920, 0).x).toBe(true);
        expect(e.y > 600 && e.y < 620 && e.x > at(600, 0).x && e.x < at(900, 0).x).toBe(false);
        if (y === 580) expect(e.y).toBeLessThan(600);
      }
    }
  });

  it('in a fight the next wave comes only when the small ones are defeated too', () => {
    const s = inDen([300, 1000], inWave(enemy('snowball', 1500, 300), 1), inWave(enemy('chaser', 1500, 900), 2));
    withLives(s);
    for (let t = 0; t < 80 && s.enemies.length === 0; t++) run(s);
    shootAt(s, s.enemies[0]!, 0);
    run(s);
    expect(small(s)).toHaveLength(2);
    run(s);
    expect(s.fights[0]!.wave).toBe(1);
    shootAt(s, small(s)[0]!, 0);
    run(s, {}, 2);
    expect([small(s).length, s.fights[0]!.wave]).toEqual([1, 1]);
    shootAt(s, small(s)[0]!, 0);
    run(s, {}, 2);
    expect(s.fights[0]!.wave).toBe(2);
  });

  it('the small ones are gone when nobody is left, and the snowball is back only if it was not defeated', () => {
    const s = inDen([300, 600], enemy('snowball', 650, 600), enemy('snowball', 1700, 1100));
    shootAt(s, s.enemies[0]!, Math.PI);
    run(s);
    expect(s.enemies).toHaveLength(3);
    put(s, 0, at(600, 300, 'hall'));
    run(s);
    expect(s.enemies.map((e) => [e.kind, e.x, e.awake])).toEqual([['snowball', at(1700, 0).x, false]]);
  });
});

describe('Ice guard', () => {
  const FRONT = Math.PI;
  /** A player 300 units to the left of an awake guard that looks at them. */
  const facing = (hits = 2, ...more: TestObject[]) => {
    const s = inDen([300, 600], enemy('guard', 600, 600, hits), ...more);
    const guard = s.shooters[0]!;
    Object.assign(guard, { awake: true, facing: Math.PI });
    return { s, guard };
  };

  it('stops a bullet with 30 extra damage from the front, and is defeated by the same from behind', () => {
    const { s, guard } = facing(4);
    shootAt(s, guard, FRONT, 31);
    run(s);
    expect([guard.hp, s.bullets, s.hits]).toEqual([4, [], 0]);
    shootAt(s, guard, 0, 31);
    run(s);
    expect([s.shooters, coins(s)]).toEqual([[], [40]]);
  });

  it('its shield covers 60 degrees to both sides', () => {
    const guard = { kind: 'guard', facing: Math.PI, hp: 2, shotTicks: 0, x: 0, y: 0 } as Shooter;
    const from = (degrees: number) => shieldStops(guard, -Math.cos(Math.PI + (degrees * Math.PI) / 180), -Math.sin(Math.PI + (degrees * Math.PI) / 180));
    expect([-61, -59, 0, 59, 61, 180].map(from)).toEqual([false, true, true, true, false, false]);
    expect(shieldStops({ kind: 'mage', hp: 2, shotTicks: 0, x: 0, y: 0 }, 1, 0)).toBe(false);
  });

  it('a turret, the laser bot, cannons and the ring cannon do nothing from the front either', () => {
    const { s, guard } = facing(1);
    guard.shieldDown = 0;
    s.progress.cannons = [15, 345];
    give(s, 0, 'laser-bot', 'ring-cannon', 'damage');
    s.turrets = [{ ...at(350, 600), hp: 10, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    run(s, { fire: true, aimDir: { x: 1, y: 0 } }, 100);
    expect([s.bullets.every((b) => b.y !== 600 || b.x < guard.x), guard.hp, s.shooters]).toEqual([true, 1, [guard]]);
  });

  it('walks at 90 units per second, and turns by 45 degrees a second', () => {
    const { s, guard } = facing();
    run(s, {}, 30);
    expect(at(600, 0).x - guard.x).toBeCloseTo(45);
    put(s, 0, at(guard.x - at(0, 0).x + 350, 600));
    // Straight behind it, either way round is as short.
    guard.facing = Math.PI + 0.01;
    run(s, {}, 60);
    expect(Math.abs(guard.facing! - Math.PI)).toBeCloseTo(Math.PI / 4, 1);
  });

  it('someone without buffs who runs round it in deep snow at 120 units is past its shield within 5 seconds', () => {
    const { s, guard } = facing(2, ground('snow', 0, 0, 1920, 1280));
    Object.assign(guard, at(1000, 600));
    put(s, 0, at(880, 600));
    withLives(s);
    let behind = -1;
    for (let t = 0; t < 300 && behind < 0; t++) {
      const m = member(s, 0);
      const d = distance(m, guard) || 1;
      const out = { x: (m.x - guard.x) / d, y: (m.y - guard.y) / d };
      // Around it, and away from it when it has come closer.
      const pull = Math.max(-0.8, Math.min(0.8, (120 - d) / 20));
      run(s, { move: { x: -out.y + out.x * pull, y: out.x + out.y * pull } });
      if (!shieldStops(guard, -out.x, -out.y)) behind = t;
    }
    expect(behind).toBeGreaterThan(0);
    expect(member(s, 0).lives).toBe(10);
  });

  it('with Ana in front of it, Ben hurts it from behind', () => {
    rooms(enemy('guard', 600, 600, 2));
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    put(s, 0, at(450, 600));
    put(s, 1, at(900, 600));
    const guard = s.shooters[0]!;
    Object.assign(guard, { awake: true, facing: Math.PI });
    const ana = input({ fire: true, aimDir: { x: 1, y: 0 } });
    step(s, [ana, input()]);
    for (let t = 0; t < 20; t++) step(s, [ana, input()]);
    expect(guard.hp).toBe(2);
    for (let t = 0; t < 40; t++) step(s, [input(), input({ fire: true, aimDir: { x: -1, y: 0 } })]);
    expect(guard.hp).toBeLessThan(2);
  });

  it('touching it costs a life, and it waits at its place looking down when nobody is there', () => {
    const { s, guard } = facing(3);
    withLives(s);
    put(s, 0, { x: guard.x - 60, y: guard.y });
    run(s, {}, 30);
    expect([member(s, 0).lives, s.shooters]).toEqual([9, []]);
    const { s: t, guard: other } = facing(3);
    run(t, {}, 30);
    put(t, 0, at(600, 300, 'hall'));
    run(t);
    expect([other.x, other.facing, other.awake]).toEqual([at(600, 0).x, Math.PI / 2, false]);
  });

  it('a blast wave reaches it from the front, pushes it, and puts its shield down for 1.5 seconds', () => {
    const { s, guard } = facing(3);
    give(s, 0, 'blast-wave');
    put(s, 0, { x: guard.x - 120, y: guard.y });
    const x = guard.x;
    run(s, { laser: true });
    for (let t = 0; t < 40 && !guard.shieldDown; t++) run(s);
    expect([guard.hp, guard.shieldDown]).toEqual([2, 90]);
    run(s, {}, 20);
    expect(guard.x).toBeGreaterThan(x + 60);
    shootAt(s, guard, FRONT);
    run(s);
    expect(guard.hp).toBe(1);
    run(s, {}, 100);
    guard.facing = FRONT;
    shootAt(s, guard, FRONT);
    run(s);
    expect([guard.hp, guard.shieldDown]).toEqual([1, 0]);
  });
});

describe('Frost mage', () => {
  /** A mage at (1000, 600) that is ready to mark, with a player so far to the left. */
  const mage = (away: number, ...more: TestObject[]) => {
    const s = inDen([1000 - away, 600], enemy('mage', 1000, 600, 2), ...more);
    withLives(s);
    Object.assign(s.shooters[0]!, { awake: true, shotTicks: 1 });
    return { s, foe: s.shooters[0]!, me: member(s, 0) };
  };

  it('walks up to 350 units, marks a circle where the player stands every 4 seconds, and hurts them once after a second', () => {
    const { s, foe, me } = mage(480);
    run(s);
    expect(s.frost).toEqual([{ x: me.x, y: me.y, ticks: 0 }]);
    run(s, {}, 59);
    expect(me.lives).toBe(10);
    run(s);
    expect(me.lives).toBe(9);
    run(s, {}, 170);
    expect([me.lives, s.frost.length]).toEqual([9, 1]);
    run(s, {}, 20);
    expect([me.lives, s.frost.length]).toEqual([9, 2]);
    expect(distance(foe, me)).toBeGreaterThan(345);
    expect(distance(foe, me)).toBeLessThan(351);
  });

  it('does not hurt who steps out, and leaves snow for 6 seconds', () => {
    const { s, me } = mage(400);
    run(s);
    const c = { ...s.frost[0]! };
    run(s, { left: true }, 60);
    expect([me.lives, groundAt(s, c)]).toEqual([10, 'snow']);
    s.shooters = [];
    run(s, {}, 180);
    put(s, 0, c);
    run(s, { right: true }, 20);
    expect(me.x - c.x).toBeCloseTo(48);
    run(s, {}, FROST_SNOW_TICKS - 199);
    expect([s.frost, groundAt(s, c)]).toEqual([[], null]);
  });

  it('the circle still strikes when the mage is defeated, also behind a wall', () => {
    const { s, me } = mage(400, wall(300, 400, 20, 400));
    run(s, {}, 30);
    s.shooters = [];
    run(s, {}, 31);
    expect(me.lives).toBe(9);
    const hidden = mage(400);
    run(hidden.s);
    put(hidden.s, 0, { x: hidden.me.x - 80, y: 600 });
    run(hidden.s, {}, 60);
    expect(hidden.me.lives).toBe(9);
  });

  it('marks nothing for someone it does not see, or further than 500 units away', () => {
    const { s } = mage(300, wall(800, 0, 20, 1180));
    run(s, {}, 300);
    expect(s.frost).toEqual([]);
    const far = mage(560);
    run(far.s, {}, 10);
    expect(far.s.frost).toEqual([]);
  });

  it('a circle on ice leaves snow, where nobody slides', () => {
    const { s, me } = mage(400, ground('ice', 0, 0, 1920, 1280));
    run(s, {}, 61);
    expect(groundAt(s, me)).toBe('snow');
    run(s, { right: true }, 10);
    run(s);
    expect(me.glide).toBeNull();
  });

  it.each([['snow', 'snow'], ['ice', 'ice']])('someone who walks out 0.2 seconds later is not hurt, in %s', (_, kind) => {
    for (const keys of [{ left: true }, { up: true }, { right: true, down: true }]) {
      const { s, me } = mage(400, ground(kind, 0, 0, 1920, 1280));
      run(s);
      run(s, {}, 12);
      run(s, keys, 60);
      expect([me.lives, distance(me, s.frost[0]!) > FROST_RADIUS]).toEqual([10, true]);
    }
  });

  it('makes the holes around its circle whole, and none breaks there before it has struck', () => {
    for (const keys of [{ left: true }, { right: true }, { up: true }, { down: true }, { left: true, up: true }, { right: true, down: true }]) {
      const { s, me } = mage(400, ground('thin-ice', 200, 200, 800, 800));
      const standsOn = (p: { x: number; y: number; w: number; h: number }) => me.x > p.x - 20 && me.x < p.x + p.w + 20 && me.y > p.y - 20 && me.y < p.y + p.h + 20;
      s.cracks = theWorld()!.plates.flatMap((p, plate) => (standsOn(p) ? [] : [{ plate, ticks: 100 }]));
      const all = s.cracks.length;
      run(s, {}, 2);
      expect(s.cracks.length).toBeLessThan(all);
      expect(s.cracks.length).toBeGreaterThan(all / 2);
      run(s, {}, 12);
      run(s, keys, 46);
      expect([me.lives, distance(me, s.frost[0]!) > FROST_RADIUS]).toEqual([10, true]);
    }
  });

  it('the ice breaks as usual once the circle has struck', () => {
    const { s, me } = mage(400, ground('thin-ice', 200, 200, 800, 800));
    run(s, {}, 2);
    s.shooters = [];
    run(s, { left: true }, 75);
    me.invulnerableTicks = 0;
    run(s, { left: true }, 30);
    expect(s.cracks.some(isHole)).toBe(true);
  });
});

describe('Coins', () => {
  it('a snowball leaves 5 and its small ones none, a mage 10 a hit', () => {
    const s = inDen([300, 600], enemy('snowball', 650, 600));
    shootAt(s, s.enemies[0]!, Math.PI);
    run(s);
    expect(coins(s)).toEqual([5]);
    for (const e of small(s)) shootAt(s, e, Math.PI, 1);
    run(s, {}, 2);
    expect([s.enemies, coins(s)]).toEqual([[], [5]]);
    const t = inDen([300, 600], enemy('mage', 650, 600, 3));
    shootAt(t, t.shooters[0]!, Math.PI, 3);
    run(t);
    expect(coins(t)).toEqual([30]);
  });
});

it('a guard that comes with a wave looks at the players at once', () => {
  const s = inDen([300, 1000], inWave(enemy('guard', 1500, 1000, 2), 1));
  for (let t = 0; t < 80 && s.shooters.length === 0; t++) run(s);
  expect(Math.abs(s.shooters[0]!.facing!)).toBeCloseTo(Math.PI, 1);
});
