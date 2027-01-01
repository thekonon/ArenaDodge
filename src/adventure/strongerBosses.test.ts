/** What bosses of arenas do on Medium and Hard. On Easy they are as in `bosses.test.ts`, `newBosses.test.ts` and `arena.test.ts`. */
import { afterEach, describe, expect, it } from 'vitest';
import { BOSS_RADIUS, PLAYER_RADIUS, TURRET_HP, TURRET_RADIUS } from '../game/constants';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { arenaBoss, arenaPlaces } from './arena';
import { isPowerUp } from './carried';
import { beginCharge, carryOnCharge } from './chargeBoss';
import { DIFFICULTIES, DIFFICULTY_ORDER } from './difficulty';
import { inStrips, LASER_FIRE_TICKS, laserStrips, lasersOn } from './laserBoss';
import { appears, enemy, exit, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterEach(() => useRooms(null));

/** A wall between the boss at (1200, 640) and (700, 640). */
const COVER = wall(900, 560, 20, 160);
/** `arena` (1920 × 1280) with the boss at (1200, 640), and `hall` where the adventure starts. */
function rooms(kind: string, hits?: number, things: TestObject[] = [], hall: TestObject[] = []): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy(kind, 1200, 640, hits), wall(100, 1200, 100, 20), ...things]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1'), ...hall]),
  });
  expect(worldMistakes()).toEqual([]);
}
const at = (x: number, y: number, id = 'arena'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null });
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const boss = (s: GameState) => s.bosses[0]!;
const rulesFor = (d: Difficulty) => DIFFICULTIES[d].boss;
const solo = (d: Difficulty, p: Vec, safe = true) => {
  const s = createAdventure(1, undefined, 'solo', d);
  put(s, 0, p).invulnerableTicks = safe ? 1e6 : 0;
  return s;
};
const strips = (s: GameState) => laserStrips(boss(s), theWorld()!.rooms[0]!, s.walls, rulesFor(s.difficulty).lasers);
/** Each tick's `what`, for so many ticks. */
const watch = <T>(s: GameState, ticks: number, what: () => T): T[] => Array.from({ length: ticks }, () => (run(s), what()));
/** The ticks (from 1) at which `seen` turns true. */
const starts = (seen: readonly boolean[]) => seen.flatMap((is, i) => (is && !seen[i - 1] ? [i + 1] : []));
const hit = (s: GameState, damage: number) => {
  s.bullets.push({ x: boss(s).x - BOSS_RADIUS - 8, y: boss(s).y, vx: 600, vy: 0, damage, owner: 1 });
  run(s);
};

describe('Faster bosses on Medium and Hard', () => {
  it.each([['easy', 45], ['medium', 70], ['hard', 95]] as const)('on %s it walks %i units in a second, and a player gets away', (d, speed) => {
    for (const kind of ['laser-boss', 'wave-boss', 'charge-boss', 'main-boss']) {
      rooms(kind);
      const s = solo(d, at(500, 640));
      run(s, 30);
      const before = boss(s).x;
      run(s, 60);
      expect(before - boss(s).x).toBeCloseTo(speed, 5);
      put(s, 0, at(900, 640));
      const gap = distance(boss(s), member(s, 0));
      run(s, 25, { left: true });
      expect(distance(boss(s), member(s, 0))).toBeGreaterThan(gap + 25);
    }
  });
});

