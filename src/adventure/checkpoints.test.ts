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
import { canContinue, checkpointOf, continuesLeft } from './checkpoints';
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

describe('How often', () => {
  const again = (s: GameState) => (run(s), kill(s, 0), wait(s), canContinue(s));

  it('without limit on Easy, 3 times on Medium, once on Hard', () => {
    for (const [d, most] of [['easy', Infinity], ['medium', 3], ['hard', 1]] as const) {
      const s = solo(d);
      defeat(s, 0, 'laser');
      let times = 0;
      while (times < 20 && again(s)) run(s, 1, { action: true }), times++;
      expect([d, times]).toEqual([d, Math.min(most, 20)]);
      expect(continuesLeft(s)).toBe(d === 'easy' ? null : 0);
      if (d === 'easy') continue;
      expect(checkpointLine(s)).toBe('You have used all your continues.');
      // Starting over gives them back.
      run(s, 1, { action: true });
      expect([s.runTicks, s.beaten, continuesLeft(s)]).toEqual([0, [], most]);
    }
  });

  it('being respawned by command uses none', () => {
    const s = solo('hard');
    defeat(s, 0, 'laser');
    kill(s, 0);
    respawn(s, member(s, 0));
    expect([s.phase, again(s)]).toEqual(['playing', true]);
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

  it('R starts over, and does nothing without a checkpoint', () => {
    const s = lost();
    wait(s);
    run(s, 1, { reset: true });
    expect([s.phase, s.runTicks, s.beaten]).toEqual(['playing', 0, []]);
    kill(s, 0);
    wait(s);
    expect([canContinue(s), checkpointLine(s)]).toEqual([false, null]);
    run(s, 1, { reset: true });
    expect(s.phase).toBe('lost');
    run(s, 1, { action: true });
    expect([s.phase, s.runTicks, s.continues]).toEqual(['playing', 0, 0]);
  });

  it('says where the checkpoint is and how many are left, and a tap beside the buttons does nothing', () => {
    expect([lost('easy'), lost('medium'), lost('hard')].map(checkpointLine)).toEqual(['Checkpoint: Observatory', 'Checkpoint: Observatory  ·  3 continues left', 'Checkpoint: Observatory  ·  1 continue left']);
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
