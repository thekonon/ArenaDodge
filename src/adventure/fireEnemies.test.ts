import { afterAll, describe, expect, it } from 'vitest';
import { BULLET_SPEED } from '../game/constants';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Shooter, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { GOLEM_LAVA_TICKS, SPITTER_EVERY_TICKS } from './fireEnemies';
import { groundAt } from './ground';
import { coinsOf } from './shop';
import { enemy, exit, ground, mapProps, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterAll(() => useRooms(null));
const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, p: Vec): Member => Object.assign(member(s, 0), { x: p.x, y: p.y, arrivedOn: null, glide: null, invulnerableTicks: 0 });
const inDen = (p: [number, number], ...things: TestObject[]): GameState => {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ground('water', 20, 1100, 100, 100), ...things], mapProps({ hot: true })),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(1);
  put(s, at(...p));
  return s;
};
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}, each?: () => void) => {
  for (let t = 0; t < ticks; t++) {
    step(s, input(keys));
    each?.();
  }
};
const shoot = (s: GameState, foe: Vec, damage: number) => {
  s.bullets = [{ x: foe.x - 20, y: foe.y, vx: BULLET_SPEED, vy: 0, damage, owner: 1 }];
  run(s);
};
const first = (s: GameState): Shooter => s.shooters[0]!;

describe('Enemies of the volcano', () => {
  it('fall once they have taken as much damage as they have hits', () => {
    const s = inDen([300, 600], enemy('hound', 500, 600));
    expect(first(s).hp).toBe(120);
    const left: number[] = [];
    for (let i = 0; i < 3; i++) {
      shoot(s, first(s), 40);
      left.push(s.shooters[0]?.hp ?? 0);
    }
    expect(left).toEqual([80, 40, 0]);
    const golem = inDen([300, 600], enemy('golem', 800, 600));
    shoot(golem, first(golem), 1);
    expect(first(golem).hp).toBe(399);
  });

  it('wait with the health they had left when nobody is there, and say so in updates', () => {
    const s = inDen([300, 600], enemy('golem', 900, 600), enemy('chaser', 1700, 1100, 3));
    shoot(s, first(s), 150);
    run(s, 60);
    expect(first(s).x).not.toBe(at(900, 600).x);
    put(s, at(480, 400, 'hall'));
    run(s, 2);
    expect(first(s)).toMatchObject({ ...at(900, 600), hp: 250 });
  });

  it('leave 20, 30 and 50 coins on Easy', () => {
    expect((['hound', 'spitter', 'golem'] as const).map((kind) => coinsOf({ kind, hits: 300 }))).toEqual([20, 30, 50]);
  });
});

describe('Fire hound', () => {
  it('runs 260 a second, and wakes its pack', () => {
    const s = inDen([300, 600], enemy('hound', 700, 600), enemy('hound', 900, 600), enemy('hound', 1150, 600), enemy('hound', 1400, 600), enemy('hound', 1800, 1200));
    run(s, 3);
    const x = s.shooters.map((h) => h.x);
    run(s, 30);
    expect(s.shooters.map((h, i) => Math.round(x[i]! - h.x))).toEqual([130, 130, 130, 130, 0]);
  });
});

describe('Fire spitter', () => {
  const fans = (s: GameState, ticks: number) => {
    const out: [number, number][] = [];
    let before = 0;
    run(s, ticks, {}, () => {
      member(s, 0).invulnerableTicks = 100;
      if (s.shooterShots.length > before) out.push([s.runTicks, s.shooterShots.length - before]);
      before = s.shooterShots.length;
    });
    return out;
  };

  it('stays 300 from a player and spits 5 fireballs at them every 2.5 seconds', () => {
    const s = inDen([500, 600], enemy('spitter', 800, 600));
    const out = fans(s, 600);
    expect(out.length).toBeGreaterThanOrEqual(3);
    for (const [, n] of out) expect(n).toBe(5);
    expect(out[2]![0] - out[1]![0]).toBe(SPITTER_EVERY_TICKS);
    expect([first(s).x, first(s).y]).toEqual([at(800, 600).x, 600]);
  });

  it('comes closer behind a wall without spitting', () => {
    const s = inDen([300, 600], wall(600, 300, 20, 600), enemy('spitter', 900, 600));
    Object.assign(first(s), { awake: true });
    expect(fans(s, 120)).toEqual([]);
    expect(first(s).x).not.toBe(at(900, 600).x);
  });

  it('its fireballs hit, and a blast wave turns them round', () => {
    const s = inDen([500, 600], enemy('spitter', 800, 600));
    run(s, 300);
    expect(member(s, 0).lives).toBe(1);
    const t = inDen([500, 600], enemy('spitter', 800, 600));
    member(t, 0).items = [powerUpNumber('blast-wave')];
    while (t.shooterShots.length === 0) run(t);
    run(t, 20);
    let back = 0;
    run(t, 40, { laser: true }, () => (back = Math.max(back, t.bullets.filter((b) => b.vx > 0).length, t.shooterShots.filter((b) => b.vx > 0).length)));
    expect(member(t, 0).lives).toBe(2);
    expect(back).toBeGreaterThan(0);
  });
});

describe('Magma golem', () => {
  it('walks 80 a second, and leaves lava for 6 seconds where a shot defeats it', () => {
    const s = inDen([500, 600], enemy('golem', 700, 600));
    run(s, 3);
    const { x } = first(s);
    run(s, 60);
    expect(x - first(s).x).toBeCloseTo(80);
    const there = { x: first(s).x, y: first(s).y };
    Object.assign(member(s, 0), { x: there.x - 50, heat: 0 });
    shoot(s, first(s), 400);
    expect([s.shooters, groundAt(s, there), groundAt(s, member(s, 0)), member(s, 0).lives]).toEqual([[], 'lava', 'lava', 2]);
    run(s, 60);
    expect(member(s, 0).heat).toBeGreaterThan(45);
    expect(member(s, 0).lives).toBe(2);
    put(s, at(200, 200));
    run(s, GOLEM_LAVA_TICKS - 65);
    expect(groundAt(s, there)).toBe('lava');
    run(s, 10);
    expect(groundAt(s, there)).toBeNull();
  });

  it('leaves none when it has touched someone', () => {
    const s = inDen([500, 600], enemy('golem', 560, 600));
    run(s, 60);
    expect([s.shooters, s.frost, member(s, 0).lives]).toEqual([[], [], 1]);
  });
});