describe('Far corner of an arena', () => {
  /** How far the boss and a chaser at its place come in 2 seconds towards a player about 2000 units of walking away. */
  const moved = (d: Difficulty) => {
    rooms('wave-boss', undefined, [wall(960, 0, 20, 1180)]);
    const s = solo(d, at(60, 60));
    run(s);
    Object.assign(boss(s), at(1860, 60), { shotTicks: 9999 });
    s.enemies.push({ ...at(1860, 200), id: 5000, room: 0, awake: true, tier: 1 });
    const foes = [boss(s), s.enemies[0]!];
    const from = foes.map(({ x, y }) => ({ x, y }));
    run(s, 120);
    return foes.map((e, i) => distance(e, from[i]!));
  };

  it('they come on Medium and Hard, and not on Easy, also when all three are played on one server', () => {
    for (const d of ['easy', 'hard', 'easy', 'medium', 'easy'] as const) for (const far of moved(d)) d === 'easy' ? expect(far).toBe(0) : expect(far).toBeGreaterThan(100);
  });

  it('does not use the paths of a group with another difficulty', () => {
    rooms('wave-boss', undefined, [wall(960, 0, 20, 1180)]);
    const groups = (['hard', 'easy', 'medium'] as const).map((d) => {
      const s = solo(d, at(60, 60));
      run(s);
      Object.assign(boss(s), at(1860, 60), { shotTicks: 9999 });
      return s;
    });
    for (let t = 0; t < 60; t++) for (const s of groups) run(s);
    expect(groups.map((s) => distance(boss(s), at(1860, 60)) > 30)).toEqual([true, false, true]);
  });
});

describe('Lasers on Medium and Hard', () => {
  it.each([['easy', 3, 240], ['medium', 5, 180], ['hard', 5, 135]] as const)('on %s there are %i, 30 degrees apart, every %i ticks', (d, count, every) => {
    rooms('laser-boss');
    const s = solo(d, at(600, 640));
    const marked: number[] = [];
    const seen = watch(s, 900, () => {
      if (boss(s).attack) marked.push(strips(s).length);
      return !!boss(s).attack;
    });
    expect(new Set(marked)).toEqual(new Set([count]));
    expect(starts(seen)).toEqual([120, 120 + every, 120 + 2 * every, 120 + 3 * every].filter((t) => t <= 900).concat(starts(seen).slice(4)));
  });

  it('hurt players and turrets in each of the 5 strips, after a second, and nobody beside them', () => {
    for (let k = -2; k <= 2; k++) {
      for (const aside of [0, 30 + PLAYER_RADIUS + 1]) {
        rooms('laser-boss');
        const s = solo('medium', at(900, 640));
        run(s, 120);
        const a = boss(s).attack!.angle + (k * Math.PI) / 6;
        const p = { x: boss(s).x + Math.cos(a) * 320 - Math.sin(a) * aside, y: boss(s).y + Math.sin(a) * 320 + Math.cos(a) * aside };
        put(s, 0, p).invulnerableTicks = 0;
        // A turret is a little wider than a player.
        const more = aside && TURRET_RADIUS - PLAYER_RADIUS;
        s.turrets = [{ x: p.x + Math.cos(a) * 60 - Math.sin(a) * more, y: p.y + Math.sin(a) * 60 + Math.cos(a) * more, hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 }];
        run(s, 59);
        expect([member(s, 0).lives, lasersOn(boss(s))]).toEqual([2, false]);
        run(s, LASER_FIRE_TICKS);
        expect([member(s, 0).lives, s.turrets[0]!.hp]).toEqual(aside ? [2, TURRET_HP] : [1, TURRET_HP - 5]);
      }
    }
  });

  it('leave everyone who reacts after half a second a place to step to', () => {
    rooms('laser-boss');
    const s = solo('hard', at(900, 640));
    run(s, 120);
    const b = boss(s);
    const all = strips(s);
    const stuck: string[] = [];
    for (let away = BOSS_RADIUS + PLAYER_RADIUS + 10; away <= 560; away += 10) {
      for (let deg = 0; deg < 360; deg += 3) {
        const p = { x: b.x + Math.cos((deg * Math.PI) / 180) * away, y: b.y + Math.sin((deg * Math.PI) / 180) * away };
        // 30 ticks are left, of 4 units each.
        const out = Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24).some((a) =>
          [0, 40, 80, 116].some((far) => {
            const q = { x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far };
            const past = [0.25, 0.5, 0.75, 1].every((k) => Math.hypot(p.x + (q.x - p.x) * k - b.x, p.y + (q.y - p.y) * k - b.y) > BOSS_RADIUS + PLAYER_RADIUS);
            return past && !inStrips(all, q);
          }),
        );
        if (!out) stuck.push(`${away} ${deg}`);
      }
    }
    expect(stuck).toEqual([]);
  });
});

