import { afterEach, describe, expect, it } from 'vitest';
import { BOSS_RADIUS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, PlacedFoe, Vec } from '../game/types';
import { createAdventure, startAdventure } from './adventure';
import { atClosedTeleport, isClosed } from './arena';
import { DIFFICULTIES, DIFFICULTY_ORDER, parseDifficulty } from './difficulty';
import { clearedDoorHint, COMING_TICKS } from './enemies';
import { dropAtBody } from './items';
import { coinsOf, leaveCoins } from './shop';
import { clearedDoor, enemy, exit, inWave, item, roomFile, start, teleport } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterEach(() => useRooms(null));

/** hall (start, a monster door) - pit (fight room with a monster door) - arena (a laser boss and a monster door). */
function rooms(): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'pit/T2'), enemy('laser-boss', 1200, 640), clearedDoor(1700, 0, 20, 1280)]),
    hall: roomFile(1920, 640, [start(200, 500), exit(1000, 500), teleport('T1', 150, 150, 'pit/T1'), enemy('chaser', 1300, 300), enemy('chaser', 1300, 500, 2), item('heart', 600, 500), clearedDoor(1600, 0, 20, 640)]),
    pit: roomFile(1920, 1280, [
      teleport('T1', 150, 150, 'hall/T1'), teleport('T2', 500, 150, 'arena/T1'), clearedDoor(1700, 0, 20, 1280),
      ...[500, 700].map((x) => inWave(enemy('chaser', x, 1100), 1)), inWave(enemy('shooter', 600, 900), 2),
    ]),
  });
  expect(worldMistakes()).toEqual([]);
}
const index = (id: string) => theWorld()!.rooms.findIndex((r) => r.id === id);
const at = (id: string, x: number, y: number): Vec => ({ x: theWorld()!.rooms[index(id)]!.x + x, y });
const where = (p: Vec) => theWorld()!.rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w)?.id;
const put = (s: GameState, p: Vec, i = 0): Member => Object.assign(member(s, i), p, { arrivedOn: null, invulnerableTicks: 1e6 });
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const solo = (difficulty: Difficulty) => {
  const s = createAdventure(1, undefined, 'solo', difficulty);
  member(s, 0).invulnerableTicks = 1e6;
  return s;
};
const doorOf = (id: string) => theWorld()!.gates.findIndex((g) => g.room === index(id));
const total = (s: GameState) => s.coins.reduce((n, c) => n + c.value, 0);
/** As if a player's bullet had defeated everyone there. */
const defeatAll = (s: GameState, id: string) => {
  const there = [...s.enemies, ...s.shooters].filter((e) => where(e) === id);
  s.enemies = s.enemies.filter((e) => !there.includes(e));
  s.shooters = s.shooters.filter((e) => !there.includes(e));
  leaveCoins(s, there as (Vec & PlacedFoe)[]);
};

describe('The three difficulties', () => {
  it('are a table, and anything unknown is Easy', () => {
    expect(DIFFICULTY_ORDER.map((d) => [DIFFICULTIES[d].name, DIFFICULTIES[d].bossesHeal, DIFFICULTIES[d].halfCoins, DIFFICULTIES[d].openRooms])).toEqual([
      ['Easy', false, false, false], ['Medium', true, true, false], ['Hard', true, true, true],
    ]);
    for (const d of DIFFICULTY_ORDER) expect(parseDifficulty(d)).toBe(d);
    for (const raw of [undefined, null, '', 'Hard', '__proto__', 'toString', 2, {}, ['hard']]) expect(parseDifficulty(raw)).toBe('easy');
  });

  it('stay when the adventure starts again, which forgets the notes about coins', () => {
    rooms();
    for (const d of DIFFICULTY_ORDER) {
      const s = solo(d);
      Object.assign(s, { roundedUp: true, paid: [3] });
      startAdventure(s);
      expect([s.difficulty, s.roundedUp, s.paid]).toEqual([d, false, []]);
    }
    expect(createAdventure(1).difficulty).toBe('easy');
  });

  it("also decide whether the game's own main boss heals", () => {
    for (const d of DIFFICULTY_ORDER) {
      const s = solo(d);
      const throne = theWorld()!.rooms.find((r) => r.id === 'throne')!;
      put(s, { x: throne.x + 100, y: throne.y + throne.h / 2 });
      run(s);
      const boss = s.bosses.find((b) => where(b) === 'throne')!;
      boss.hp = 15000;
      run(s, 600);
      expect(boss.hp).toBe(d === 'easy' ? 15000 : 15050);
    }
  });
});

