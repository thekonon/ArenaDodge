import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, Vec } from '../game/types';
import { checkpointLine } from '../render/adventureHud';
import { createPickupNotices } from '../render/pickupNotices';
import { shopTapAction } from '../render/shopLayout';
import { createAdventure } from './adventure';
import { countOf, hasKey, powerUpNumber } from './carried';
import { pointsLeft } from './levels';
import { manaOf } from './skills';
import { bossAhead, checkpointOf } from './checkpoints';
import { ARRIVAL_SAFETY_TICKS, gainExtraLife, missingLives } from './lives';
import { sendTo } from './sendTo';
import { respawn } from './respawn';
import { clearedDoor, enemy, exit, inWave, item, mapProps, marked, roomFile, start, teleport, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { buildWorld } from './world';

const pillar = wall(700, 500, 100, 100);
/** A hall with a plain boss's den, two arenas (the first with two ways out) and a fight room. */
const files = (): Record<string, string> => ({
  hall: roomFile(1920, 1280, [start(200, 1000), exit(1700, 1100), teleport('T1', 150, 150, 'laser/T1'), teleport('T2', 400, 150, 'wave/T1'), teleport('T3', 650, 150, 'pit/T1'), teleport('T4', 900, 150, 'den/T1'), teleport('T5', 1200, 150), item('key', 700, 1000, 'Laser key')]),
  laser: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), marked(teleport('T2', 150, 600, 'hall/T5')), pillar, enemy('laser-boss', 1400, 640, 1000)], {}, 'Observatory'),
  wave: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T2'), pillar, enemy('wave-boss', 1400, 640, 1000)], {}, 'Foundry'),
  pit: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T3'), inWave(enemy('chaser', 500, 1100), 1), ...[600, 800].map((x) => inWave(enemy('shooter', x, 1100, 2), 2))]),
  den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T4'), enemy('boss', 1400, 640, 50), enemy('chaser', 1700, 1100), clearedDoor(1000, 0, 20, 300)]),
});
beforeEach(() => {
  useRooms(files());
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, invulnerableTicks: 1e6 });
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map(() => input(keys)));
};
const bossOf = (s: GameState, id: string) => s.bosses.find((b) => b.x >= at(0, 0, id).x && b.x <= at(1920, 0, id).x);
/** The member goes to this boss's room and it falls. */
const defeat = (s: GameState, i: number, id: string) => {
  put(s, i, at(300, 300, id));
  const b = bossOf(s, id)!;
  b.hp = 1;
  s.bullets = [...s.bullets, { x: b.x - 42, y: b.y, vx: 600, vy: 0, damage: 1 }];
  run(s);
  expect(bossOf(s, id)).toBeUndefined();
};
/** An enemy's shot takes the last life of each of these. */
const kill = (s: GameState, ...who: number[]) => {
  for (const i of who) {
    const m = member(s, i);
    Object.assign(m, { lives: 1, invulnerableTicks: 0, shielded: false, shieldTicks: 100 });
    s.shooterShots = [...s.shooterShots, { x: m.x, y: m.y, vx: 1, vy: 0 }];
  }
  run(s);
  for (const i of who) expect(member(s, i).out).toBe(true);
};
const wait = (s: GameState) => run(s, SHOP_INPUT_GUARD_TICKS);
const go = (s: GameState) => (wait(s), run(s, 1, { action: true }));
const solo = (d: Difficulty = 'easy') => createAdventure(1, undefined, 'solo', d);
const group = (...names: string[]) => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  s.players.forEach((m) => (m.invulnerableTicks = 1e6));
  return s;
};
const where = (m: Vec) => ({ x: m.x, y: m.y });
const keyItem = () => theWorld()!.items.findIndex((i) => i.kind === 'key');