describe('Blast waves on Medium and Hard', () => {
  it.each([['easy', 1, 300], ['medium', 2, 240], ['hard', 2, 195]] as const)('on %s a boss sends %i, every %i ticks', (d, rings, every) => {
    rooms('wave-boss', undefined, [COVER]);
    const s = solo(d, at(600, 1000));
    const from: Vec[] = [];
    const sent = new Set<unknown>();
    const when: number[] = [];
    let marked: Vec | null = null;
    const attacks = watch(s, 120 + 2 * every + 110, () => {
      const b = boss(s);
      if (b.attack && !marked) marked = { x: b.x, y: b.y };
      if (marked && b.attack) expect({ x: b.x, y: b.y }).toEqual(marked);
      for (const w of s.waves) {
        if (sent.has(w)) continue;
        sent.add(w);
        when.push(s.runTicks);
        from.push({ x: w.x, y: w.y });
        expect({ x: w.x, y: w.y }).toEqual(marked);
      }
      if (!b.attack) marked = null;
      return !!b.attack;
    });
    expect(starts(attacks)).toEqual([0, 1, 2].map((i) => 120 + i * every));
    expect(when.map((t) => t - when[0]!)).toEqual([0, 1, 2].flatMap((i) => Array.from({ length: rings }, (_, k) => i * every + k * 45)));
  });

  it('cost a life each in the open, and none behind a wall', () => {
    for (const [p, left] of [[[700, 640], 2], [[1200, 1000], 1]] as [[number, number], number][]) {
      rooms('wave-boss', undefined, [COVER]);
      const s = solo('hard', at(...p));
      run(s, 120);
      member(s, 0).invulnerableTicks = 0;
      const from = { ...boss(s) };
      for (let t = 0; t < 60 + 45 + 30; t++) {
        run(s);
        // Only the rings count here.
        Object.assign(boss(s), { x: from.x, y: from.y });
      }
      // The first ring is at 240 units now, and both pass within the next 4 seconds.
      boss(s).shotTicks = 9999;
      for (let t = 0; t < 240 && s.waves.length > 0; t++) {
        run(s);
        Object.assign(boss(s), { x: from.x, y: from.y });
      }
      expect(member(s, 0).lives).toBe(left);
    }
  });
});

