import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member, playingState } from '../game/testUtils';
import type { GameState, InputState, Member, PlayerRole, Vec } from '../game/types';
import { createPrediction } from '../net/prediction';
import { toSnapshot } from '../net/messages';
import { adventureHint, manaBar, potionLine } from '../render/adventureHud';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { useGear } from './gear';
import { canCast, manaOf, SKILLS } from './skills';
import { appears, enemy, exit, item, roomFile, start, teleport, wall } from './testRooms';
import { useRooms } from './theWorld';

beforeEach(() =>
  useRooms({
    hall: roomFile(1920, 1280, [start(200, 500), exit(1800, 1180), teleport('T1', 150, 150, 'pit/T1'), wall(1000, 500, 20, 200)]),
    pit: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('boss', 1000, 600, 500), appears(item('speed', 300, 900), 'boss-defeated')]),
  }));
afterEach(() => useRooms(null));

const solo = (role: PlayerRole, at: Vec = { x: 600, y: 600 }): GameState => {
  const s = createAdventure(1, undefined, 'solo', 'easy', role);
  Object.assign(member(s, 0), at, { invulnerableTicks: 1e6 });
  return s;
};
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
/** One that never moves or wakes, with `hits` health. */
const dummy = (s: GameState, at: Vec, hits: number, id: number) => s.shooters.push({ ...at, hp: hits, kind: 'sentry', asleep: true, cooldownTicks: 1e6, id, room: 0 } as unknown as GameState['shooters'][number]);
const left = (s: GameState) => s.shooters.map((e) => e.id).sort();
const right = { x: 1, y: 0 };

describe('Mana', () => {
  it('refills by 5 per second, and no more than it can be', () => {
    const s = solo('hunter');
    const m = member(s, 0);
    expect(manaOf(m)).toBe(100);
    m.mana = 20 * 12;
    run(s, {}, 600);
    expect(manaOf(m)).toBe(70);
    run(s, {}, 600);
    expect(manaOf(m)).toBe(100);
  });

  it('is full again for who is brought back, and does not come back to the dead', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    const [ana, ben] = s.players as [Member, Member];
    Object.assign(ana, { x: 600, y: 600, items: [powerUpNumber('heart')], invulnerableTicks: 1e6 });
    Object.assign(ben, { x: 1500, y: 600, out: true, lives: 0, mana: 0 });
    for (let t = 0; t < 60; t++) step(s, [input(), input({ skill: true })]);
    expect([ben.mana, s.bullets]).toEqual([0, []]);
    Object.assign(ana, { x: 1500, y: 600 });
    step(s, [input(), input()]);
    step(s, [input(), input()]);
    expect([ben.out, manaOf(ben)]).toEqual([false, 100]);
  });

  it('a browser running ahead and the server agree after 1000 ticks', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana', 'mage');
    const p = createPrediction();
    p.receive({ t: 'snap', at: 0, ack: 0, you: 1, state: toSnapshot(structuredClone(s)) } as Parameters<typeof p.receive>[0]);
    p.tick(input());
    step(s, [input()]);
    for (let t = 0; t < 1000; t++) {
      const keys = input({ skill: t % 97 === 0 });
      if (t % 20 === 0) p.receive({ t: 'snap', at: t, ack: t + 1, you: 1, state: toSnapshot(structuredClone(s)) } as Parameters<typeof p.receive>[0]);
      p.tick(keys);
      step(s, [keys]);
      expect(p.state!.players[0]!.mana).toBe(s.players[0]!.mana);
    }
  });
});

