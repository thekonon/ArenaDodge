import { afterAll, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { FROST_MARK_TICKS, marked } from './frostEnemies';
import { FROST_RADIUS } from './iceWalls';
import { CIRCLES_APART } from './frostKing';
import { groundAt } from './ground';
import { ROCK_LAVA_TICKS, VOLCANO_EVERY_TICKS } from './heat';
import { packAdventure, unpackAdventure } from './save';
import { enemy, exit, ground, mapProps, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const volcano = (x: number, y: number): TestObject => ({ cls: 'volcano', x, y });
/** `den` (1920 × 1280) is hot, with water at x 200 to 500 and lava at 900 to 1140; `hall`, where the adventure starts, is not. */
function rooms(things: TestObject[] = [], props: Record<string, unknown> = {}): void {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ground('water', 200, 400, 300, 200), ground('lava', 900, 400, 240, 800), ...things], mapProps({ hot: true, ...props })),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterAll(() => useRooms(null));
const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, glide: null, invulnerableTicks: 0 });
const run = (s: GameState, ticks: number, keys: Partial<InputState> = {}, each?: () => void) => {
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
    each?.();
  }
};
/** One player in the den at p. */
const inDen = (p: [number, number], d: Difficulty = 'easy', things: TestObject[] = [], props: Record<string, unknown> = {}): GameState => {
  rooms(things, props);
  const s = createAdventure(3, undefined, 'solo', d);
  put(s, 0, at(...p));
  return s;
};
const heat = (s: GameState, i = 0) => member(s, i).heat;

describe('Heating up', () => {
  it.each([['easy', 50], ['medium', 40], ['hard', 30]] as const)('on %s it takes %i seconds to the most', (d, seconds) => {
    const s = inDen([700, 200], d);
    run(s, (seconds * 60) / 2);
    expect(heat(s)).toBeCloseTo(50, 6);
  });

  it('is gone 3 seconds after leaving at 60', () => {
    const s = inDen([700, 200]);
    Object.assign(put(s, 0, at(150, 150)), { heat: 60 });
    run(s, 1);
    expect(theWorld()!.rooms.find((r) => member(s, 0).x >= r.x && member(s, 0).x <= r.x + r.w)!.id).toBe('hall');
    run(s, 60);
    expect(heat(s)).toBeGreaterThan(35);
    run(s, 121);
    expect(heat(s)).toBe(0);
  });

  it('is everyone\'s own, and the dead have none', () => {
    rooms();
    const s = createAdventure(1, undefined, 'group');
    for (const name of ['Ana', 'Ben', 'Cy']) addMember(s, name);
    put(s, 0, at(300, 500));
    put(s, 1, at(600, 500));
    Object.assign(put(s, 2, at(700, 500)), { out: true, lives: 0 });
    run(s, 300);
    expect([heat(s, 0), heat(s, 2)]).toEqual([0, 0]);
    expect(heat(s, 1)).toBeCloseTo(10);
  });
});

describe('Overheating', () => {
  const hot = (lives: number, more: Partial<Member> = {}, props = {}) => {
    const s = inDen([700, 200], 'easy', props ? [enemy('chaser', 1800, 1200)] : [], props);
    Object.assign(member(s, 0), { lives, fullLives: 3, heat: 99.99, ...more });
    return s;
  };

  it('costs a life, or the shield, and begins from 0 again', () => {
    const s = hot(3);
    run(s, 1);
    expect([member(s, 0).lives, heat(s)]).toEqual([2, 0]);
    const shielded = hot(3, { shielded: true });
    run(shielded, 1);
    expect([member(shielded, 0).lives, member(shielded, 0).shielded, heat(shielded)]).toEqual([3, false, 0]);
  });

  it('stays at 100 while nothing can hurt the player, and costs one life after that', () => {
    const s = hot(3, { invulnerableTicks: 60 });
    run(s, 58);
    expect([member(s, 0).lives, heat(s)]).toEqual([3, 100]);
    run(s, 4);
    expect(member(s, 0).lives).toBe(2);
    expect(heat(s)).toBeLessThan(1);
  });

  it('kills a player alone with 1 life and no heart, but a heart brings them back', () => {
    const s = hot(1);
    run(s, 1);
    expect(member(s, 0).out).toBe(true);
    const saved = hot(1, { items: [powerUpNumber('heart')] });
    run(saved, 1);
    expect([member(saved, 0).lives, member(saved, 0).out, heat(saved)]).toEqual([1, false, 0]);
    run(s, 60);
    expect(s.phase).toBe('lost');
  });

  it('costs nothing in a practice room', () => {
    const s = hot(2, {}, { practice: true });
    run(s, 2);
    expect(member(s, 0).lives).toBe(2);
    expect(heat(s)).toBeLessThan(1);
  });
});

