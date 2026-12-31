import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { BOSS_RADIUS, PLAYER_RADIUS, TURRET_HP } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure, exitLine, exitThere } from './adventure';
import { arenaBoss } from './arena';
import { isPowerUp } from './carried';
import { beginCharge, CHARGE_SPEED, carryOnCharge } from './chargeBoss';
import { enemy, exit, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterEach(() => useRooms(null));
afterAll(() => useRooms(null));

/** An arena of 1920 × 1280 for each of these bosses (at (1200, 640), in rooms a0, a1, …), and the hall where the adventure starts. */
function rooms(bosses: [string, number?][], things: TestObject[] = [wall(100, 1200, 100, 20)], exitIn = 'hall'): void {
  useRooms({
    ...Object.fromEntries(bosses.map(([kind, hits], i) => [`a${i}`, roomFile(1920, 1280, [teleport('T1', 150, 150, `hall/T${i}`), enemy(kind, 1200, 640, hits), ...things, ...(exitIn === `a${i}` ? [exit(1200, 900)] : [])])])),
    hall: roomFile(1920, 640, [start(200, 500), ...(exitIn === 'hall' ? [exit(860, 500)] : []), ...bosses.map((_, i) => teleport(`T${i}`, 150 + i * 200, 150, `a${i}/T1`))]),
  });
  expect(worldMistakes()).toEqual([]);
}
const at = (x: number, y: number, id = 'a0'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, invulnerableTicks: 0 });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const boss = (s: GameState, i = 0) => s.bosses.find((b) => b.id === i)!;
const defeat = (s: GameState, i = 0) => {
  const b = boss(s, i);
  b.hp = 1;
  s.bullets.push({ x: b.x - BOSS_RADIUS - 8, y: b.y, vx: 600, vy: 0, damage: 9, owner: 1 });
  run(s);
  expect(boss(s, i)).toBeUndefined();
};
/** A solo fight up to the tick the boss's first attack begins, with the player at p. */
const fight = (kind: string, p: [number, number], things?: TestObject[], hits?: number) => {
  rooms([[kind, hits]], things);
  const s = createAdventure(1);
  put(s, 0, at(...p));
  run(s, {}, 119);
  expect(boss(s).attack ?? null).toBeNull();
  run(s);
  expect(boss(s).attack).toBeTruthy();
  return s;
};

