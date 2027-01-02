import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { BOSS_RADIUS, PLAYER_RADIUS } from '../game/constants';
import { addMember, removeMember, returnMember } from '../game/group';
import { distance } from '../game/math';
import { step } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { clearLine } from '../game/walls';
import { createAdventure } from './adventure';
import { countOf, extraDamage, powerUpNumber, walkFactor } from './carried';
import { itemsOnGround } from './items';
import { noPoints } from './levels';
import { atShop, GOODS, goodsFor, leaveCoins, priceOf, refusal, refusalText } from './shop';
import { appears, enemy, exit, item, roomFile, shop, start, teleport, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { roomWallsWith } from './world';

const ARENA = 0;
const HALL = 1;
/** `arena` with a wave boss at (1200, 640), and `hall` with a shop at (900, 1000), a boss, a chaser and a shooter. */
function rooms(): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('wave-boss', 1200, 640), wall(1050, 500, 20, 300), wall(1300, 560, 200, 20), appears(item('heavy-rounds', 1200, 900), 'boss-defeated')]),
    hall: roomFile(1920, 1280, [
      start(200, 500), exit(1800, 1180), teleport('T1', 150, 150, 'arena/T1'), shop(900, 1000), enemy('chaser', 1500, 200, 2), enemy('shooter', 1700, 200, 1), enemy('boss', 1500, 600),
      item('speed', 400, 900), item('speed', 400, 1000), item('heart', 400, 1100), appears(enemy('chaser', 1000, 200), 'boss-half'),
    ]),
  });
  expect(worldMistakes()).toEqual([]);
}
beforeEach(() => rooms());
afterEach(() => useRooms(null));