describe('Charges in a row', () => {
  it.each([['easy', 1, 700, 120], ['medium', 2, 850, 75], ['hard', 3, 1000, 45]] as const)('on %s there are %i at %i, and then %i ticks of pause', (d, charges, speed, pause) => {
    rooms('charge-boss');
    const s = solo(d, at(700, 640));
    let was: string | undefined;
    const stages: [string, number][] = [];
    let fastest = 0;
    for (let t = 0; t < 1000 && stages.filter(([q]) => q === 'none').length < 3; t++) {
      const before = { x: boss(s).x, y: boss(s).y };
      const left = boss(s).attack?.left;
      // Somewhere else each time, so that it has to turn.
      put(s, 0, at(700 + 400 * Math.sin(t / 50), 640 + 400 * Math.cos(t / 50)));
      run(s);
      const now = boss(s).attack?.stage ?? 'none';
      if (now !== was || boss(s).attack?.left !== left) {
        stages.push([now, 0]);
        if (now === 'marked') {
          const a = Math.atan2(member(s, 0).y - boss(s).y, member(s, 0).x - boss(s).x);
          expect(Math.cos(a - boss(s).attack!.angle)).toBeGreaterThan(0.999);
        }
      }
      stages.at(-1)![1]++;
      was = now;
      if (now === 'running') fastest = Math.max(fastest, distance(before, boss(s)) * 60);
    }
    const series = [...Array(charges).fill(['marked', 'running']).flat(), 'stunned', 'none'];
    expect(stages.map(([q]) => q).slice(1, 1 + series.length)).toEqual(series);
    const lasting = (q: string) => new Set(stages.slice(1, 1 + series.length).filter(([w]) => w === q).map(([, n]) => n));
    expect([lasting('marked'), lasting('stunned'), lasting('none')]).toEqual([new Set([60]), new Set([120]), new Set([pause])]);
    expect(fastest).toBeCloseTo(speed, 3);
  });

  it('never end in a wall, in 1000 at the highest speed', () => {
    const walls = [wall(500, 300, 100, 100), wall(1300, 300, 20, 300), wall(500, 900, 300, 20), wall(1400, 900, 100, 100), wall(900, 600, 60, 60)];
    rooms('charge-boss', undefined, walls);
    const s = solo('hard', at(300, 640));
    run(s);
    const room = theWorld()!.rooms[0]!;
    const places = arenaPlaces(theWorld()!, 0);
    const b = boss(s);
    const view: GameState = { ...s, room, boss: b, walls: room.walls, turrets: [] };
    let charges = 0;
    beginCharge(view, b);
    for (let t = 0; charges < 1000; t++) {
      const { to, left } = b.attack!;
      const last = carryOnCharge(view, b, true);
      expect(Math.min(...room.walls.map((w) => distanceToRect(b, w)), b.x - room.x, b.y, room.x + room.w - b.x, room.h - b.y)).toBeGreaterThan(BOSS_RADIUS - 2.01);
      if (!last && b.attack!.left === left) continue;
      expect([b.x, b.y]).toEqual([to!.x, to!.y]);
      charges++;
      if (last) {
        Object.assign(member(s, 0), places[(charges * 7919) % places.length]!);
        beginCharge(view, b);
      }
    }
  });

  it('wait at the end for the server to say where the next one goes', () => {
    rooms('charge-boss');
    const s = solo('hard', at(700, 640));
    run(s, 120);
    const b = boss(s);
    const view: GameState = { ...s, room: theWorld()!.rooms[0]!, boss: b, turrets: [] };
    for (let t = 0; t < 300; t++) expect(carryOnCharge(view, b, false)).toBe(false);
    expect(b).toMatchObject({ ...b.attack!.to!, attack: { stage: 'running', left: 2 } });
  });

  it('cost nothing if one steps aside half a second after each mark', () => {
    rooms('charge-boss');
    const s = solo('hard', at(700, 640), false);
    let since = 0;
    let marks = 0;
    let side = 1;
    for (let t = 0; t < 1500; t++) {
      const { attack } = boss(s);
      // Between two series the beast walks; only its charges count here.
      if (!attack) put(s, 0, at(boss(s).x > at(960, 0).x ? 600 : 1300, boss(s).y > 640 ? 400 : 900));
      since = attack?.stage === 'marked' ? 60 - attack.ticks : 99;
      if (attack?.stage === 'marked' && attack.ticks === 60) marks++;
      const go = since >= 30 && attack && attack.stage !== 'stunned';
      // Across the strip, to the side where the middle of the room is, chosen once.
      if (attack && since === 0) side = Math.sin(attack.angle) * (member(s, 0).x - at(960, 0).x) - Math.cos(attack.angle) * (member(s, 0).y - 640) > 0 ? 1 : -1;
      const [dx, dy] = attack ? [-Math.sin(attack.angle) * side, Math.cos(attack.angle) * side] : [0, 0];
      s.enemies = [];
      s.shooters = [];
      s.coming = [];
      run(s, 1, go && attack.stage === 'marked' ? { left: dx < -0.38, right: dx > 0.38, up: dy < -0.38, down: dy > 0.38 } : {});
    }
    expect(marks).toBeGreaterThanOrEqual(6);
    expect(member(s, 0).lives).toBe(2);
  });
});