describe('Water and lava', () => {
  it('water cools from 80 to 0 in 2 seconds, and is walked through as usual', () => {
    const s = inDen([210, 500]);
    member(s, 0).heat = 80;
    run(s, 60, { right: true });
    expect(member(s, 0).x).toBeCloseTo(at(450, 500).x);
    expect(heat(s)).toBeCloseTo(30);
    run(s, 60);
    expect(heat(s)).toBe(0);
  });

  it('lava of 240 is crossed with 50 more, unhurt', () => {
    const s = inDen([880, 600]);
    member(s, 0).heat = 20;
    run(s, 70, { right: true });
    expect(member(s, 0).lives).toBe(2);
    expect(heat(s)).toBeGreaterThan(70);
    expect(heat(s)).toBeLessThan(75);
  });

  it('whoever stays on it loses a life after less than 2 seconds, and again', () => {
    const s = inDen([1000, 600]);
    Object.assign(member(s, 0), { lives: 5, fullLives: 5 });
    const lost: number[] = [];
    run(s, 480, {}, () => {
      if (member(s, 0).lives < 5 - lost.length) lost.push(s.runTicks);
    });
    expect(lost[0]).toBeLessThan(120);
    expect(lost.length).toBeGreaterThanOrEqual(3);
  });

  it('a Heat cloak halves it, and Obsidian boots make lava as good as floor', () => {
    const after = (x: number, kinds: ('heat-cloak' | 'obsidian-boots')[]) => {
      const s = inDen([x, 600]);
      member(s, 0).items = kinds.map(powerUpNumber);
      useGear(member(s, 0), kinds.map((k) => `wear:${k}`));
      run(s, 60);
      return heat(s);
    };
    expect(after(700, ['heat-cloak'])).toBeCloseTo(1);
    expect(after(1000, ['heat-cloak'])).toBeCloseTo(26);
    expect(after(1000, ['obsidian-boots'])).toBeCloseTo(2);
    expect(after(1000, ['heat-cloak', 'obsidian-boots'])).toBeCloseTo(1);
  });
});