describe('Fewer coins on Medium and Hard', () => {
  it.each(['medium', 'hard'] as const)('on %s half, odd ones in turn 3 and 2, and 250 for 100 chasers', (d) => {
    rooms();
    const s = solo(d);
    const [one, two] = s.enemies as (Vec & PlacedFoe)[];
    s.enemies = [];
    leaveCoins(s, [one!]);
    leaveCoins(s, [one!]);
    leaveCoins(s, [two!]);
    expect(s.coins.map((c) => c.value)).toEqual([3, 2, 5]);
    for (let i = 0; i < 98; i++) leaveCoins(s, [one!]);
    expect(total(s)).toBe(255);
  });

  it('a boss leaves 100 in as many piles as on Easy', () => {
    rooms();
    for (const [d, sum] of [['easy', 200], ['medium', 100], ['hard', 100]] as const) {
      const s = solo(d);
      put(s, at('arena', 200, 1000));
      run(s);
      const boss = s.bosses[0]!;
      boss.hp = 1;
      s.bullets.push({ x: boss.x - BOSS_RADIUS - 8, y: boss.y, vx: 600, vy: 0, damage: 1, owner: 1 });
      run(s);
      expect([s.bosses.length, s.coins.length, total(s)]).toEqual([0, 10, sum]);
    }
  });

  it("never halves a player's purse", () => {
    rooms();
    const s = createAdventure(1, undefined, 'group', 'medium');
    for (const n of ['Ana', 'Ben']) addMember(s, n);
    member(s, 1).purse = 81;
    Object.assign(member(s, 1), { lives: 0, out: true });
    dropAtBody(s, member(s, 1));
    removeMember(s, member(s, 1).slot);
    expect(total(s)).toBe(81);
  });

  it('leaves exactly half of all coins in the first two levels of each kingdom', () => {
    const world = theWorld()!;
    for (const name of ['laser', 'blast', 'grass']) {
      const s = solo('medium');
      const there = world.enemies.flatMap((e, id) => ([`${name}-1`, `${name}-2`].includes(world.rooms[e.room]!.id) ? [{ x: e.x, y: e.y, id }] : []));
      s.enemies = [];
      s.shooters = [];
      leaveCoins(s, there as (Vec & PlacedFoe)[]);
      const all = there.reduce((n, e) => n + coinsOf(world.enemies[e.id]!), 0);
      expect(Math.abs(total(s) - all / 2)).toBeLessThanOrEqual(0.5);
    }
  });
});