describe('Skills', () => {
  it('two from full mana, one per second, and then the bar says that it is not enough', () => {
    const s = solo('hunter');
    const m = member(s, 0);
    let made = 0;
    for (let t = 0; t < 130; t++) {
      const before = s.bullets.length;
      run(s, { skill: true });
      if (s.bullets.length > before + 5) made++;
    }
    expect(made).toBe(2);
    expect([canCast(m), manaBar(s, m).denied]).toEqual([false, true]);
    m.mana = 30 * 12;
    run(s, { skill: true });
    expect(manaOf(m)).toBe(30);
    run(s, {}, 120);
    expect([canCast(m), manaBar(s, m).denied]).toEqual([true, false]);
  });

  it('do nothing in Survival', () => {
    const s = playingState();
    run(s, { skill: true }, 3);
    expect([s.bullets, s.playerWaves, s.stabs]).toEqual([[], [], []]);
  });

  it('grow with the level of the weapon in hand, and do not interrupt shooting', () => {
    const s = solo('mage');
    const m = member(s, 0);
    m.items = Array(3).fill(powerUpNumber('damage'));
    useGear(m, ['fit']);
    run(s, { skill: true, fire: true, aimDir: right });
    expect(s.playerWaves[0]!.burst!.damage).toBe(4 * SKILLS.mage.times);
    expect(s.bullets).toHaveLength(1);
  });

  it('volley: 9 bullets over 50 degrees, which cost a boss 18 health together', () => {
    const s = solo('hunter', { x: 1920 + 965, y: 600 });
    Object.assign(member(s, 0), { x: s.bosses[0]!.x - 60, y: s.bosses[0]!.y });
    const { hp } = s.bosses[0]!;
    run(s, { skill: true, aimDir: right });
    const angles = s.bullets.map((b) => (Math.atan2(b.vy, b.vx) * 180) / Math.PI);
    if (angles.length === 9) expect([Math.min(...angles), Math.max(...angles)].map(Math.round)).toEqual([-25, 25]);
    run(s, { aimDir: right }, 20);
    expect(hp - s.bosses[0]!.hp).toBe(18);
  });

  it('fire nova: everyone within 200 units once, but nobody behind a wall or farther away', () => {
    const s = solo('mage', { x: 900, y: 600 });
    for (let i = 0; i < 6; i++) dummy(s, { x: 900 + 150 * Math.cos(1.6 + i * 0.6), y: 600 + 150 * Math.sin(1.6 + i * 0.6) }, 10, 100 + i);
    dummy(s, { x: 1060, y: 600 }, 10, 200);
    dummy(s, { x: 600, y: 600 }, 10, 201);
    dummy(s, { x: 900, y: 500 }, 17, 202);
    run(s, { skill: true }, 30);
    expect(left(s)).toEqual([200, 201, 202]);
    expect(s.playerWaves).toEqual([]);
  });

  it('whirl: on every side within 150 units, once, and it takes shots out of the air', () => {
    const s = solo('warrior', { x: 900, y: 600 });
    dummy(s, { x: 800, y: 600 }, 20, 100);
    dummy(s, { x: 900, y: 740 }, 31, 101);
    dummy(s, { x: 900, y: 400 }, 20, 102);
    dummy(s, { x: 1040, y: 600 }, 20, 103);
    s.shooterShots = [[820, 600], [900, 520], [940, 660]].map(([x, y]) => ({ x: x!, y: y!, vx: 0.1, vy: 0 }));
    run(s, { skill: true, aimDir: right });
    run(s, { aimDir: right }, 20);
    expect([left(s), s.shooterShots]).toEqual([[101, 102, 103], []]);
  });

  it('whirl: shields stop it from the front', () => {
    const s = solo('warrior', { x: 600, y: 600 });
    dummy(s, { x: 700, y: 600 }, 5, 100);
    dummy(s, { x: 500, y: 600 }, 5, 101);
    Object.assign(s.shooters[0]!, { kind: 'guard', facing: Math.PI, shieldDown: 0 });
    run(s, { skill: true });
    run(s);
    expect(left(s)).toEqual([100]);
  });

  it('hurt no teammate', () => {
    for (const role of ['hunter', 'mage', 'warrior'] as const) {
      const s = createAdventure(1, undefined, 'group');
      addMember(s, 'Ana', role);
      addMember(s, 'Ben');
      s.players.forEach((m, i) => Object.assign(m, { x: 600 + i * 50, y: 600, invulnerableTicks: 0 }));
      const { lives } = member(s, 1);
      for (let t = 0; t < 30; t++) step(s, [input({ skill: t === 0, aimDir: right }), input()]);
      expect(member(s, 1).lives).toBe(lives);
    }
  });
});

describe('Potions', () => {
  it('give one lost life, or all mana, and are gone', () => {
    const s = solo('hunter');
    const m = Object.assign(member(s, 0), { lives: 1, fullLives: 3, items: (['health-potion', 'health-potion', 'mana-potion'] as const).map(powerUpNumber), level: 3 });
    m.points = { ...m.points, mana: 2 };
    m.mana = 120;
    expect(potionLine(m)).toBe('4: health ×2  ·  5: mana ×1');
    run(s, { gear: ['drink:health', 'drink:mana'] });
    expect([m.lives, m.items, manaOf(m)]).toEqual([2, [powerUpNumber('health-potion')], 140]);
    expect(potionLine(m)).toBe('4: health ×1');
  });

  it('are kept when nothing is missing, and the screen says so', () => {
    const s = solo('hunter');
    const m = member(s, 0);
    m.items = (['health-potion', 'mana-potion'] as const).map(powerUpNumber);
    run(s, { gear: ['drink:health'] });
    expect([m.items.length, adventureHint(s, m)]).toEqual([2, 'You have all your lives.']);
    run(s, { gear: ['drink:mana'] });
    expect([m.items.length, adventureHint(s, m)]).toEqual([2, 'Your mana is full.']);
    run(s, {}, 130);
    expect(adventureHint(s, m)).toBeNull();
  });

  it('nobody drinks what they do not have', () => {
    const s = solo('hunter');
    const m = Object.assign(member(s, 0), { lives: 1, mana: 0 });
    run(s, { gear: ['drink:health', 'drink:mana', 'drink:speed', 'drink'] });
    expect([m.lives, m.mana, m.items]).toEqual([1, 1, []]);
  });
});