describe('Volcanoes', () => {
  /** Runs until the circles are marked. */
  const erupt = (s: GameState) => {
    for (let t = 0; t <= VOLCANO_EVERY_TICKS; t++) {
      run(s, 1);
      if (s.frost.some(marked)) return;
    }
    throw new Error('never');
  };

  it('erupt every 6 seconds with a player within 700: a circle under them and two apart from it, then lava for 4 seconds', () => {
    const s = inDen([700, 700], 'easy', [volcano(1400, 700)]);
    member(s, 0).invulnerableTicks = 1e6;
    erupt(s);
    const first = s.runTicks;
    expect(s.frost).toHaveLength(3);
    expect(distance(s.frost[0]!, member(s, 0))).toBe(0);
    for (const a of s.frost) for (const b of s.frost) if (a !== b) expect(distance(a, b)).toBeGreaterThanOrEqual(CIRCLES_APART);
    expect(groundAt(s, member(s, 0))).toBeNull();
    run(s, FROST_MARK_TICKS + 2);
    expect(groundAt(s, member(s, 0))).toBe('lava');
    run(s, ROCK_LAVA_TICKS);
    expect([groundAt(s, member(s, 0)), s.frost]).toEqual([null, []]);
    erupt(s);
    expect(s.runTicks - first).toBe(VOLCANO_EVERY_TICKS);
  });

  it('do nothing for players further away, or dead ones', () => {
    const s = inDen([690, 700], 'easy', [volcano(1400, 700)]);
    member(s, 0).invulnerableTicks = 1e6;
    run(s, 2 * VOLCANO_EVERY_TICKS, {}, () => expect(s.frost).toEqual([]));
  });

  it('hit who stays, and nobody who walks out 0.2 seconds after the mark, in 1000 eruptions', () => {
    const s = inDen([700, 700], 'hard', [volcano(1400, 700), wall(1100, 700, 20, 300), wall(1500, 300, 200, 20)]);
    erupt(s);
    run(s, FROST_MARK_TICKS + 1);
    expect(member(s, 0).lives).toBe(1);
    let random = 1;
    const next = () => (random = (random * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 1000; i++) {
      // To the next eruption at once.
      s.frost = [];
      s.runTicks = VOLCANO_EVERY_TICKS * (i + 1) - 1;
      let p: Vec;
      do p = at(750 + next() * 1100, 100 + next() * 1080);
      while (distance(p, at(1400, 700)) > 690 || [[1100, 700, 20, 300], [1500, 300, 200, 20]].some(([x, y, w, h]) => { const o = at(x!, y!); return p.x > o.x - 120 && p.x < o.x + w! + 120 && p.y > o.y - 120 && p.y < o.y + h! + 120; }));
      Object.assign(put(s, 0, p), { lives: 5, heat: 0 });
      run(s, 1);
      expect(s.frost.length).toBeGreaterThan(0);
      run(s, 12);
      // Straight away, where no other circle is.
      const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
      const way = ways.find(([x, y]) => { const q = { x: p.x + x * 110, y: p.y + y * 110 }; return q.x > at(20, 0).x && q.x < at(1900, 0).x && q.y > 20 && q.y < 1260 && s.frost.slice(1).every((c) => distance(c, q) > FROST_RADIUS); });
      expect(way).toBeDefined();
      run(s, 28, { right: way![0] > 0, left: way![0] < 0, down: way![1] > 0, up: way![1] < 0 });
      run(s, 32);
      expect([i, member(s, 0).lives]).toEqual([i, 5]);
    }
  }, 20_000);

  it('the crater is lava, and water stays water under a rock', () => {
    const s = inDen([700, 200], 'easy', [volcano(1400, 700)]);
    expect([groundAt(s, at(1440, 700)), groundAt(s, at(1460, 700))]).toEqual(['lava', null]);
    s.frost = [{ ...at(300, 500), ticks: FROST_MARK_TICKS + 5, fire: 200 }];
    expect([groundAt(s, at(300, 500)), groundAt(s, at(300, 395)), groundAt(s, at(300, 380))]).toEqual(['water', null, null]);
    s.frost = [{ ...at(300, 380), ticks: FROST_MARK_TICKS + 5, fire: 200 }];
    expect([groundAt(s, at(300, 395)), groundAt(s, at(300, 405))]).toEqual(['lava', 'water']);
  });
});

it('a saved and continued adventure has the same heat and circles', () => {
  const s = inDen([700, 700], 'easy', [volcano(1400, 700)]);
  run(s, 1000, {}, () => void (member(s, 0).lives = 5));
  expect(s.frost.length).toBeGreaterThan(0);
  const other = unpackAdventure(JSON.parse(JSON.stringify(packAdventure(s))))!;
  expect([other.frost, other.players[0]!.heat]).toEqual([s.frost, heat(s)]);
});