describe('Checkpoint in a room file', () => {
  const mistakes = (change: (f: Record<string, string>) => void) => {
    const f = files();
    change(f);
    return buildWorld(f).mistakes;
  };
  const arena = (...pads: Parameters<typeof roomFile>[2]) => roomFile(1920, 1280, [...pads, pillar, enemy('laser-boss', 1400, 640, 1000)]);

  it('is where the marked teleport leads, or the first one that leads out', () => {
    expect(theWorld()!.rooms.map((r) => [r.id, r.checkpoint])).toEqual([['den', null], ['hall', null], ['laser', 'hall/T5'], ['pit', null], ['wave', 'hall/T2']]);
  });

  it('two in one room, one that stays in the room, one in a fight or practice room and nonsense are mistakes', () => {
    expect(mistakes((f) => (f.laser = arena(marked(teleport('T1', 150, 150, 'hall/T1')), marked(teleport('T2', 150, 600, 'hall/T5')))))).toEqual(['laser: only one teleport can have "checkpoint", but 2 do: "T1", "T2".']);
    expect(mistakes((f) => (f.laser = arena(teleport('T1', 150, 150, 'hall/T1'), marked(teleport('T2', 150, 600, 'laser/T1')))))).toEqual(['laser: the teleport "T2" has "checkpoint", but it doesn\'t lead to another room.']);
    expect(mistakes((f) => (f.pit = roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T3')), inWave(enemy('chaser', 500, 1100), 1)])))).toEqual(['pit: the teleport "T1" has "checkpoint", but none in a fight room can.']);
    expect(mistakes((f) => (f.pit = roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T3')), enemy('chaser', 500, 1100)], mapProps({ practice: true }))))).toEqual(['pit: the teleport "T1" has "checkpoint", but none in a practice room can.']);
    expect(mistakes((f) => (f.den = roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T4')), marked(teleport('T2', 150, 500))])))).toEqual(['den: only one teleport can have "checkpoint", but 2 do: "T1", "T2".']);
    expect(mistakes((f) => (f.den = roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T4')), enemy('boss', 1400, 640, 50)])))).toEqual([]);
    expect(mistakes((f) => (f.laser = arena(marked(teleport('T1', 150, 150, 'hall/T1'), 'maybe'))))[0]).toBe('laser: the teleport "T1" has a property that is wrong: "checkpoint" is "maybe", but it must be true or false.');
    expect(mistakes((f) => (f.laser = arena(marked(teleport('T1', 150, 150, 'hall/T1'), false))))).toEqual([]);
  });
});

describe('A checkpoint after each arena', () => {
  it('counts for everyone, wherever they are, and everyone is told for 3 seconds', () => {
    const s = group('Ana', 'Ben');
    const [ana, ben] = [createPickupNotices(), createPickupNotices()];
    const told = () => [ana.update(s, member(s, 0)), ben.update(s, member(s, 1))].map((l) => l.some((n) => n.text === 'Checkpoint reached'));
    put(s, 1, at(600, 600));
    run(s);
    expect(told()).toEqual([false, false]);
    defeat(s, 0, 'laser');
    expect(told()).toEqual([true, true]);
    for (let t = 0; t < 178; t++) run(s), told();
    expect(told()).toEqual([true, true]);
    run(s, 3);
    expect(told()).toEqual([false, false]);
  });

  it('the last one counts, and neither the plain boss nor a fight room is one', () => {
    const s = solo();
    expect(checkpointOf(s)).toBeNull();
    defeat(s, 0, 'den');
    s.beaten = [...s.beaten, theWorld()!.rooms.findIndex((r) => r.id === 'pit')];
    expect(checkpointOf(s)).toBeNull();
    defeat(s, 0, 'laser');
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Observatory' }, pad: { key: 'hall/T5' } });
    defeat(s, 0, 'wave');
    s.beaten = [...s.beaten, 99];
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Foundry' }, pad: { key: 'hall/T2' } });
  });
});

describe('Checkpoints reached by arriving', () => {
  // The den's teleport is one: it has a plain boss, which makes no arena.
  beforeEach(() => {
    useRooms({ ...files(), den: roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T4')), teleport('T2', 150, 1000, 'hall/T5')], {}, 'Den') });
    expect(worldMistakes()).toEqual([]);
  });
  const reach = (s: GameState, i = 0) => (put(s, i, at(900, 150)), run(s));
  const told = (s: GameState, i: number, act: () => void) => {
    const notices = createPickupNotices();
    notices.update(s, member(s, i));
    act();
    return notices.update(s, member(s, i)).map((n) => n.text);
  };

  it('the first one to arrive reaches it for everyone, who are told and continue there', () => {
    const s = createAdventure(1, undefined, 'group');
    for (const name of ['Ana', 'Ben']) addMember(s, name);
    put(s, 1, at(500, 900));
    expect(told(s, 1, () => reach(s))).toEqual(['Checkpoint reached']);
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Den' }, pad: { key: 'den/T1' } });
    kill(s, 0, 1);
    expect(checkpointLine(s)).toBe('Checkpoint: Den');
    go(s);
    expect(s.players.map((m) => [m.x, m.y, m.lives])).toEqual([[at(150, 0, 'den').x, 150, 2], [at(150, 0, 'den').x, 150, 2]]);
  });

  it('a boss defeated later is the last one, also after arriving there again', () => {
    const s = createAdventure(1);
    reach(s);
    expect(told(s, 0, () => defeat(s, 0, 'wave'))).toContain('Checkpoint reached');
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Foundry' } });
    expect(told(s, 0, () => reach(s))).toEqual([]);
    expect(member(s, 0).arrivedOn).toBe('den/T1');
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Foundry' } });
  });

  it('one reached after a boss is the last one, and both count as checkpoints', () => {
    const s = createAdventure(1);
    defeat(s, 0, 'laser');
    defeat(s, 0, 'wave');
    expect(told(s, 0, () => reach(s))).toEqual(['Checkpoint reached']);
    expect(checkpointOf(s)).toMatchObject({ room: { title: 'Den' } });
    expect(s.beaten).toHaveLength(2);
  });

  it('arriving by command counts, the other teleport, the dead and walking over it do not', () => {
    const s = createAdventure(1);
    put(s, 0, at(160, 1000, 'den'));
    run(s);
    Object.assign(member(s, 0), at(150, 150, 'den'));
    Object.assign(member(s, 0), { arrivedOn: 'hall/T4', out: true });
    run(s);
    expect(checkpointOf(s)).toBeNull();
    const t = createAdventure(1);
    sendTo(t, member(t, 0), { room: theWorld()!.rooms.findIndex((r) => r.id === 'den') });
    run(t);
    expect(checkpointOf(t)).toMatchObject({ room: { title: 'Den' } });
  });

  it('starting over forgets it', () => {
    const s = createAdventure(1);
    reach(s);
    kill(s, 0);
    wait(s);
    run(s, 1, { reset: true });
    expect([s.phase, checkpointOf(s), s.reached]).toEqual(['playing', null, []]);
  });
});

describe('Continuing', () => {
  it('brings everyone back at the checkpoint with 2 lives, and the time goes on', () => {
    const s = group('Ana', 'Ben');
    defeat(s, 0, 'laser');
    put(s, 0, at(500, 800, 'den'));
    kill(s, 0, 1);
    expect(s.phase).toBe('lost');
    const time = s.runTicks;
    run(s, 3600);
    run(s, 1, { action: true });
    expect([s.phase, s.runTicks, s.continues]).toEqual(['playing', time, 1]);
    for (const m of s.players) expect(m).toMatchObject({ ...where(at(1200, 150)), lives: 2, out: false, outTick: null, arrivedOn: 'hall/T5', invulnerableTicks: ARRIVAL_SAFETY_TICKS });
    run(s, 30, { right: true });
    expect(member(s, 0).x).toBeGreaterThan(at(1300, 0).x);
  });

  it('whoever had more lives at most can have them restored', () => {
    const s = solo();
    const m = member(s, 0);
    for (let i = 0; i < 2; i++) gainExtraLife(m);
    defeat(s, 0, 'laser');
    kill(s, 0);
    go(s);
    expect([m.lives, m.fullLives, missingLives(m)]).toEqual([2, 5, 3]);
  });
});

describe('What players keep', () => {
  it('everything they carried, with the shield ready and nothing left at the body', () => {
    const s = solo();
    defeat(s, 0, 'laser');
    const m = put(s, 0, at(500, 800, 'den'));
    m.items = [keyItem(), ...(['laser-bot', 'damage', 'damage', 'damage', 'damage', 'shield', 'speed', 'dynamite'] as const).map(powerUpNumber)];
    s.taken = [keyItem()];
    Object.assign(m, { purse: 120, level: 5, points: { attacks: 1, speed: 1, mana: 1, lives: 0 }, mana: 0 });
    const had = [...m.items].sort();
    const [lying, coins] = [s.dropped.length, s.coins.length];
    kill(s, 0);
    expect([[...m.items].sort(), m.purse, s.dropped.length]).toEqual([had, 120, lying]);
    go(s);
    expect([[...m.items].sort(), m.purse, m.shielded]).toEqual([had, 120, true]);
    // Their level and the points they haven't spent too, and their mana is full.
    expect([m.level, pointsLeft(m), manaOf(m)]).toEqual([5, 1, 120]);
    expect([s.dropped.length, s.coins.length]).toEqual([lying, coins]);
  });

  it('only a heart that a teammate took since is theirs, also after they died', () => {
    const s = group('Ana', 'Ben');
    defeat(s, 0, 'laser');
    const ben = put(s, 1, at(600, 600));
    ben.items = [keyItem(), powerUpNumber('heart')];
    s.taken = [keyItem()];
    kill(s, 1);
    // Out of reach of Ben, but not of the heart.
    Object.assign(ben, at(900, 600));
    put(s, 0, at(600, 600));
    run(s);
    expect([countOf(member(s, 0), 'heart'), hasKey(member(s, 0), 'Laser key')]).toEqual([1, false]);
    // (Her own heart falls too, and is hers again.)
    kill(s, 0);
    go(s);
    expect(s.players.map((m) => [countOf(m, 'heart'), hasKey(m, 'Laser key')])).toEqual([[1, false], [0, true]]);
    expect(s.dropped).toEqual([]);
  });

  it('what someone left who is gone stays on the ground, also for the one who gets their slot', () => {
    const s = group('Ana', 'Ben');
    defeat(s, 0, 'laser');
    const ben = put(s, 1, at(600, 600));
    ben.items = [powerUpNumber('heart')];
    kill(s, 1);
    expect(s.dropped.at(-1)).toMatchObject({ from: 2 });
    removeMember(s, 2);
    addMember(s, 'Cleo');
    expect(member(s, 1).slot).toBe(2);
    kill(s, 0, 1);
    go(s);
    expect(s.players.map((m) => countOf(m, 'heart'))).toEqual([0, 0]);
    expect(s.dropped).toContainEqual({ item: powerUpNumber('heart'), ...where(at(600, 600)) });
  });

  it('dying twice before continuing gives back the hearts of both', () => {
    const s = group('Ana', 'Ben');
    defeat(s, 0, 'laser');
    put(s, 1, at(600, 600)).items = [powerUpNumber('heart')];
    kill(s, 1);
    respawn(s, member(s, 1), 'Ben');
    put(s, 1, at(900, 900)).items = [powerUpNumber('heart')];
    kill(s, 0, 1);
    go(s);
    expect([countOf(member(s, 1), 'heart'), s.dropped]).toEqual([2, []]);
  });

  it('what fell in an adventure saved when everything did is theirs again too', () => {
    const s = group('Ana', 'Ben');
    defeat(s, 0, 'laser');
    kill(s, 0, 1);
    s.taken = [keyItem()];
    s.dropped = [{ item: keyItem(), ...where(at(600, 600)), from: 2 }];
    s.coins = [{ value: 30, ...where(at(600, 600)), from: 2 }];
    go(s);
    expect([hasKey(member(s, 1), 'Laser key'), member(s, 1).purse, s.dropped, s.coins]).toEqual([true, 30, [], []]);
  });
});

describe('What stays and what starts over', () => {
  it('a boss that was not defeated has its full health, attacks anew, and what it brought is gone', () => {
    const s = solo();
    defeat(s, 0, 'laser');
    put(s, 0, at(300, 300, 'wave'));
    run(s, 700);
    const boss = bossOf(s, 'wave')!;
    expect(s.enemies.filter((e) => e.room !== undefined).length).toBeGreaterThan(3);
    boss.hp = 20;
    s.waves = [{ x: boss.x, y: boss.y, radius: 50 }];
    kill(s, 0);
    go(s);
    expect([s.waves, s.shooterShots, s.bullets, s.bossShots]).toEqual([[], [], [], []]);
    run(s);
    expect([boss.hp, boss.maxHp, boss.awake, boss.attack ?? null]).toEqual([4000, 4000, false, null]);
    expect(s.enemies.filter((e) => e.room !== undefined)).toEqual([]);
    put(s, 0, at(300, 300, 'wave'));
    let ticks = 0;
    while (!boss.attack && ticks < 400) run(s), ticks++;
    expect([119, 120, 121]).toContain(ticks);
  });

  it('a lost fight begins with wave 1, a won one is over, and defeated enemies, open doors and the map stay', () => {
    const s = solo();
    defeat(s, 0, 'laser');
    defeat(s, 0, 'den');
    s.enemies = s.enemies.filter((e) => e.x < at(0, 0, 'den').x || e.x > at(1920, 0, 'den').x);
    run(s);
    expect(s.opened).toHaveLength(1);
    put(s, 0, at(900, 300, 'pit'));
    run(s);
    s.fights = [{ room: 3, wave: 2 }];
    const [opened, explored, turrets] = [s.opened, [...s.explored], [{ x: at(900, 900).x, y: 900, hp: 5, owner: 1, cooldownTicks: 0, bossTouchTicks: 0, item: powerUpNumber('turret') }]];
    s.turrets = turrets;
    kill(s, 0);
    go(s);
    run(s);
    expect([s.fights, s.opened, s.turrets]).toEqual([[], opened, turrets]);
    expect(explored.every((seen, i) => s.explored[i]!.length >= seen.length)).toBe(true);
    expect(bossOf(s, 'den')).toBeUndefined();
    put(s, 0, at(900, 300, 'pit'));
    run(s);
    expect(s.fights).toEqual([{ room: 3, wave: 1 }]);
  });
});

describe('Continuing before a boss', () => {
  /** The member steps on this teleport. */
  const through = (s: GameState, i: number, key: string) => {
    const pad = theWorld()!.teleports.find((p) => p.key === key)!;
    put(s, i, pad);
    run(s);
    expect(member(s, i).arrivedOn).toBe(pad.to);
  };
  const place = (m: Member) => [m.arrivedOn, m.x, m.y];
  const before = (key: string) => {
    const pad = theWorld()!.teleports.find((p) => p.key === key)!;
    return [key, pad.x, pad.y];
  };

  it.each(['easy', 'medium', 'hard'] as const)('at the first one on %s: with everything they have, and the boss has full health again', (d) => {
    const s = solo(d);
    through(s, 0, 'hall/T1');
    const m = member(s, 0);
    m.items = [keyItem(), ...(['damage', 'damage', 'damage', 'damage', 'mana-potion', 'mana-potion', 'winged-boots', 'speed', 'dynamite', 'turret', 'dash', 'laser-bot', 'shotgun', 'leather-cap'] as const).map(powerUpNumber)];
    s.taken = [keyItem()];
    Object.assign(m, { purse: 200, level: 4, points: { attacks: 1, speed: 1, mana: 0, lives: 0 }, crafted: ['winged-boots'], worn: { boots: 'winged-boots', head: 'leather-cap' }, weapon: 'shotgun', fitted: { shotgun: [powerUpNumber('damage')] }, gems: { shotgun: 1 } });
    const has = () => structuredClone([m.items, m.purse, m.level, m.points, m.crafted, m.worn, m.weapon, m.fitted, m.gems, m.fullLives]);
    const had = has();
    bossOf(s, 'laser')!.hp = 100;
    kill(s, 0);
    expect(checkpointLine(s)).toBe('Continue right before the boss: Observatory');
    go(s);
    expect([s.phase, m.lives, has()]).toEqual(['playing', 2, had]);
    expect(place(m)).toEqual(before('hall/T1'));
    // Who stands still stays there; who steps off and on again is taken in.
    run(s, 200);
    expect(place(m)).toEqual(before('hall/T1'));
    expect(bossOf(s, 'laser')!.hp).toBe(1000);
    put(s, 0, at(150, 400));
    run(s);
    through(s, 0, 'hall/T1');
  });

  it('at a later one too, until it is defeated', () => {
    const s = solo();
    defeat(s, 0, 'laser');
    through(s, 0, 'hall/T2');
    kill(s, 0);
    go(s);
    expect(place(member(s, 0))).toEqual(before('hall/T2'));
    put(s, 0, at(300, 300, 'wave'));
    bossOf(s, 'wave')!.hp = 1;
    defeat(s, 0, 'wave');
    expect(bossAhead(s)).toBeNull();
    kill(s, 0);
    expect(checkpointLine(s)).toBe('Checkpoint: Foundry');
  });

  it('the last arena entered counts, whoever it was, also by command, and a checkpoint reached after it', () => {
    const s = group('Ana', 'Ben');
    through(s, 0, 'hall/T1');
    through(s, 1, 'hall/T2');
    expect(bossAhead(s)!.room.title).toBe('Foundry');
    // While she fights on, he wins: that is the last one.
    defeat(s, 1, 'wave');
    expect([bossAhead(s), checkpointOf(s)!.room.title]).toEqual([null, 'Foundry']);
    run(s, 30);
    expect(bossAhead(s)).toBeNull();
    put(s, 1, at(600, 600));
    sendTo(s, member(s, 1), { member: member(s, 0) });
    expect(bossAhead(s)!.room.title).toBe('Observatory');
    kill(s, 0, 1);
    go(s);
    expect(s.players.map(place)).toEqual([before('hall/T1'), before('hall/T1')]);
  });

  it('not at plain bosses, in fight rooms or in an arena that is won, and starting over forgets it', () => {
    const s = solo();
    through(s, 0, 'hall/T4');
    through(s, 0, 'hall/T3');
    defeat(s, 0, 'laser');
    through(s, 0, 'hall/T1');
    expect(s.facing).toBeNull();
    through(s, 0, 'hall/T2');
    expect(s.facing).not.toBeNull();
    kill(s, 0);
    wait(s);
    run(s, 1, { reset: true });
    expect([s.facing, s.beaten, member(s, 0).items]).toEqual([null, [], []]);
  });
});

describe('Without a checkpoint or a boss met', () => {
  it('players continue at the start with all they have, and the world stays as it was', () => {
    const s = solo('hard');
    const m = put(s, 0, at(500, 800, 'den'));
    Object.assign(m, { purse: 130, level: 3, items: [keyItem()] });
    s.taken = [keyItem()];
    s.enemies = s.enemies.slice(1);
    const [foes, time] = [s.enemies.length, s.runTicks];
    kill(s, 0);
    expect([checkpointOf(s), checkpointLine(s)]).toEqual([null, 'Continue at the start, with all you have']);
    go(s);
    expect([s.phase, where(m), m.lives, m.purse, m.level, m.items]).toEqual(['playing', where(at(200, 1000)), 2, 130, 3, [keyItem()]]);
    expect([s.enemies.length, s.runTicks > time]).toEqual([foes, true]);
  });

  it('a group stands around the start, also those who are gone', () => {
    const s = group('Ana', 'Ben', 'Cy');
    removeMember(s, 3, true);
    kill(s, 0, 1);
    for (const a of s.away) a.ticks = 0;
    run(s);
    go(s);
    const all = [...s.players, s.away[0]!.member].map(where);
    expect(new Set(all.map((p) => `${p.x},${p.y}`)).size).toBe(3);
    for (const p of all) expect(Math.hypot(p.x - at(200, 0).x, p.y - 1000)).toBeLessThan(100);
  });
});

describe('How often', () => {
  it.each(['easy', 'medium', 'hard'] as const)('without limit on %s', (d) => {
    const s = solo(d);
    for (let times = 1; times <= 10; times++) {
      run(s);
      kill(s, 0);
      go(s);
      expect([s.phase, s.continues]).toEqual(['playing', times]);
    }
  });
});

describe('Choosing on the lost screen', () => {
  const lost = (d: Difficulty = 'medium') => {
    const s = solo(d);
    defeat(s, 0, 'laser');
    kill(s, 0);
    return s;
  };

  it('nothing is chosen in the first half second', () => {
    const s = lost();
    run(s, SHOP_INPUT_GUARD_TICKS - 1, { action: true, reset: true });
    expect(s.phase).toBe('lost');
    run(s, 1, { action: true });
    expect([s.phase, s.beaten.length]).toEqual(['playing', 1]);
  });

  it('R starts over, with and without a checkpoint', () => {
    const s = lost();
    wait(s);
    run(s, 1, { reset: true });
    expect([s.phase, s.runTicks, s.beaten]).toEqual(['playing', 0, []]);
    kill(s, 0);
    wait(s);
    member(s, 0).items = [powerUpNumber('speed')];
    run(s, 1, { reset: true });
    expect(member(s, 0).items).toEqual([]);
    expect([s.phase, s.runTicks, s.continues]).toEqual(['playing', 0, 0]);
  });

  it('says where the checkpoint is, and a tap beside the buttons does nothing', () => {
    expect([lost('easy'), lost('medium'), lost('hard')].map(checkpointLine)).toEqual(Array(3).fill('Checkpoint: Observatory'));
    expect(shopTapAction(lost(), 1, { x: 10, y: 10 })).toEqual({});
  });

  it('two different choices at once: one of them happens, for both', () => {
    for (const first of ['action', 'reset'] as const) {
      const s = group('Ana', 'Ben');
      defeat(s, 0, 'laser');
      kill(s, 0, 1);
      wait(s);
      step(s, [input({ [first]: true }), input({ [first === 'action' ? 'reset' : 'action']: true })]);
      expect([s.phase, s.continues, s.beaten.length]).toEqual(first === 'action' ? ['playing', 1, 1] : ['playing', 0, 0]);
      expect(s.players.every((m) => !m.out)).toBe(true);
    }
  });

  it('what everyone has back is no news', () => {
    const s = lost();
    const notices = createPickupNotices();
    member(s, 0).items = [];
    s.dropped = [{ item: powerUpNumber('laser-bot'), ...where(member(s, 0)), from: 1 }];
    notices.update(s, member(s, 0));
    go(s);
    expect([countOf(member(s, 0), 'laser-bot'), notices.update(s, member(s, 0))]).toEqual([1, []]);
  });
});
