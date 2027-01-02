import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { atClosedTeleport } from './arena';
import { COMING_TICKS, clearedDoorHint, enemiesLeft } from './enemies';
import { fightAt } from './fights';
import { clearedDoor, enemy, exit, inWave, roomFile, start, teleport } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const HALL = 0;
const PIT = 1;
beforeEach(() => {
  useRooms({
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'pit/T1')]),
    // A cleared door on the right that nothing needs.
    pit: roomFile(1920, 1280, [
      teleport('T1', 150, 150, 'hall/T1'), clearedDoor(1700, 0, 20, 1280),
      ...[500, 700, 900].map((x) => inWave(enemy('chaser', x, 1100), 1)), ...[600, 800].map((x) => inWave(enemy('shooter', x, 900, 2), 2)),
    ]),
  });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const at = (x: number, y: number, room = PIT): Vec => ({ x: theWorld()!.rooms[room]!.x + x, y });
const roomOf = (p: Vec) => theWorld()!.rooms.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w);
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const safe = (s: GameState) => s.players.forEach((m) => (m.invulnerableTicks = 1e6));
const alive = (s: GameState) => s.enemies.length + s.shooters.length;
const defeat = (s: GameState) => Object.assign(s, { enemies: [], shooters: [] });
const inPit = (p = at(1500, 200)) => {
  const s = createAdventure(1);
  put(s, 0, p);
  safe(s);
  return s;
};
const group = (): GameState => {
  const s = createAdventure(3, undefined, 'group');
  for (const n of ['Ana', 'Ben']) addMember(s, n);
  safe(s);
  put(s, 0, at(1500, 200));
  put(s, 1, at(200, 500, HALL));
  return s;
};

describe('Waves of a fight', () => {
  it('begin when someone comes: marks for 1 second, then enemies that are awake', () => {
    const s = createAdventure(1);
    run(s, {}, 100);
    expect([s.fights, s.coming, alive(s)]).toEqual([[], [], 0]);
    put(s, 0, at(1500, 200));
    safe(s);
    run(s);
    expect(s.fights).toEqual([{ room: PIT, wave: 1 }]);
    expect(s.coming).toHaveLength(3);
    run(s, {}, COMING_TICKS - 1);
    expect(alive(s)).toBe(0);
    run(s);
    expect([s.coming.length, s.enemies.length]).toEqual([0, 3]);
    expect(s.enemies.every((e) => e.awake)).toBe(true);
    const before = s.enemies.map((e) => distance(e, member(s, 0)));
    run(s, {}, 30);
    s.enemies.forEach((e, i) => expect(distance(e, member(s, 0))).toBeLessThan(before[i]!));
  });

  it('the next one waits for the last enemy, and is then marked at once', () => {
    const s = inPit();
    run(s, {}, COMING_TICKS + 1);
    s.enemies = [Object.assign(s.enemies[0]!, at(200, 1200))];
    for (let t = 0; t < 600; t++) {
      Object.assign(s.enemies[0]!, at(200, 1200));
      run(s);
    }
    expect([s.fights[0]!.wave, s.coming.length, alive(s)]).toEqual([1, 0, 1]);
    defeat(s);
    run(s);
    expect([s.fights[0]!.wave, s.coming.length]).toEqual([2, 2]);
    expect(fightAt(s, at(100, 100))).toEqual({ wave: 2, waves: 2, left: 2 });
    expect(fightAt(s, at(100, 100, HALL))).toBeNull();
    run(s, {}, COMING_TICKS);
    expect(s.shooters.map((e) => e.hp)).toEqual([2, 2]);
  });

  it('counts an enemy that touched someone as defeated', () => {
    const s = inPit();
    member(s, 0).lives = 9;
    run(s, {}, COMING_TICKS + 1);
    s.enemies = [Object.assign(s.enemies[0]!, at(1500, 200))];
    member(s, 0).invulnerableTicks = 0;
    run(s, {}, 2);
    expect([s.fights[0]!.wave, s.coming.length, member(s, 0).lives]).toEqual([2, 2, 8]);
  });
});