describe('The main boss on Medium and Hard', () => {
  /** A main boss with this much health that is about to begin its attack number `next`. */
  const about = (d: Difficulty, hp: number, next: number, p: [number, number] = [700, 640]) => {
    rooms('main-boss', undefined, [COVER]);
    const s = solo(d, at(...p));
    run(s, 119);
    Object.assign(boss(s), { hp, next, crowded: true, called: true });
    run(s);
    return s;
  };

  it('has 1.5 times the health, from the first moment, also on the bar and when it starts over', () => {
    for (const [d, factor] of [['easy', 1], ['medium', 1.5], ['hard', 1.5]] as const) {
      for (const hits of [undefined, 3001]) {
        rooms('main-boss', hits);
        const s = createAdventure(1, undefined, 'solo', d);
        const full = Math.round((hits ?? 20000) * factor);
        const bar = { name: 'Main boss', hp: full, maxHp: full };
        expect(arenaBoss(s, at(300, 300))).toEqual(bar);
        put(s, 0, at(300, 300));
        run(s);
        expect(arenaBoss(s, at(300, 300))).toEqual(bar);
        boss(s).hp = 5;
        put(s, 0, at(200, 500, 'hall'));
        run(s);
        expect(arenaBoss(s, at(300, 300))).toEqual(bar);
      }
    }
  });

  it.each([['easy', 120], ['medium', 75], ['hard', 45]] as const)('on %s its attacks come in turn, %i ticks apart', (d, pause) => {
    rooms('main-boss');
    const s = solo(d, at(500, 1100));
    const seen: string[] = [];
    const pauses = new Set<number>();
    let quiet = 0;
    for (let t = 0; t < 1800; t++) {
      const was = boss(s).attack;
      put(s, 0, at(500, 1100));
      run(s);
      const { attack } = boss(s);
      if (attack && !was) {
        if (seen.length > 0) pauses.add(quiet);
        seen.push(attack.what ?? 'lasers');
      }
      quiet = attack ? 0 : quiet + 1;
    }
    expect(seen.slice(0, 6)).toEqual(['lasers', 'wave', 'charge', 'lasers', 'wave', 'charge']);
    expect([...pauses].map((n) => n + 1)).toEqual([pause + 1]);
  });

  it('with half its health marks lasers together with a blast wave, and fires them as the first ring sets off', () => {
    const s = about('medium', 14000, 1);
    expect(boss(s).attack).toMatchObject({ what: 'wave', ticks: 60 });
    expect([strips(s).length, lasersOn(boss(s))]).toEqual([5, false]);
    const { x, y } = boss(s);
    run(s, 59);
    expect([s.waves.length, lasersOn(boss(s))]).toEqual([0, false]);
    run(s);
    expect([s.waves.length, lasersOn(boss(s))]).toEqual([1, true]);
    run(s, 30);
    expect(boss(s).lasers).toBeNull();
    run(s, 15);
    expect([s.waves.length, boss(s).attack]).toEqual([2, null]);
    expect([boss(s).x, boss(s).y]).toEqual([x, y]);
  });

  it('makes one attack at a time with more than that, and on Easy', () => {
    for (const s of [about('medium', 16000, 1), about('hard', 16000, 1), about('easy', 9000, 1)]) {
      expect(boss(s).attack!.what).toBe('wave');
      expect(strips(s)).toEqual([]);
      expect(watch(s, 60, () => strips(s).length).every((n) => n === 0)).toBe(true);
    }
  });

  it('marks them each time it is stunned, with a ring only after the last charge', () => {
    for (const [d, hp, charges] of [['hard', 14000, 3], ['medium', 14000, 2], ['hard', 20000, 3], ['easy', 9000, 1]] as const) {
      const s = about(d, hp, 2);
      const weak = hp <= boss(s).maxHp / 2;
      let ran = 0;
      let was = '';
      while (boss(s).attack!.stage !== 'stunned') {
        expect([s.waves.length, strips(s).length]).toEqual([0, 0]);
        run(s);
        const now = boss(s).attack!.stage!;
        if (now === 'running' && was !== now) ran++;
        was = now;
      }
      expect([ran, s.waves.length, strips(s).length]).toEqual([charges, weak ? 1 : 0, weak && d !== 'easy' ? 5 : 0]);
      const { x, y } = boss(s);
      const fired = watch(s, 119, () => lasersOn(boss(s)) && !!boss(s).lasers);
      expect(fired.filter(Boolean).length).toBe(weak && d !== 'easy' ? LASER_FIRE_TICKS : 0);
      expect([boss(s).x, boss(s).y, boss(s).attack!.stage]).toEqual([x, y, 'stunned']);
    }
  });

  it('hurts someone in the open with both, and nobody behind a wall', () => {
    for (const [p, left] of [[[700, 640], 2], [[1200, 300], 1]] as [[number, number], number][]) {
      const s = about('hard', 14000, 1, p);
      member(s, 0).invulnerableTicks = 0;
      expect(strips(s)).toHaveLength(5);
      // Until both rings have passed: 4 seconds.
      for (let t = 0; t < 300; t++) {
        run(s);
        Object.assign(boss(s), { shotTicks: 9999 });
        if (t > 110) Object.assign(boss(s), { x: at(1200, 0).x, y: 640 });
        if (left === 1 && member(s, 0).lives < 2) break;
      }
      expect(member(s, 0).lives).toBe(left);
    }
  });

  it('takes both attacks with it when it is defeated, and forgets them when everyone has left', () => {
    const gone = about('hard', 14000, 1);
    run(gone, 62);
    expect([gone.waves.length, strips(gone).length]).toEqual([1, 5]);
    boss(gone).hp = 1;
    hit(gone, 9);
    expect([gone.bosses.length, gone.waves.length]).toEqual([0, 0]);

    const left = about('hard', 14000, 1);
    put(left, 0, at(200, 500, 'hall'));
    run(left);
    expect(boss(left)).toMatchObject({ attack: null, lasers: null, hp: 30000, next: 0, awake: false });
    expect(strips(left)).toEqual([]);
  });
});