describe('Skipping fights on Hard', () => {
  it('walks through a fight room during its first wave, and the fight starts over', () => {
    for (const d of DIFFICULTY_ORDER) {
      rooms();
      const s = solo(d);
      put(s, at('pit', 300, 150));
      run(s, COMING_TICKS + 5);
      expect([s.fights, s.enemies.filter((e) => where(e) === 'pit').length]).toEqual([[{ room: index('pit'), wave: 1 }], 2]);
      put(s, at('pit', 450, 150));
      expect(atClosedTeleport(s, put(s, at('pit', 460, 150)))).toBe(d !== 'hard');
      run(s, 30, { right: true });
      expect(where(member(s, 0))).toBe(d === 'hard' ? 'arena' : 'pit');
      if (d !== 'hard') continue;
      run(s);
      expect([s.fights, s.beaten, s.enemies.some((e) => where(e) === 'pit')]).toEqual([[], [], false]);
      put(s, at('pit', 300, 150));
      run(s, 2);
      expect(s.fights).toEqual([{ room: index('pit'), wave: 1 }]);
    }
  });

  it('opens monster doors at once, but not in an arena', () => {
    rooms();
    const s = solo('hard');
    run(s);
    expect([...s.opened].sort()).toEqual([doorOf('hall'), doorOf('pit')].sort());
    expect(s.enemies).toHaveLength(2);
    expect(clearedDoorHint(s, put(s, at('hall', 1580, 300)))).toBeNull();
    for (const d of ['easy', 'medium'] as const) {
      const closed = solo(d);
      run(closed);
      expect(closed.opened).toEqual([]);
      expect(clearedDoorHint(closed, put(closed, at('hall', 1580, 300)))).toBe(2);
    }
  });

  it('keeps players in an arena until its boss is defeated, which also opens its door', () => {
    rooms();
    const s = solo('hard');
    put(s, at('arena', 250, 150));
    run(s, 30, { left: true });
    expect([where(member(s, 0)), atClosedTeleport(s, member(s, 0))]).toEqual(['arena', true]);
    s.beaten = [index('arena')];
    s.bosses = [];
    put(s, at('arena', 250, 150));
    run(s, 40, { left: true });
    expect(where(member(s, 0))).toBe('pit');
    expect(s.opened).toContain(doorOf('arena'));
  });

  it("in the game's own world opens all fight rooms and the monster door of grass-3, beside the gates that are open anyway, and no arena or door with a key", () => {
    const s = solo('hard');
    run(s);
    const world = theWorld()!;
    const closed = new Set(world.teleports.filter((t) => isClosed(s, t)).map((t) => where(t)));
    expect([...closed].sort()).toEqual(['blast-arena', 'grass-arena', 'ice-arena', 'laser-arena', 'lava-arena', 'start', 'throne']);
    expect(s.opened.map((g) => world.rooms[world.gates[g]!.room]!.id)).toEqual(['fort-6', 'laser-3', 'grass-3']);
    const easy = solo('easy');
    expect(new Set(world.teleports.filter((t) => isClosed(easy, t)).map((t) => where(t))).size).toBe(19);
  });

  it.each(['laser', 'blast', 'grass'])('walks from level 1 of the %s kingdom to its boss without winning a fight', (name) => {
    const s = solo('hard');
    const pad = (key: string) => theWorld()!.teleports.find((t) => t.key === key)!;
    for (const n of [1, 2, 3, 4]) {
      // Beside the way on, then onto it.
      const to = pad(`${name}-${n}/T2`);
      put(s, { x: to.x, y: to.y });
      run(s);
    }
    expect(where(member(s, 0))).toBe(`${name}-arena`);
    expect(s.beaten).toEqual([]);
  });
});

describe('Coins of a fight room only once on Hard', () => {
  const firstWave = (s: GameState) => {
    put(s, at('pit', 300, 150));
    run(s, COMING_TICKS + 2);
    defeatAll(s, 'pit');
  };

  it('none for a wave that has paid, but for the next one', () => {
    rooms();
    const s = solo('hard');
    firstWave(s);
    expect(total(s)).toBe(5);
    put(s, at('hall', 200, 500));
    run(s, 2);
    firstWave(s);
    expect(total(s)).toBe(5);
    run(s, COMING_TICKS + 2);
    expect(s.fights[0]!.wave).toBe(2);
    defeatAll(s, 'pit');
    expect(total(s)).toBe(10);
    startAdventure(s);
    firstWave(s);
    expect(total(s)).toBe(5);
  });

  it('pays again on Easy and Medium, when a fight started over there', () => {
    rooms();
    for (const [d, sum] of [['easy', 20], ['medium', 10]] as const) {
      const s = solo(d);
      firstWave(s);
      put(s, at('hall', 200, 500));
      run(s, 2);
      firstWave(s);
      expect(total(s)).toBe(sum);
    }
  });
});
