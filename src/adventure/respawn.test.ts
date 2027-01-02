import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LIFE_INVULNERABLE_TICKS, SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember } from '../game/group';
import { createInitialState } from '../game/state';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { countOf, hasKey, powerUpNumber } from './carried';
import { gainExtraLife } from './lives';
import { respawn } from './respawn';
import { enemy, exit, inWave, item, roomFile, start, teleport, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

beforeEach(() => {
  useRooms({
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1'), teleport('T2', 400, 150, 'pit/T1'), item('key', 700, 100, 'Laser key')]),
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), wall(700, 500, 100, 100), enemy('laser-boss', 1400, 640, 1000)]),
    pit: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T2'), inWave(enemy('chaser', 500, 1100), 1), ...[600, 800].map((x) => inWave(enemy('shooter', x, 1100, 2), 2))]),
  });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, invulnerableTicks: 1e6 });
const run = (s: GameState, ticks = 1, keys = {}) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map(() => input(keys)));
};
/** An enemy's shot takes their last life. */
const kill = (s: GameState, i: number) => {
  const m = member(s, i);
  Object.assign(m, { lives: 1, invulnerableTicks: 0, shielded: false });
  s.shooterShots = [...s.shooterShots, { x: m.x, y: m.y, vx: 1, vy: 0 }];
  run(s);
  expect([m.out, m.lives]).toEqual([true, 0]);
};
const solo = () => createAdventure(1);
const pair = () => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of ['Ana', 'Ben']) addMember(s, n);
  s.players.forEach((m) => (m.invulnerableTicks = 1e6));
  return s;
};

describe('Respawning a player', () => {
  it('brings a dead teammate back where they died, with 2 lives, and nobody else changes', () => {
    const s = pair();
    put(s, 1, at(500, 400));
    member(s, 0).items = [powerUpNumber('heart')];
    kill(s, 1);
    run(s, 300);
    const ana = structuredClone(member(s, 0));
    expect(respawn(s, member(s, 1), 'Ben')).toBe(`Ben is back in hall (${theWorld()!.rooms.find((r) => r.id === 'hall')!.title}) with 2 lives.`);
    expect(member(s, 0)).toEqual(ana);
    expect(member(s, 1)).toMatchObject({ ...at(500, 400), lives: 2, fullLives: 2, out: false, outTick: null, invulnerableTicks: LIFE_INVULNERABLE_TICKS });
    run(s, 10, { right: true });
    expect(member(s, 1).x).toBeGreaterThan(at(500, 0).x);
  });

  it('gives back extra lives, and keeps buffs and powers', () => {
    const s = pair();
    const ben = put(s, 1, at(500, 400));
    for (let i = 0; i < 3; i++) gainExtraLife(ben);
    ben.items = [powerUpNumber('speed'), powerUpNumber('piercing')];
    kill(s, 1);
    respawn(s, ben, 'Ben');
    expect([ben.lives, countOf(ben, 'speed'), countOf(ben, 'piercing')]).toEqual([5, 1, 1]);
  });

  it('they have all their things, and their hearts lie beside them', () => {
    const s = pair();
    const ben = put(s, 1, at(500, 400));
    const key = theWorld()!.items.findIndex((i) => i.kind === 'key');
    ben.items = [key, powerUpNumber('heart')];
    s.taken = [key];
    ben.purse = 40;
    kill(s, 1);
    expect([ben.items, ben.purse]).toEqual([[key], 40]);
    respawn(s, ben, 'Ben');
    run(s, 1);
    expect([hasKey(ben, 'Laser key'), ben.purse, countOf(ben, 'heart')]).toEqual([true, 40, 1]);
  });

  it('is safe for 2 seconds in an arena, where the boss goes on', () => {
    const s = pair();
    put(s, 0, at(200, 900, 'den'));
    const ben = put(s, 1, at(300, 300, 'den'));
    run(s);
    s.bosses[0]!.hp = 300;
    kill(s, 1);
    respawn(s, ben, 'Ben');
    for (let t = 0; t < LIFE_INVULNERABLE_TICKS - 1; t++) {
      s.shooterShots = [{ x: ben.x, y: ben.y, vx: 1, vy: 0 }];
      run(s);
    }
    expect([ben.lives, s.bosses[0]!.hp]).toEqual([2, 300]);
  });
});