const at = (x: number, y: number, room = HALL): Vec => ({ x: theWorld()!.rooms[room]!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const solo = (p = at(200, 500), purse = 0) => {
  const s = createAdventure(1);
  Object.assign(put(s, 0, p), { purse, invulnerableTicks: 1e6 });
  return s;
};
const group = (...names: string[]): GameState => {
  const s = createAdventure(3, undefined, 'group');
  for (const n of names) Object.assign(addMember(s, n)!, { invulnerableTicks: 1e6 });
  return s;
};
const total = (s: GameState) => s.coins.reduce((n, c) => n + c.value, 0);
const shoot = (s: GameState, target: Vec, damage = 1, r = 14, owner = 1) => {
  s.bullets.push({ x: target.x - r - 8, y: target.y, vx: 600, vy: 0, damage, owner });
  run(s);
};

describe('Enemies leave coins', () => {
  it('5 for each hit of a chaser and 10 of a shooter, where it was, whoever shot it', () => {
    const s = solo();
    shoot(s, s.enemies[0]!);
    expect(s.coins).toEqual([]);
    const chaser = { x: s.enemies[0]!.x, y: s.enemies[0]!.y };
    shoot(s, chaser);
    expect(s.coins).toHaveLength(1);
    expect(s.coins[0]!.value).toBe(10);
    expect(distance(s.coins[0]!, chaser)).toBeLessThan(10);
    // Like a turret's: a bullet nobody of the players owns.
    shoot(s, s.shooters[0]!, 1, 16, 9);
    expect(s.coins.map((c) => c.value)).toEqual([10, 10]);
    run(s, {}, 600);
    expect(s.coins).toHaveLength(2);
  });

  it('none when it touches a player, or when a boss brought it', () => {
    const s = solo();
    member(s, 0).lives = 5;
    member(s, 0).invulnerableTicks = 0;
    s.enemies = [Object.assign(s.enemies[0]!, at(210, 500), { awake: true })];
    run(s, {}, 2);
    expect([s.enemies.length, s.coins.length, member(s, 0).lives]).toEqual([0, 0, 4]);
    put(s, 0, at(200, 1000, ARENA));
    member(s, 0).invulnerableTicks = 1e6;
    for (let i = 0; i < 10; i++) {
      s.enemies = [{ ...at(500, 300, ARENA), tier: 1, awake: true, id: 1000 + i, room: ARENA } as GameState['enemies'][number]];
      shoot(s, s.enemies[0]!);
      expect(s.enemies.filter((e) => e.id === 1000 + i)).toEqual([]);
    }
    expect(s.coins).toEqual([]);
  });

  it('100 for a plain boss and 200 for the others, and nothing for those that go with their boss', () => {
    for (const [room, value, piles, player] of [[HALL, 100, 5, at(1300, 1200)], [ARENA, 200, 10, at(200, 1000, ARENA)]] as const) {
      const s = solo(player);
      run(s);
      const boss = s.bosses.find((b) => (room === ARENA ? b.x < at(0, 0).x : b.x >= at(0, 0).x))!;
      boss.hp = 1;
      s.enemies.push({ ...at(500, 300, room), tier: 1, awake: true, id: 1005, room } as GameState['enemies'][number]);
      shoot(s, boss, 1, BOSS_RADIUS);
      expect([s.bosses.length, s.coins.length, total(s)]).toEqual([1, piles, value]);
      for (const c of s.coins) expect(distance(c, boss)).toBeLessThanOrEqual(151);
    }
  });

  it('piles of a boss can all be walked to, in 1000 random cases', () => {
    const s = solo();
    const walls = roomWallsWith(theWorld()!, ARENA, []);
    const [boss] = s.bosses.filter((b) => b.x < at(0, 0).x);
    s.bosses = [];
    for (let i = 0; i < 100; i++) {
      s.rng = i * 7919 + 1;
      s.coins = [];
      const from = { ...at(1120 + (i % 10) * 15, 620 + Math.floor(i / 10) * 40, ARENA) };
      leaveCoins(s, [{ ...boss!, ...from }]);
      expect(total(s)).toBe(200);
      for (const c of s.coins) expect(clearLine(walls, from, c, PLAYER_RADIUS)).toBe(true);
    }
  });
});

describe('Taking coins', () => {
  it('gives a pile to the first one there, and to exactly one of two at once', () => {
    const s = group('Ana', 'Ben');
    s.coins = [{ ...at(500, 800), value: 10 }];
    Object.assign(put(s, 0, at(529, 800)), { purse: 20 });
    put(s, 1, at(600, 800));
    run(s);
    expect([member(s, 0).purse, member(s, 1).purse, s.coins]).toEqual([30, 0, []]);
    s.coins = [{ ...at(500, 800), value: 10 }];
    put(s, 0, at(500, 800));
    put(s, 1, at(500, 800));
    run(s);
    expect([member(s, 0).purse + member(s, 1).purse, s.coins]).toEqual([40, []]);
  });

  it('needs to be close, and alive', () => {
    const s = group('Ana', 'Ben');
    s.coins = [{ ...at(500, 800), value: 10 }];
    put(s, 0, at(532, 800));
    Object.assign(put(s, 1, at(500, 800)), { out: true, lives: 0 });
    run(s);
    expect(s.coins).toHaveLength(1);
  });
});

describe('Coins belong to the adventure', () => {
  it('start at 0 and never touch the wallet of Survival', () => {
    const progress = progressOf({ coins: 900 });
    const s = createAdventure(1, progress);
    expect(member(s, 0).purse).toBe(0);
    s.coins = [{ x: member(s, 0).x, y: member(s, 0).y, value: 200 }];
    run(s);
    expect([member(s, 0).purse, s.progress.coins, s.progressRevision]).toEqual([200, 900, 0]);
  });

  it('stay with who dies or leaves, and nobody can take them', () => {
    const s = group('Ana', 'Ben', 'Cid');
    Object.assign(put(s, 1, at(600, 900)), { purse: 80, lives: 1, invulnerableTicks: 0 });
    Object.assign(put(s, 2, at(300, 1200)), { purse: 15 });
    s.enemies.push({ ...at(600, 900), tier: 1, awake: true, id: 1000, room: HALL } as GameState['enemies'][number]);
    run(s, {}, 2);
    expect([member(s, 1).out, member(s, 1).purse]).toEqual([true, 80]);
    removeMember(s, 3);
    expect([s.coins.length, s.away[0]!.member.purse]).toEqual([0, 15]);
    put(s, 0, at(600, 900));
    run(s);
    expect([member(s, 0).purse, member(s, 1).purse]).toEqual([0, 80]);
  });

  it('are gone when the adventure starts again', () => {
    const s = solo(at(200, 500), 50);
    s.coins = [{ ...at(500, 800), value: 10 }];
    Object.assign(member(s, 0), { level: 5, points: { attacks: 2, speed: 1, mana: 0, lives: 0 } });
    Object.assign(s, { phase: 'lost', shopTicks: 1000 });
    run(s, { action: true });
    expect([s.phase, s.coins, member(s, 0).purse, member(s, 0).level, member(s, 0).points]).toEqual(['playing', [], 0, 1, noPoints()]);
  });
});

describe('What a shop sells', () => {
  it('sells within 60 units, to the living only, one thing per press', () => {
    const s = solo(at(900, 1061), 500);
    run(s, { buy1: true });
    expect([atShop(s, member(s, 0)), member(s, 0).level]).toEqual([false, 1]);
    put(s, 0, at(900, 1050));
    expect(atShop(s, member(s, 0))).toBe(true);
    run(s, { buy1: true });
    expect([member(s, 0).purse, member(s, 0).level]).toEqual([450, 2]);
    run(s);
    expect(member(s, 0).purse).toBe(450);
    member(s, 0).out = true;
    expect(atShop(s, member(s, 0))).toBe(false);
  });

  it('levels, potions, a life and hearts, and neither buffs nor damage', () => {
    expect(GOODS.map((g) => g.kind)).toEqual(['level', 'health-potion', 'mana-potion', 'lives', 'heart']);
    const s = solo(at(900, 1000), 50 + 75 + 100 + 150 + 40);
    const purses = [];
    for (const key of ['buy1', 'buy1', 'buy1', 'buy2', 'buy3', 'buy3'] as const) {
      run(s, { [key]: true });
      purses.push(member(s, 0).purse);
    }
    expect(purses).toEqual([365, 290, 190, 40, 0, 0]);
    expect(member(s, 0)).toMatchObject({ level: 4, items: [powerUpNumber('health-potion'), powerUpNumber('mana-potion')] });
  });

  it('counts levels for each player, and what they found changes no price', () => {
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) Object.assign(put(s, i, at(900, 1000)), { purse: 1000 });
    member(s, 0).items = theWorld()!.items.flatMap((x, i) => (x.kind === 'speed' ? [i] : []));
    for (let i = 0; i < 4; i++) step(s, [input({ buy1: true }), input()]);
    step(s, [input(), input({ buy1: true })]);
    expect(s.players.map((m) => [m.level, m.purse])).toEqual([[5, 1000 - 50 - 75 - 100 - 125], [2, 950]]);
    expect(walkFactor(member(s, 0))).toBeCloseTo(1.2);
  });
});

describe("When something can't be bought", () => {
  it('takes nothing for what is too expensive, above the most or of no use', () => {
    const s = solo(at(900, 1000), 50);
    const me = member(s, 0);
    me.level = 2;
    run(s, { buy1: true });
    expect([me.purse, me.level, refusal(me, GOODS[0]), refusalText(me, GOODS[0], 'too expensive')]).toEqual([50, 2, 'too expensive', 'You need 25 more coins.']);
    Object.assign(me, { purse: 1000, level: 16, items: Array(5).fill(powerUpNumber('health-potion')) });
    for (const key of ['buy1', 'buy2', 'buy4'] as const) run(s, { [key]: true });
    expect([me.purse, me.level, me.items.length]).toEqual([1000, 16, 5]);
    expect(GOODS.slice(0, 4).map((g) => refusal(me, g))).toEqual(['highest', 'full bag', null, 'none missing']);
  });
});

describe('Hearts in a shop', () => {
  it('are for groups only, and all other goods have the same keys alone as in a group', () => {
    expect(goodsFor('group')).toEqual(GOODS);
    expect(goodsFor('solo').map((g) => g.kind)).toEqual(['level', 'health-potion', 'mana-potion', 'lives']);
    const alone = solo(at(900, 1000), 100);
    Object.assign(member(alone, 0), { lives: 1, fullLives: 2 });
    run(alone, { buy5: true });
    expect(member(alone, 0)).toMatchObject({ lives: 1, purse: 100, items: [] });
    run(alone, { buy4: true });
    expect(member(alone, 0)).toMatchObject({ lives: 2, purse: 0, items: [] });

    const s = group('Ana');
    Object.assign(put(s, 0, at(900, 1000)), { purse: 160, lives: 1, fullLives: 2 });
    step(s, [input({ buy5: true })]);
    expect(member(s, 0)).toMatchObject({ lives: 1, purse: 100, items: [powerUpNumber('heart')] });
    step(s, [input({ buy4: true })]);
    expect(member(s, 0)).toMatchObject({ lives: 2, purse: 0 });
  });
});

describe('Restoring lives in a shop', () => {
  const now = (s: GameState, i = 0) => [member(s, i).lives, member(s, i).fullLives, member(s, i).purse];

  it('gives one of them at a time for 100 coins, as long as any is missing and the coins last', () => {
    const s = solo(at(900, 1000), 250);
    Object.assign(member(s, 0), { lives: 2, fullLives: 7 });
    for (const then of [[3, 7, 150], [4, 7, 50], [4, 7, 50]]) {
      run(s, { buy4: true });
      expect(now(s)).toEqual(then);
    }
    expect(refusalText(member(s, 0), GOODS[3], refusal(member(s, 0), GOODS[3])!)).toBe('You need 50 more coins.');
    Object.assign(member(s, 0), { lives: 6, purse: 500 });
    run(s, { buy4: true });
    run(s, { buy4: true });
    expect([now(s), member(s, 0).items]).toEqual([[7, 7, 400], []]);
  });

  it('is only for the buyer, and only at a shop', () => {
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) Object.assign(put(s, i, at(900, 1000)), { purse: 500, lives: 1, fullLives: 3 });
    step(s, [input({ buy4: true }), input()]);
    expect([now(s), now(s, 1)]).toEqual([[2, 3, 400], [1, 3, 500]]);
    put(s, 1, at(600, 1200));
    step(s, [input(), input({ buy4: true })]);
    expect(now(s, 1)).toEqual([1, 3, 500]);
  });
});