describe('Fight rooms', () => {
  it('keep a player in until the last wave is defeated, also between waves, and stay won', () => {
    const s = inPit(at(250, 150));
    const flee = () => {
      put(s, 0, at(250, 150));
      run(s, { left: true }, 20);
      return roomOf(member(s, 0));
    };
    expect(flee()).toBe(PIT);
    expect(atClosedTeleport(s, member(s, 0))).toBe(true);
    defeat(s);
    s.coming = [];
    run(s);
    expect(s.fights[0]!.wave).toBe(2);
    expect(flee()).toBe(PIT);
    s.coming = [];
    defeat(s);
    run(s);
    expect([s.beaten, s.fights]).toEqual([[PIT], []]);
    expect(flee()).toBe(HALL);
    run(s, {}, 300);
    put(s, 0, at(1500, 200));
    run(s, {}, 120);
    expect([s.fights, s.coming, alive(s)]).toEqual([[], [], 0]);
  });

  it('let a teammate in, who then can\'t leave either', () => {
    const s = group();
    put(s, 1, at(150, 200, HALL));
    const ben = (keys: Partial<InputState>, ticks: number) => {
      for (let t = 0; t < ticks; t++) step(s, [input(), input(keys)]);
    };
    ben({ up: true }, 15);
    expect(roomOf(member(s, 1))).toBe(PIT);
    put(s, 1, at(150, 150));
    ben({ right: true }, 20);
    ben({ left: true }, 20);
    expect(distance(member(s, 1), at(150, 150))).toBeLessThan(5);
  });
});

describe('A fight starts over', () => {
  it('when nobody alive is left in it: enemies gone, coins and body stay, and the first wave comes again', () => {
    const s = group();
    run(s, {}, COMING_TICKS + 1);
    defeat(s);
    run(s, {}, COMING_TICKS + 5);
    expect(s.shooters).toHaveLength(2);
    Object.assign(member(s, 0), { purse: 70, lives: 1, invulnerableTicks: 0 });
    const p = { x: member(s, 0).x, y: member(s, 0).y };
    const left = { x: 300, y: 600, value: 5 };
    s.coins = [left];
    s.shooterShots = [];
    s.enemies.push({ ...p, tier: 1, awake: true, id: 1 } as GameState['enemies'][number]);
    run(s, {}, 2);
    expect(member(s, 0).out).toBe(true);
    expect([s.fights, s.coming, alive(s)]).toEqual([[], [], 0]);
    run(s, {}, 600);
    expect([s.fights, alive(s), s.coins]).toEqual([[], 0, [left]]);
    put(s, 1, at(300, 200));
    run(s);
    expect(s.fights).toEqual([{ room: PIT, wave: 1 }]);
    expect(s.coming).toHaveLength(3);
    expect(member(s, 0)).toMatchObject({ ...p, out: true, purse: 70 });
  });

  it('is new after the adventure is lost and starts again', () => {
    const s = inPit();
    s.beaten = [PIT];
    run(s);
    Object.assign(member(s, 0), { lives: 1, invulnerableTicks: 0 });
    s.enemies.push({ x: member(s, 0).x, y: member(s, 0).y, tier: 1, awake: true, id: 0 } as GameState['enemies'][number]);
    run(s, {}, 2);
    expect(s.phase).toBe('lost');
    s.shopTicks = 1000;
    run(s, { action: true });
    expect([s.phase, s.beaten, s.fights]).toEqual(['playing', [], []]);
  });
});

describe('Cleared door in a fight room', () => {
  it('stays closed between waves, says how many are left with those to come, and opens after the last', () => {
    const s = inPit(at(1680, 200));
    expect(enemiesLeft(s, PIT)).toBe(5);
    run(s, {}, COMING_TICKS + 1);
    expect(enemiesLeft(s, PIT)).toBe(5);
    s.enemies = [];
    expect(clearedDoorHint(s, member(s, 0))).toBe(2);
    run(s);
    expect([s.opened, clearedDoorHint(s, member(s, 0))]).toEqual([[], 2]);
    s.coming = [];
    run(s);
    expect(s.beaten).toEqual([PIT]);
    expect(s.opened).toHaveLength(1);
  });
});