describe('Charging beast', () => {
  it('marks for a second, runs to the end of the strip, is stunned for 2 seconds, and marks again 2 seconds later', () => {
    const s = fight('charge-boss', [700, 640]);
    member(s, 0).invulnerableTicks = 99999;
    const b = boss(s);
    const { to } = b.attack!;
    const from = { x: b.x, y: b.y };
    expect(b.attack).toMatchObject({ what: 'charge', stage: 'marked' });
    run(s, {}, 59);
    expect(b).toMatchObject({ ...from, attack: { stage: 'marked' } });
    run(s);
    expect(b.attack!.stage).toBe('running');
    const ticks = Math.ceil(distance(from, to!) / (CHARGE_SPEED / 60));
    run(s, {}, ticks);
    expect(b).toMatchObject({ x: to!.x, y: to!.y, attack: { stage: 'stunned' } });
    run(s, {}, 119);
    expect(b).toMatchObject({ x: to!.x, y: to!.y, attack: { stage: 'stunned' } });
    run(s);
    expect(b.attack).toBeNull();
    run(s, {}, 119);
    expect(b.attack).toBeNull();
    run(s);
    expect(b.attack).toMatchObject({ stage: 'marked' });
  });

  it('runs into whoever stays in its way, and past whoever stepped out', () => {
    const still = fight('charge-boss', [700, 640]);
    run(still, {}, 180);
    expect(member(still, 0).lives).toBe(1);
    const out = fight('charge-boss', [700, 640]);
    run(out, { down: true }, 40);
    run(out, {}, 140);
    expect(member(out, 0).lives).toBe(2);
    expect(boss(out).x).toBeLessThan(member(out, 0).x);
  });

  it('charges where it marked, though the player has run behind it', () => {
    const s = fight('charge-boss', [700, 640]);
    const { to } = boss(s).attack!;
    put(s, 0, at(1500, 640));
    run(s, {}, 180);
    expect(boss(s)).toMatchObject(to!);
    expect(member(s, 0).lives).toBe(2);
  });

  it('ends at a wall that covers a player', () => {
    const s = fight('charge-boss', [700, 640], [wall(800, 540, 20, 200)]);
    expect(boss(s).attack!.to!.x).toBeGreaterThan(at(820, 0).x + BOSS_RADIUS - 3);
    run(s, {}, 180);
    expect(member(s, 0).lives).toBe(2);
  });

  it('can be shot while it is stunned, and takes 5 health from a turret in its way', () => {
    rooms([['charge-boss']]);
    const s = createAdventure(1);
    put(s, 0, at(1200, 1200));
    s.turrets = [{ ...at(700, 640), hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 }];
    run(s, {}, 120);
    expect(Math.abs(Math.abs(boss(s).attack!.angle) - Math.PI)).toBeLessThan(0.01);
    member(s, 0).invulnerableTicks = 9999;
    run(s, {}, 180);
    expect(s.turrets[0]!.hp).toBe(TURRET_HP - 5);
    expect(boss(s).attack!.stage).toBe('stunned');
    const { hp } = boss(s);
    s.bullets.push({ x: boss(s).x + BOSS_RADIUS + 8, y: boss(s).y, vx: -600, vy: 0, damage: 3, owner: 1 });
    run(s);
    expect(boss(s).hp).toBeLessThanOrEqual(hp - 2);
  });

  it('ends exactly where the strip did, and never in a wall, in 1000 charges', () => {
    const walls = [wall(500, 300, 100, 100), wall(1300, 300, 20, 300), wall(500, 900, 300, 20), wall(1400, 900, 100, 100), wall(900, 600, 60, 60)];
    rooms([['charge-boss']], walls);
    const s = createAdventure(1);
    const m = put(s, 0, at(300, 640));
    run(s);
    const room = theWorld()!.rooms[0]!;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const free = (r: number): Vec => {
      for (;;) {
        const p = { x: room.x + r + random() * (room.w - 2 * r), y: r + random() * (room.h - 2 * r) };
        if (room.walls.every((w) => distanceToRect(p, w) >= r)) return p;
      }
    };
    for (let i = 0; i < 1000; i++) {
      const b = boss(s);
      Object.assign(b, free(BOSS_RADIUS), { attack: null });
      Object.assign(m, free(PLAYER_RADIUS));
      const view: GameState = { ...s, room, boss: b, walls: room.walls, turrets: [] };
      beginCharge(view, b);
      const { to } = b.attack!;
      for (let t = 0; t < 600 && b.attack!.stage !== 'stunned'; t++) {
        carryOnCharge(view, b);
        expect(Math.min(...room.walls.map((w) => distanceToRect(b, w)), b.x - room.x, b.y, room.x + room.w - b.x, room.h - b.y)).toBeGreaterThan(BOSS_RADIUS - 2.01);
      }
      expect([b.x, b.y]).toEqual([to!.x, to!.y]);
    }
  });
});