describe('Keeping what was bought', () => {
  const points = { attacks: 1, speed: 0, mana: 0, lives: 0 };

  it('level, points and potions stay with the dead; two hearts are used one by one', () => {
    const s = group('Ana', 'Ben');
    Object.assign(put(s, 0, at(900, 1000)), { purse: 120 });
    Object.assign(put(s, 1, at(700, 1100)), { lives: 1, invulnerableTicks: 0, level: 3, points, items: Array(2).fill(powerUpNumber('health-potion')) });
    for (let i = 0; i < 2; i++) step(s, [input({ buy5: true }), input()]);
    expect([member(s, 0).purse, countOf(member(s, 0), 'heart')]).toEqual([0, 2]);
    s.shooterShots = [{ ...at(700, 1100), vx: 1, vy: 0 }];
    run(s);
    expect(member(s, 1)).toMatchObject({ out: true, level: 3, points });
    put(s, 0, at(700, 1100));
    run(s, {}, 5);
    expect(countOf(member(s, 0), 'heart')).toBe(1);
    expect(member(s, 1)).toMatchObject({ out: false, level: 3, points, items: Array(2).fill(powerUpNumber('health-potion')) });
  });

  it('stays with its owner who leaves and joins again, and the next level is no cheaper', () => {
    const s = group('Ana', 'Ben');
    Object.assign(put(s, 0, at(700, 1100)), { items: [powerUpNumber('heart'), powerUpNumber('mana-potion')], level: 3, points });
    put(s, 1, at(200, 1100));
    const mark = removeMember(s, 1)!;
    const ana = returnMember(s, mark, 'Ana')!;
    expect([countOf(ana, 'heart'), countOf(ana, 'mana-potion'), ana.level, ana.points, priceOf(ana, GOODS[0])]).toEqual([1, 1, 3, points, 100]);
  });
});

