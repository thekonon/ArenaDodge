import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import { createAdventure } from './adventure';
import { fireRateFactor, powerUpNumber, walkFactor } from './carried';
import { useGear } from './gear';
import { levelPrice, MAX_LEVEL, noPoints, pointsLeft, STATS } from './levels';
import { manaOf, maxMana } from './skills';
import { exit, roomFile, shop, start } from './testRooms';
import { useRooms } from './theWorld';

beforeEach(() => useRooms({ hall: roomFile(1920, 1280, [start(200, 500), exit(1800, 1180), shop(900, 1000)]) }));
afterEach(() => useRooms(null));

describe('Character level', () => {
  it('costs 50 first and 25 more each time, 3375 for all 15, and ends at 16', () => {
    const s = createAdventure(1);
    const m = Object.assign(member(s, 0), { x: 900, y: 1000, purse: 130 });
    step(s, input({ buy1: true }));
    expect([m.level, m.purse, pointsLeft(m), levelPrice(m)]).toEqual([2, 80, 1, 75]);
    Object.assign(m, { level: 1, purse: 3375 });
    for (let i = 0; i < 20; i++) step(s, input({ buy1: true }));
    expect([m.level, m.purse, pointsLeft(m), levelPrice(m)]).toEqual([MAX_LEVEL, 0, 15, null]);
  });
});

describe('Skill points', () => {
  const hero = (level: number) => Object.assign(member(createAdventure(1), 0), { level });

  it('each takes 5 at most, and nobody spends what they don\'t have', () => {
    const m = hero(8);
    useGear(m, Array(9).fill('learn:mana'));
    expect([m.points, pointsLeft(m)]).toEqual([{ ...noPoints(), mana: 5 }, 2]);
    useGear(m, ['learn:luck', 'learn', 'learn:constructor', 'learn:speed', 'learn:attacks', 'learn:lives']);
    expect([m.points, pointsLeft(m)]).toEqual([{ attacks: 1, speed: 1, mana: 5, lives: 0 }, 0]);
  });

  it('add to buffs beyond the 5 that count: 75% faster, and 90 bullets instead of 60 in 10 seconds', () => {
    const m = hero(MAX_LEVEL);
    expect([walkFactor(m), fireRateFactor(m)]).toEqual([1, 1]);
    useGear(m, STATS.flatMap((s) => Array(5).fill(`learn:${s}`)));
    expect([walkFactor(m), fireRateFactor(m)]).toEqual([1.25, 1.5]);
    m.items = [...Array(5).fill(powerUpNumber('speed')), ...Array(5).fill(powerUpNumber('attack-speed'))];
    expect(walkFactor(m)).toBeCloseTo(1.75);
    expect(fireRateFactor(m)).toBeCloseTo(2.5);

    const shots = (points: number) => {
      const s = createAdventure(1);
      Object.assign(member(s, 0), { level: 6, points: { ...noPoints(), attacks: points } });
      for (let t = 0; t < 600; t++) step(s, input({ fire: true, aimDir: { x: 1, y: 0 } }));
      return member(s, 0).shotsFired;
    };
    expect(Math.abs(shots(0) - 60)).toBeLessThanOrEqual(1);
    expect(Math.abs(shots(5) - 90)).toBeLessThanOrEqual(1);
  });

  it('a life is there at once, and the mana more has to come', () => {
    const s = createAdventure(1);
    const m = Object.assign(member(s, 0), { level: 3, lives: 1, fullLives: 2 });
    step(s, input({ gear: ['learn:lives', 'learn:mana'] }));
    expect([m.lives, m.fullLives, manaOf(m), maxMana(m)]).toEqual([2, 3, 100, 120]);
    for (let t = 0; t < 120; t++) step(s, input());
    expect(manaOf(m)).toBe(110);
  });

  it('stay after dying, and are gone when it starts again', () => {
    const s = createAdventure(1, undefined, 'group');
    const m = Object.assign(addMember(s, 'Ana')!, { level: 5, points: { ...noPoints(), speed: 2 } });
    m.lives = 1;
    m.invulnerableTicks = 0;
    s.shooterShots = [{ x: m.x, y: m.y, vx: 1, vy: 0 }];
    step(s, [input()]);
    expect([s.phase, m.level, pointsLeft(m)]).toEqual(['lost', 5, 2]);
    for (let t = 0; t < 120; t++) step(s, [input()]);
    step(s, [input({ action: true })]);
    const now = member(s, 0);
    expect([s.phase, now.level, now.points]).toEqual(['playing', 1, noPoints()]);
  });
});
