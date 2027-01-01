/** What a player's blast wave does to the rings and shots of enemies. */
import { afterAll, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { BOSS_RADIUS, PLAYER_RADIUS, TURRET_HP } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { BlastWave, Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { itemOf, powerUpNumber, type NumberedKind } from './carried';
import { itemDescription } from './itemText';
import { enemy, exit, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { rangesOf, RING_DIRECTIONS, waveHits, waveReach } from './waveBoss';

afterAll(() => useRooms(null));

/** `den` (1920 × 1280) with these things, and `hall` where the adventure starts. */
function rooms(...den: TestObject[]): void {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), wall(100, 1200, 100, 20), ...den]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
}
const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, invulnerableTicks: 0 });
const give = (s: GameState, i: number, ...kinds: NumberedKind[]) => {
  member(s, i).items = [...member(s, i).items, ...kinds.map(powerUpNumber)];
  useGear(member(s, i), ['fit']);
};
const boss = (s: GameState) => s.bosses[0]!;
/** The boss stays where it is and begins no attack; only player `who` has the keys. */
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1, who = 0) => {
  for (let t = 0; t < ticks; t++) {
    for (const b of s.bosses) b.shotTicks = 9999;
    const places = s.bosses.map((b) => [b, b.x, b.y] as const);
    step(s, s.players.map((_, i) => input(i === who ? keys : {})));
    for (const [b, x, y] of places) Object.assign(b, { x, y });
  }
};
/** A group with a wave boss at (900, 640) and one player at each of these places, all with the blast wave. */
const fight = (players: [number, number][], things: TestObject[] = [], d: Difficulty = 'easy', kind = 'wave-boss', hits = 1000) => {
  rooms(enemy(kind, 900, 640, hits), ...things);
  const s = createAdventure(1, undefined, 'group', d);
  players.forEach((_, i) => addMember(s, `P${i}`));
  players.forEach((p, i) => {
    put(s, i, at(...p));
    give(s, i, 'blast-wave');
  });
  run(s);
  return s;
};
const ring = (s: GameState, radius: number, from = boss(s) as Vec): BlastWave => {
  const w: BlastWave = { x: from.x, y: from.y, radius };
  s.waves = [...s.waves, w];
  return w;
};
const lives = (s: GameState) => s.players.map((m) => m.lives);
const share = (w: BlastWave) => (w.gone ?? []).reduce((n, [a, b]) => n + b - a + 1, 0) / RING_DIRECTIONS;

describe('Gaps in a ring', () => {
  it('are ranges of directions', () => {
    expect([rangesOf([]), rangesOf([3]), rangesOf([0, 1, 2, 7, 8, 179])]).toEqual([[], [[3, 3]], [[0, 2], [7, 8], [179, 179]]]);
  });

  it('hurt nobody, and the rest hurts exactly where it is drawn, in 600 places', () => {
    const s = fight([[300, 1100]], [wall(600, 500, 20, 200), wall(1300, 300, 20, 200), wall(900, 900, 100, 100)]);
    const gone = [[10, 40], [100, 100], [170, 179]] as [number, number][];
    const from = at(960, 640);
    const count = 7200;
    const room = theWorld()!.rooms.find((r) => r.id === 'den')!;
    const reach = waveReach(from, room, s.walls, count);
    const seen = { shown: 0, gap: 0, hidden: 0 };
    for (let i = 0; i < 600; i++) {
      const p = at(20 + ((i * 337) % 1880), 20 + ((i * 211) % 1240));
      const d = distance(p, from);
      if (s.walls.some((b) => distanceToRect(p, b) < PLAYER_RADIUS)) continue;
      const turn = Math.round(((Math.atan2(p.y - from.y, p.x - from.x) / (2 * Math.PI) + 1) % 1) * count);
      const near = [-2, 0, 2].map((k) => {
        const n = (turn + k + count) % count;
        const inGap = gone.some(([a, b]) => Math.floor((n * RING_DIRECTIONS) / count) >= a && Math.floor((n * RING_DIRECTIONS) / count) <= b);
        return reach[n]! < d ? 'hidden' : inGap ? 'gap' : 'shown';
      });
      if (new Set(near).size > 1) continue;
      expect(waveHits({ ...from, radius: d, gone }, p, s.walls), JSON.stringify(p)).toBe(near[1] === 'shown');
      seen[near[1]! as keyof typeof seen]++;
    }
    expect(seen.shown).toBeGreaterThan(200);
    expect(seen.gap).toBeGreaterThan(40);
    expect(seen.hidden).toBeGreaterThan(30);
  });
});