describe('A crowd at half health', () => {
  const kindsOf = (s: GameState) => {
    const count: Record<string, number> = {};
    for (const c of s.coming) if (c.kind) count[c.kind] = (count[c.kind] ?? 0) + 1;
    return count;
  };

  it.each([
    ['medium', 'laser-boss', { chaser: 10, runner: 4, shooter: 3, bomber: 2, sentry: 1 }],
    ['hard', 'wave-boss', { chaser: 15, runner: 7, shooter: 4, bomber: 2, sentry: 2 }],
    ['medium', 'main-boss', { chaser: 15, runner: 7, shooter: 4, bomber: 2, sentry: 2 }],
    ['hard', 'main-boss', { chaser: 20, runner: 9, shooter: 6, bomber: 3, sentry: 2 }],
  ] as const)('on %s a %s brings it once, besides those it calls', (d, kind, crowd) => {
    const total = Object.values<number>(crowd).reduce((a, b) => a + b);
    rooms(kind, 1000, [COVER, appears(enemy('chaser', 1500, 300), 'boss-half')]);
    const s = solo(d, at(300, 1000));
    run(s);
    boss(s).hp = boss(s).maxHp / 2 + 2;
    hit(s, 1);
    expect(s.coming).toEqual([]);
    hit(s, 1);
    expect(kindsOf(s)).toEqual(crowd);
    expect(s.coming).toHaveLength(total + 1);
    for (const c of s.coming) if (c.kind) expect(distance(c as Vec, member(s, 0))).toBeGreaterThanOrEqual(200);
    run(s, 59);
    expect(s.enemies.length + s.shooters.length).toBe(0);
    run(s);
    const all = [...s.enemies, ...s.shooters];
    expect(all).toHaveLength(total + 1);
    expect(all.filter((e) => (e.id ?? 0) >= 1000).every((e) => e.awake)).toBe(true);
    expect([...s.enemies.filter((e) => e.id! >= 1000).map((e) => e.tier), ...s.shooters.map((e) => e.hp)].every((n) => n === 1)).toBe(true);
    for (const k of ['runner', 'bomber', 'sentry'] as const) expect(all.filter((e) => e.kind === k)).toHaveLength(crowd[k]);
    // It heals, and falls below half again.
    boss(s).hp = boss(s).maxHp;
    run(s, 5);
    boss(s).hp = boss(s).maxHp / 2;
    run(s, 5);
    expect(s.coming).toEqual([]);
  });

  it('attacks at once: every kind comes closer or shoots', () => {
    rooms('wave-boss', 1000, [COVER]);
    const s = solo('hard', at(960, 1000));
    run(s);
    boss(s).hp = 500;
    run(s, 62);
    const before = new Map([...s.enemies, ...s.shooters].map((e) => [e.id, distance(e, member(s, 0))]));
    let shot = false;
    let aimed = false;
    for (let t = 0; t < 200; t++) {
      run(s);
      shot ||= s.shooterShots.length > 0;
      aimed ||= s.shooters.some((e) => e.kind === 'sentry' && e.attack);
    }
    expect([shot, aimed]).toEqual([true, true]);
    const closer = s.enemies.filter((e) => distance(e, member(s, 0)) < before.get(e.id)!).length;
    expect(closer).toBe(s.enemies.length);
  });

  it('does not come on Easy, nor for a plain boss', () => {
    for (const [d, kind] of [['easy', 'laser-boss'], ['hard', 'boss']] as const) {
      rooms(kind, 100);
      const s = solo(d, at(900, 1000));
      run(s, 5);
      boss(s).hp = 20;
      run(s, 5);
      expect(s.coming).toEqual([]);
    }
  });

  it('is gone when the fight starts over, and then comes again', () => {
    rooms('laser-boss');
    const s = createAdventure(1, undefined, 'group', 'medium');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    s.players.forEach((m) => (m.invulnerableTicks = 1e6));
    put(s, 0, at(300, 1000));
    put(s, 1, at(200, 500, 'hall'));
    run(s);
    boss(s).hp = 500;
    run(s, 70);
    expect(s.enemies.length + s.shooters.length).toBe(20);
    Object.assign(member(s, 0), { lives: 1, invulnerableTicks: 0, shielded: false });
    s.shooterShots.push({ x: member(s, 0).x - 4, y: member(s, 0).y, vx: 200, vy: 0 });
    run(s, 2);
    expect(member(s, 0).out).toBe(true);
    expect([s.enemies.length, s.shooters.length, s.coming.length, boss(s).hp]).toEqual([0, 0, 0, 1000]);
    put(s, 1, at(300, 1000));
    run(s, 5);
    boss(s).hp = 500;
    run(s);
    expect(s.coming).toHaveLength(20);
  });

  it('leaves no coins, and is gone with the boss', () => {
    rooms('laser-boss');
    const s = solo('hard', at(300, 1000));
    run(s);
    boss(s).hp = 500;
    run(s, 62);
    for (const e of s.enemies.slice(0, 5)) s.bullets.push({ x: e.x, y: e.y, vx: 60, vy: 0, damage: 1, owner: 1 });
    const sentry = s.shooters.find((e) => e.kind === 'sentry')!;
    s.bullets.push({ x: sentry.x, y: sentry.y, vx: 60, vy: 0, damage: 1, owner: 1 });
    run(s);
    expect(s.enemies.length + s.shooters.length).toBeLessThanOrEqual(24);
    expect(s.coins).toEqual([]);
    boss(s).hp = 1;
    hit(s, 9);
    expect([s.bosses.length, s.enemies.length, s.shooters.length, s.coming.length]).toEqual([0, 0, 0, 0]);
    expect(s.coins).toHaveLength(10);
  });

  it('comes only up to 200 in the rooms with players', () => {
    for (const [waiting, comes] of [[140, 40], [170, 29], [199, 0]] as const) {
      rooms('main-boss', undefined, [COVER, enemy('chaser', 500, 300)], [enemy('chaser', 500, 300)]);
      const s = solo('hard', at(300, 1000));
      run(s);
      const one = s.enemies.find((e) => e.x < theWorld()!.rooms[0]!.w)!;
      s.enemies = Array.from({ length: waiting }, () => ({ ...one }));
      boss(s).hp = 15000;
      run(s);
      expect(s.coming).toHaveLength(comes);
    }
  });

  it('200 times: every place is free, and at least 200 from both players', () => {
    rooms('main-boss', undefined, [COVER, wall(500, 300, 20, 500)]);
    const s = createAdventure(1, undefined, 'group', 'hard');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    s.players.forEach((m) => (m.invulnerableTicks = 1e6));
    const places = arenaPlaces(theWorld()!, 0);
    const free = new Set(places.map((p) => `${p.x},${p.y}`));
    for (let k = 0; k < 200; k++) {
      s.players.forEach((_, i) => put(s, i, places[(k * 337 + i * 5003) % places.length]!));
      Object.assign(boss(s), { hp: 15000, maxHp: 30000, crowded: false, awakeTicks: 1, called: true, given: 3 });
      Object.assign(s, { coming: [], enemies: [], shooters: [], shooterShots: [], waves: [] });
      const spots = s.players.map(({ x, y }) => ({ x, y }));
      run(s);
      expect(s.coming).toHaveLength(40);
      for (const c of s.coming) {
        expect(free.has(`${c.x},${c.y}`)).toBe(true);
        for (const p of spots) expect(distance(c as Vec, p)).toBeGreaterThanOrEqual(196);
      }
    }
  });
});