describe('Main boss', () => {
  it('uses lasers, a blast wave and a charge in turn, each 2 seconds after the one before', () => {
    const s = fight('main-boss', [700, 640], [wall(300, 100, 20, 200)]);
    const seen: string[] = [];
    let pause = 0;
    const pauses: number[] = [];
    let was = false;
    for (let t = 0; t < 30 * 60; t++) {
      member(s, 0).invulnerableTicks = 9999;
      Object.assign(member(s, 0), at(400, 1100));
      const { attack } = boss(s);
      if (attack && !was) {
        seen.push(attack.what ?? 'lasers');
        pauses.push(pause);
      }
      pause = attack ? 0 : pause + 1;
      was = !!attack;
      run(s);
    }
    expect(seen.slice(0, 6)).toEqual(['lasers', 'wave', 'charge', 'lasers', 'wave', 'charge']);
    expect(new Set(pauses.slice(1))).toEqual(new Set([120]));
  });

  const charged = (hp: number) => {
    const s = fight('main-boss', [700, 640]);
    const b = boss(s);
    s.waves = [];
    member(s, 0).invulnerableTicks = 9999;
    Object.assign(b, { hp, attack: { ticks: 0, angle: 0, what: 'charge', stage: 'running', to: { x: b.x + 5, y: b.y } } });
    run(s);
    return s;
  };

  it('sends a wave at the end of a charge with half its health, and not before', () => {
    const weak = charged(9000);
    expect(weak.waves).toHaveLength(1);
    expect(weak.waves[0]).toMatchObject({ x: boss(weak).x, y: boss(weak).y });
    expect(charged(15000).waves).toEqual([]);
  });

  it('has its name and numbers on the bar, as the charging beast does', () => {
    rooms([['main-boss'], ['charge-boss']]);
    const s = createAdventure(1);
    expect([arenaBoss(s, at(300, 300)), arenaBoss(s, at(300, 300, 'a1'))]).toEqual([{ name: 'Main boss', hp: 20000, maxHp: 20000 }, { name: 'Charging beast', hp: 1000, maxHp: 1000 }]);
  });

  it('forgets its charge when nobody is left', () => {
    const s = fight('charge-boss', [700, 640]);
    run(s, {}, 70);
    put(s, 0, at(200, 500, 'hall'));
    run(s);
    expect(boss(s)).toMatchObject({ ...at(1200, 640), attack: null, awake: false });
    put(s, 0, at(700, 640));
    run(s, {}, 119);
    expect(boss(s).attack).toBeNull();
    run(s);
    expect(boss(s).attack).toMatchObject({ stage: 'marked' });
  });
});

describe('Bosses grow with each one defeated', () => {
  const kinds: [string, number?][] = [['charge-boss'], ['wave-boss'], ['laser-boss'], ['main-boss', 3000]];

  it('gives 1, 4 and 7 times the health in any order, and always the same to the main boss', () => {
    for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
      rooms(kinds);
      const s = createAdventure(1);
      const health: number[] = [];
      for (const i of [...order, 3]) {
        put(s, 0, at(300, 1000, `a${i}`));
        member(s, 0).lives = 99;
        run(s);
        health.push(boss(s, i).hp, boss(s, i).maxHp);
        defeat(s, i);
        put(s, 0, at(200, 500, 'hall'));
        run(s);
      }
      expect(health).toEqual([1000, 1000, 4000, 4000, 7000, 7000, 3000, 3000]);
    }
  });

  it('leaves a fight under way as it is, until it starts over', () => {
    rooms(kinds);
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    put(s, 0, at(300, 1000, 'a2'));
    put(s, 1, at(300, 1000, 'a1'));
    for (const m of s.players) m.lives = 99;
    run(s, {}, 5);
    defeat(s, 2);
    run(s, {}, 5);
    expect(boss(s, 1).maxHp).toBe(1000);
    put(s, 1, at(200, 500, 'hall'));
    run(s);
    put(s, 1, at(300, 1000, 'a1'));
    run(s);
    expect(boss(s, 1)).toMatchObject({ hp: 4000, maxHp: 4000 });
  });

  it('leaves a power-up for each tenth of a strong boss, and for each 100 of a weak one', () => {
    const left = (hits: number, dealt: number) => {
      rooms([['laser-boss', hits]]);
      const s = createAdventure(1);
      put(s, 0, at(300, 1000));
      run(s);
      boss(s).dealt = dealt;
      run(s);
      return s.dropped.filter((d) => isPowerUp(d.item)).length;
    };
    expect([left(4000, 399), left(4000, 400), left(4000, 4000)]).toEqual([0, 1, 10]);
    expect([left(300, 99), left(300, 100), left(1000, 1000)]).toEqual([0, 1, 10]);
  });
});

describe('An exit in an arena', () => {
  it('appears when the boss is defeated, and does nothing before', () => {
    rooms([['main-boss', 100]], undefined, 'a0');
    const s = createAdventure(1);
    put(s, 0, at(1200, 900));
    member(s, 0).lives = 99;
    run(s, {}, 10);
    expect([exitThere(s), exitLine(s), s.phase]).toEqual([false, null, 'playing']);
    put(s, 0, at(300, 1000));
    run(s);
    defeat(s);
    expect([exitThere(s), s.phase]).toEqual([true, 'playing']);
    put(s, 0, at(1200, 900));
    run(s);
    expect(s.phase).toBe('complete');
  });
});