describe('Deflecting rings', () => {
  it('saves a player who sends out the wave in time, whoever stands behind them, and nobody elsewhere', () => {
    const s = fight([[1300, 640], [1400, 640], [500, 640]]);
    ring(s, 250);
    s.turrets = [{ ...at(1450, 660), hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 }, { ...at(900, 200), hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 }];
    run(s, { laser: true });
    run(s, {}, 200);
    expect(lives(s)).toEqual([2, 2, 1]);
    expect(s.turrets.map((t) => t.hp)).toEqual([TURRET_HP, TURRET_HP - 5]);
  });

  it('works at every distance to the ring that the wave can still reach, up to the tick in which it touches', () => {
    for (let radius = 60; radius <= 410; radius += 10) {
      const s = fight([[1300, 640]]);
      ring(s, radius);
      run(s, { laser: true });
      run(s, {}, 200);
      // The wave goes 250 far, and the ring comes 80 closer meanwhile.
      expect(lives(s)[0], String(radius)).toBe(radius > 400 - 250 - 80 + 5 ? 2 : 1);
    }
    const late = fight([[1300, 640]]);
    ring(late, 350);
    run(late, {}, 30);
    run(late, { laser: true });
    expect(lives(late)).toEqual([1]);
  });

  it('throws back the whole ring right at the boss', () => {
    const s = fight([[1020, 640], [300, 640], [900, 1100]]);
    ring(s, BOSS_RADIUS);
    run(s, { laser: true });
    run(s, {}, 30);
    expect(s.waves).toEqual([]);
    run(s, {}, 200);
    expect(lives(s)).toEqual([2, 2, 2]);
  });

  it('does not meet what is behind a wall', () => {
    // The wall is between the player and the lower part of the ring.
    const s = fight([[1200, 640], [1000, 900]], [wall(1000, 720, 400, 20)]);
    const w = ring(s, 200);
    run(s, { laser: true });
    run(s, {}, 200);
    expect(lives(s)).toEqual([2, 1]);
    expect(share(w)).toBeGreaterThan(0.1);
    const shut = fight([[1200, 640]], [wall(1100, 400, 20, 480)]);
    const hidden = ring(shut, 150);
    run(shut, { laser: true });
    run(shut, {}, 30);
    expect([hidden.gone, shut.thrown]).toEqual([undefined, []]);
  });

  it("ends a bomber's ring, and nothing flies back", () => {
    for (const laser of [true, false]) {
      const s = fight([[1700, 200]]);
      s.waves = [{ ...at(1600, 200), radius: PLAYER_RADIUS, reach: 160 }];
      run(s, { laser });
      expect(s.thrown).toEqual([]);
      run(s, {}, 90);
      expect([lives(s)[0], boss(s).hp]).toEqual([laser ? 2 : 1, 1000]);
    }
  });

  it('deflects both rings of a boss on Hard with one wave', () => {
    const s = fight([[1150, 640]], [], 'hard');
    const two = [ring(s, 200), ring(s, 80)];
    boss(s).hp = 800;
    run(s, { laser: true });
    run(s, {}, 30);
    for (const w of two) expect(share(w)).toBeGreaterThan(0.2);
    run(s, {}, 120);
    expect(lives(s)).toEqual([2]);
    // Both parts, and the wave itself; it heals 5 a second.
    expect(boss(s).dealt).toBe(41);
  });

  it('saves from the rings that a boss sends by itself', () => {
    rooms(enemy('wave-boss', 900, 640));
    const s = createAdventure(1, undefined, 'solo', 'hard');
    put(s, 0, at(1500, 640));
    give(s, 0, 'blast-wave');
    for (let t = 0; t < 430; t++) {
      const near = s.waves.some((w) => Math.abs(distance(w, member(s, 0)) - w.radius) < 30);
      s.enemies = [];
      step(s, input({ laser: near }));
    }
    expect(member(s, 0).lives).toBe(2);
    expect(boss(s).dealt).toBeGreaterThanOrEqual(40);
  });
});