describe('Fewer power-ups on Medium and Hard', () => {
  const count = (s: GameState) => s.dropped.filter((d) => isPowerUp(d.item)).length;
  /** The damage at which each power-up appeared, with hits of 1 until `dealt`, and how many there are after the last hit. */
  const fight = (d: Difficulty, hits: number, heals = 0) => {
    rooms('laser-boss', hits);
    const s = solo(d, at(300, 1000));
    run(s);
    const when: number[] = [];
    for (let dealt = 1; dealt < hits + heals; dealt++) {
      const before = count(s);
      Object.assign(boss(s), { dealt, hp: Math.max(hits * 0.6, 2), awakeTicks: 1 });
      run(s);
      for (let i = before; i < count(s); i++) when.push(dealt);
    }
    boss(s).hp = 1;
    hit(s, 1);
    expect(s.bosses).toHaveLength(0);
    return { when, total: count(s) };
  };

  it('on Medium 6, one for each sixth of the health, and on Hard 3', () => {
    expect(fight('medium', 1000)).toEqual({ when: [167, 334, 500, 667, 834], total: 6 });
    expect(fight('hard', 1000)).toEqual({ when: [334, 667], total: 3 });
  });

  it('no more when the boss has healed', () => {
    expect(fight('hard', 700, 200)).toEqual({ when: [234, 467, 700], total: 3 });
    expect(fight('medium', 600, 300).total).toBe(6);
  });

  it('the missing ones when a strong hit defeats it', () => {
    for (const [d, given, all] of [['hard', 2, 3], ['hard', 0, 3], ['medium', 1, 6]] as const) {
      rooms('laser-boss');
      const s = solo(d, at(300, 1000));
      run(s);
      Object.assign(boss(s), { given, hp: 1, dealt: Math.ceil((given * 1000) / all) });
      hit(s, 50);
      expect(s.bosses).toEqual([]);
      expect(count(s)).toBe(all - given);
    }
  });

  it('on top of what the room has after the fight, and all again when the fight starts over', () => {
    rooms('laser-boss');
    const s = solo('hard', at(300, 1000));
    run(s);
    Object.assign(boss(s), { dealt: 400 });
    run(s);
    expect([count(s), boss(s).given]).toEqual([1, 1]);
    put(s, 0, at(200, 500, 'hall'));
    run(s);
    expect([boss(s).given, boss(s).dealt]).toEqual([0, 0]);
  });
});

it('the lobby says that bosses are stronger on Medium and Hard', () => {
  expect(DIFFICULTY_ORDER.map((d) => /stronger/.test(DIFFICULTIES[d].about))).toEqual([false, true, true]);
});