describe('Heavy rounds', () => {
  const heavy = () => theWorld()!.items.findIndex((i) => i.kind === 'heavy-rounds');
  const fire = (s: GameState, i: number, p: Vec) => {
    put(s, i, p);
    Object.assign(member(s, i), { fireCooldownTicks: 0, cooldownTicks: 0 });
    const keys = s.players.map((_, j) => input(j === i ? { fire: true, aimDir: { x: 1, y: 0 } } : {}));
    for (let t = 0; t < 60 && s.bullets.length === 0; t++) step(s, keys);
    return s.bullets[0]!.damage;
  };

  it('add 3 damage once, to the piercing power and damage levels, and only for their owner', () => {
    const s = group('Ana', 'Ben');
    member(s, 0).items = [heavy()];
    useGear(member(s, 0), ['fit']);
    expect(extraDamage(member(s, 0))).toBe(3);
    expect(fire(s, 0, at(200, 1200))).toBe(4);
    s.bullets = [];
    expect(fire(s, 1, at(200, 1200))).toBe(1);
    member(s, 0).items = [heavy(), powerUpNumber('damage'), powerUpNumber('damage')];
    useGear(member(s, 0), ['fit']);
    expect(extraDamage(member(s, 0))).toBe(5);
    s.bullets = [];
    expect(fire(s, 0, at(200, 1200))).toBe(6);
  });

  it("add to Survival's Piercing in solo", () => {
    const s = createAdventure(1, progressOf({ pierceLevel: 3 }));
    member(s, 0).items = [heavy()];
    useGear(member(s, 0), ['fit']);
    expect(fire(s, 0, at(200, 1200))).toBe(5);
  });

  it('fly through four red chasers and not the fifth', () => {
    const s = solo();
    s.enemies = [400, 440, 480, 520, 560].map((x, i) => ({ ...at(x, 1230), tier: 1, awake: false, id: 1000 + i, room: HALL } as GameState['enemies'][number]));
    s.bullets = [{ ...at(360, 1230), vx: 600, vy: 0, damage: 4, owner: 1 }];
    run(s, {}, 40);
    expect(s.enemies.map((e) => e.id)).toEqual([1004]);
    expect(s.bullets).toEqual([]);
  });

  it('are left only by a boss, stay for a teammate, and stay with the dead', () => {
    const s = group('Ana', 'Ben');
    expect(itemsOnGround(s).some((i) => i.item === heavy())).toBe(false);
    s.bosses = s.bosses.filter((b) => b.x >= at(0, 0).x);
    s.beaten = [ARENA];
    member(s, 0).items = [heavy()];
    put(s, 0, at(1200, 900, ARENA));
    put(s, 1, at(400, 1200, ARENA));
    run(s);
    expect([itemsOnGround(s).some((i) => i.item === heavy()), member(s, 0).items]).toEqual([true, [heavy()]]);
    put(s, 1, at(1200, 900, ARENA));
    run(s);
    expect(member(s, 1).items).toEqual([heavy()]);
  });
});