describe('A thrown back ring', () => {
  /** What the boss loses until nothing is on its way any more, without the 1 of the wave itself. */
  const loss = (s: GameState) => {
    run(s, {}, 200);
    expect(s.thrown).toEqual([]);
    return boss(s).dealt! - 1;
  };

  it('costs the boss 20, and 4 more for each extra damage, when it arrives', () => {
    for (const [bonuses, takes] of [[0, 20], [10, 60]] as const) {
      const s = fight([[1140, 640]]);
      give(s, 0, ...Array<NumberedKind>(bonuses).fill('damage'));
      ring(s, 120);
      run(s, { laser: true });
      for (let t = 0; t < 30 && s.thrown.length === 0; t++) run(s);
      expect(s.thrown.length).toBeGreaterThan(0);
      expect(boss(s).hp).toBeGreaterThanOrEqual(999);
      const hp = boss(s).hp;
      expect(loss(s)).toBe(takes);
      expect(hp - boss(s).hp).toBeLessThanOrEqual(takes + 1);
    }
  });

  it('comes back at 400 units a second', () => {
    const s = fight([[1300, 640]]);
    ring(s, 300);
    run(s, { laser: true });
    for (let t = 0; t < 30 && s.thrown.length === 0; t++) run(s);
    const { radius } = s.thrown[0]!;
    run(s, {}, 15);
    expect(radius - s.thrown[0]!.radius).toBeCloseTo(100, 0);
  });

  it('hits once for each player who deflected it, also when their waves meet different parts', () => {
    const s = fight([[1200, 640], [600, 640], [900, 1240]]);
    ring(s, 180);
    step(s, [input({ laser: true }), input({ laser: true }), input()]);
    run(s, {}, 200);
    expect(s.thrown).toEqual([]);
    expect(boss(s).dealt).toBe(40);
    expect(lives(s)).toEqual([2, 2, 1]);
  });

  it('follows the boss behind a wall, and a charging one', () => {
    const s = fight([[1140, 640]], [wall(700, 400, 20, 480)]);
    ring(s, 120);
    run(s, { laser: true });
    Object.assign(boss(s), at(400, 640));
    expect(loss(s)).toBeGreaterThanOrEqual(19);

    const c = fight([[1140, 640]], [], 'hard', 'charge-boss');
    ring(c, 120);
    run(c, { laser: true });
    for (let t = 0; t < 30 && c.thrown.length === 0; t++) run(c);
    const b = boss(c);
    Object.assign(b, { attack: { ticks: 0, angle: Math.PI, what: 'charge', stage: 'running', to: at(100, 640) } });
    for (let t = 0; t < 300 && c.thrown.length > 0; t++) {
      b.shotTicks = 9999;
      const was = c.thrown.map(({ x }) => x);
      step(c, [input()]);
      c.thrown.forEach(({ x }, i) => was.length === c.thrown.length && expect(Math.abs(x - was[i]!)).toBeLessThan(7));
    }
    expect([c.thrown.length, b.dealt! >= 20]).toEqual([0, true]);
  });

  it('still counts when its owner dies meanwhile, and defeats a boss with little health left', () => {
    const s = fight([[1140, 640], [500, 200]]);
    ring(s, 120);
    boss(s).hp = 15;
    run(s, { laser: true });
    run(s, {}, 2);
    Object.assign(member(s, 0), { out: true, outTick: 0, lives: 0 });
    run(s, {}, 60);
    expect([s.bosses, s.waves, s.thrown, s.beaten.length]).toEqual([[], [], [], 1]);
  });

  it('is gone when everyone has left', () => {
    const s = fight([[1140, 640]]);
    ring(s, 120);
    run(s, { laser: true });
    for (let t = 0; t < 30 && s.thrown.length === 0; t++) run(s);
    expect(s.thrown.length).toBeGreaterThan(0);
    put(s, 0, at(200, 500, 'hall'));
    run(s);
    expect([s.thrown, s.waves, boss(s).hp]).toEqual([[], [], 1000]);
  });
});

describe('Deflecting shots', () => {
  it("turns a shooter's shot round, which defeats the shooter", () => {
    rooms(enemy('shooter', 1000, 640));
    const s = createAdventure(1);
    put(s, 0, at(700, 640));
    give(s, 0, 'blast-wave');
    s.shooters[0]!.shotTicks = 9999;
    s.shooterShots = [{ ...at(800, 640), vx: -150, vy: 0 }];
    for (let t = 0; t < 40; t++) {
      step(s, input({ laser: t === 0 }));
      if (s.shooters[0]) Object.assign(s.shooters[0], at(1000, 640), { shotTicks: 9999 });
    }
    expect([s.shooterShots, s.shooters, member(s, 0).lives]).toEqual([[], [], 2]);
  });

  it("turns all shots of the plain boss round, with the player's damage", () => {
    const s = fight([[1200, 640]], [], 'easy', 'boss', 100);
    give(s, 0, 'damage', 'damage');
    s.bossShots = [-20, 0, 20].map((deg) => ({ ...at(1050, 640 + deg), vx: 200, vy: 0 }));
    run(s, { laser: true });
    run(s, {}, 19);
    expect([s.bossShots.length, s.bullets.every((b) => b.vx < 0 && b.vy === 0 && b.damage === 3 && b.owner === 1)]).toEqual([0, true]);
    run(s, {}, 40);
    expect([member(s, 0).lives, boss(s).hp]).toEqual([2, 100 - 9]);
  });

  it('leaves shots behind a wall alone, and never sends one through a wall', () => {
    const s = fight([[1200, 1000]], [wall(1280, 900, 20, 200), wall(1040, 900, 20, 200)]);
    s.shooterShots = [{ ...at(1350, 1000), vx: 1, vy: 0 }, { ...at(1120, 1000), vx: 150, vy: 0 }];
    run(s, { laser: true });
    run(s, {}, 12);
    expect(s.shooterShots).toHaveLength(1);
    for (let t = 0; t < 60; t++) {
      run(s);
      for (const b of s.bullets) expect(b.x).toBeGreaterThan(at(1040, 0).x);
    }
    expect(s.bullets).toEqual([]);
  });

  it('does nothing about a laser', () => {
    const s = fight([[1200, 640]], [], 'easy', 'laser-boss');
    boss(s).attack = { ticks: 40, angle: 0 };
    run(s, { laser: true });
    run(s, {}, 30);
    expect(lives(s)).toEqual([1]);
  });
});

it('the description says what it deflects', () => {
  expect(itemDescription(itemOf(powerUpNumber('blast-wave'))!)).toMatch(/rings back at bosses, and shots/);
});