describe('Rescuing a lost adventure', () => {
  it('goes on for a whole group, and the other one stays dead', () => {
    const s = pair();
    kill(s, 1);
    kill(s, 0);
    expect(s.phase).toBe('lost');
    expect(respawn(s, member(s, 0), 'Ana')).toMatch(/^Ana is back in hall .* with 2 lives\. The adventure goes on\.$/);
    run(s, 10);
    expect([s.phase, s.players.map((m) => m.out)]).toEqual(['playing', [false, true]]);
    respawn(s, member(s, 1), 'Ben');
    expect(s.players.map((m) => m.lives)).toEqual([2, 2]);
  });

  it('keeps the boss, the time and everything else as they were, also a minute later', () => {
    const s = solo();
    put(s, 0, at(300, 300, 'den'));
    run(s, 60);
    s.bosses[0]!.hp = 300;
    s.runTicks = 12.5 * 3600;
    kill(s, 0);
    expect(s.phase).toBe('lost');
    const was = structuredClone(s);
    run(s, 3600);
    expect(respawn(s, member(s, 0))).toMatch(/^You are back in den .* with 2 lives\. The adventure goes on\.$/);
    expect({ ...s, players: [], shopTicks: 0 }).toEqual({ ...was, phase: 'playing', players: [], shopTicks: 0 });
    run(s);
    expect([s.bosses[0]!.hp, s.runTicks]).toEqual([300, was.runTicks + 1]);
  });

  it('keeps the wave of a fight and its enemies, while it starts over if a teammate elsewhere is alive', () => {
    for (const s of [solo(), pair()]) {
      put(s, 0, at(1700, 200, 'pit'));
      run(s, 90);
      s.enemies = [];
      run(s, 90);
      s.shooters.pop();
      run(s);
      expect([s.fights[0]?.wave, s.shooters.length]).toEqual([2, 1]);
      kill(s, 0);
      if (s.mode === 'group') {
        expect([s.phase, s.fights, s.shooters]).toEqual(['playing', [], []]);
        continue;
      }
      expect(s.phase).toBe('lost');
      respawn(s, member(s, 0));
      run(s, 5);
      expect([s.fights[0]?.wave, s.shooters.length, s.coming]).toEqual([2, 1, []]);
    }
  });

  it('can be lost and rescued again', () => {
    const s = solo();
    for (let k = 0; k < 3; k++) {
      kill(s, 0);
      expect(s.phase).toBe('lost');
      respawn(s, member(s, 0));
      expect([s.phase, member(s, 0).lives]).toEqual(['playing', 2]);
    }
  });
});

describe("When a player can't be respawned", () => {
  const unchanged = (s: GameState, answer: RegExp, i = 0) => {
    const was = structuredClone(s);
    expect(respawn(s, member(s, i), 'Ana')).toMatch(answer);
    expect(s).toEqual(was);
  };

  it('says why, and nothing changes', () => {
    unchanged(solo(), /^Ana is alive/);
    const again = solo();
    kill(again, 0);
    run(again, SHOP_INPUT_GUARD_TICKS);
    run(again, 1, { action: true });
    expect(again.phase).toBe('playing');
    unchanged(again, /^Ana is alive/);
    const complete = pair();
    kill(complete, 1);
    put(complete, 0, theWorld()!.exit);
    run(complete);
    expect(complete.phase).toBe('complete');
    unchanged(complete, /complete/, 1);
    const survival = createInitialState(1);
    Object.assign(member(survival, 0), { inRun: true, out: true });
    unchanged(survival, /Survival: only players in an adventure/);
    expect(respawn(solo(), member(solo(), 0))).toMatch(/^You are alive/);
  });
});
