import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { PLAYER_RADIUS, PLAYER_SPEED, TICKS_PER_SECOND } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { adventureHint } from '../render/adventureHud';
import { createPickupNotices } from '../render/pickupNotices';
import { adventureButtons } from '../ui/adventureButtons';
import { panelAfter } from '../ui/adventureMenu';
import { craftView } from '../ui/craftWindow';
import { inventoryLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { countOf, powerUpNumber, walkFactor } from './carried';
import { atCraftsman, craftFrom, materialsLeft } from './crafting';
import { groundAt } from './ground';
import { itemsOnGround } from './items';
import { RECIPES, type Stock, stockOf } from './recipes';
import { CRAFTED_KINDS, type CraftedKind, MATERIALS } from './room';
import { appears, block, craftsman, enemy, exit, gate, ground, item, lever, marked, puzzleDoor, roomFile, shop, spot, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/** The workshop with pieces of material in a row, all that he needs; and a field with a boss of 1000 health. */
const KINDS = [...Array(6).fill('steel'), ...Array(5).fill('crystal'), ...Array(5).fill('feather')] as string[];
const shopAt = { x: 700, y: 900 };
const files = (): Record<string, string> => ({
  shop: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), craftsman(shopAt.x, shopAt.y), teleport('T1', 1700, 200, 'field/T1'), ...KINDS.map((k, i) => item(k, 100 + i * 80, 100)), ground('snow', 1000, 600, 400, 400)]),
  field: roomFile(1920, 1280, [teleport('T1', 200, 200, 'shop/T1'), enemy('boss', 1500, 640, 500)]),
});
beforeEach(() => {
  useRooms(files());
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const at = (x: number, y: number, id = 'shop'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
};
const group = (...names: string[]): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const name of names) addMember(s, name);
  return s;
};
const stock = (steel: number, crystal: number, feather: number): Stock => ({ steel, crystal, feather, hide: 0, iron: 0, gem: 0 });
const key = (kind: CraftedKind) => ({ [`buy${RECIPES.findIndex((r) => r.kind === kind) + 1}`]: true }) as Partial<InputState>;
/** The member makes it at the craftsman, of what they have. */
const make = (s: GameState, kind: CraftedKind, i = 0) => {
  put(s, i, at(shopAt.x, shopAt.y));
  step(s, s.players.map((_, n) => input(n === i ? key(kind) : {})));
};
/** They have these already, in use. */
const wear = (m: Member, ...kinds: Parameters<typeof powerUpNumber>[0][]) => {
  m.items = [...m.items, ...kinds.map(powerUpNumber)];
  useGear(m, ['fit', ...kinds.map((k) => `wear:${k}`)]);
};
const die = (s: GameState, i = 0) => {
  const m = member(s, i);
  Object.assign(m, { lives: 1, shielded: false, shieldTicks: 1e6, invulnerableTicks: 0 });
  s.shooterShots = [...s.shooterShots, { x: m.x, y: m.y, vx: 1, vy: 0 }];
  run(s);
  expect(m.out).toBe(true);
};

describe('A crafted item that was dropped', () => {
  it('can not be made again, which the craftsman says, but taken again', () => {
    const s = createAdventure(1);
    s.stock = stock(6, 5, 5);
    const me = member(s, 0);
    make(s, 'winged-boots');
    run(s, { drop: [powerUpNumber('winged-boots')] });
    expect([me.items, me.worn, me.crafted]).toEqual([[], {}, ['winged-boots']]);
    const left = materialsLeft(s, me);
    put(s, 0, at(shopAt.x + 40, shopAt.y));
    run(s, key('winged-boots'));
    expect([me.items, materialsLeft(s, me)]).toEqual([[], left]);
    expect(craftView(s, me).rows.find((r) => r.kind === 'winged-boots')).toMatchObject({ state: 'made', missing: 'You have made and dropped it. Each can be made only once.' });
    put(s, 0, at(shopAt.x, shopAt.y));
    run(s);
    expect([me.worn, me.crafted]).toEqual([{ boots: 'winged-boots' }, ['winged-boots']]);
  });
});

describe('Materials', () => {
  it('what one picks up is there for everyone, wherever they are, and everyone is told', () => {
    const s = group('Ana', 'Ben');
    put(s, 1, at(300, 300, 'field'));
    const notices = [0, 1].map(() => createPickupNotices());
    notices.forEach((n, i) => n.update(s, member(s, i)));
    for (const x of [100, 180]) (put(s, 0, at(x, 100)), run(s));
    for (const m of s.players) expect([materialsLeft(s, m), m.items]).toEqual([stock(2, 0, 0), []]);
    notices.forEach((n, i) => expect(n.update(s, member(s, i)).map((l) => l.text)).toEqual(['Found for everyone: 2 steel']));
    expect(itemsOnGround(s)).toHaveLength(14);
  });

  it('each uses their own', () => {
    const s = group('Ana', 'Ben');
    s.stock = stock(2, 1, 0);
    make(s, 'master-rounds');
    expect(s.players.map((m) => materialsLeft(s, m))).toEqual([stock(0, 0, 0), stock(2, 1, 0)]);
    make(s, 'master-rounds', 1);
    expect(s.players.map((m) => countOf(m, 'master-rounds'))).toEqual([1, 1]);
  });

  it('who joins later has all that was found, also in the slot of someone who used it', () => {
    const s = group('Ana', 'Ben');
    s.stock = stock(3, 2, 1);
    make(s, 'master-rounds', 1);
    removeMember(s, member(s, 1).slot);
    addMember(s, 'Cleo');
    expect([member(s, 1).name, materialsLeft(s, member(s, 1)), countOf(member(s, 1), 'master-rounds')]).toEqual(['Cleo', stock(3, 2, 1), 0]);
  });

  it('dying loses none, and the dead have what is found meanwhile', () => {
    const s = group('Ana', 'Ben');
    s.stock = stock(0, 3, 0);
    const before = itemsOnGround(s).length;
    die(s, 0);
    expect(itemsOnGround(s)).toHaveLength(before);
    put(s, 1, at(100, 100));
    run(s);
    expect(materialsLeft(s, member(s, 0))).toEqual(stock(1, 3, 0));
  });

  it('starting over takes all, and every piece lies at its place', () => {
    const s = createAdventure(1);
    put(s, 0, at(100, 100));
    run(s);
    s.stock = stock(6, 5, 5);
    make(s, 'winged-boots');
    die(s);
    s.shopTicks = 1000;
    run(s, { reset: true });
    expect([s.phase, s.stock, member(s, 0).crafted, member(s, 0).items, itemsOnGround(s).length]).toEqual(['playing', stock(0, 0, 0), [], [], 16]);
  });

  it('the bag shows what each has left', () => {
    const s = group('Ana', 'Ben');
    s.stock = stock(2, 2, 0);
    make(s, 'master-rounds');
    const lines = (i: number) => inventoryLines(s, member(s, i)).map((l) => [l.name, l.count]);
    expect(lines(0)).toEqual([['Master rounds', 1], ['Crystal', 1]]);
    expect(lines(1)).toEqual([['Steel', 2], ['Crystal', 2]]);
    expect(inventoryLines(s, member(s, 0))[0]!.description).toContain('by 6');
  });
});

describe('The craftsman', () => {
  it('makes what there is enough for, at once', () => {
    const s = createAdventure(1);
    s.stock = stock(2, 1, 0);
    make(s, 'master-rounds');
    expect([countOf(member(s, 0), 'master-rounds'), materialsLeft(s, member(s, 0)), member(s, 0).purse]).toEqual([1, stock(0, 0, 0), 0]);
  });

  it('says what is missing, and makes nothing', () => {
    const s = createAdventure(1);
    s.stock = stock(1, 0, 0);
    make(s, 'master-rounds');
    expect([member(s, 0).items, member(s, 0).crafted]).toEqual([[], []]);
    expect(craftView(s, member(s, 0)).rows[0]).toMatchObject({ state: 'missing', missing: 'Missing: 1 steel, 1 crystal' });
  });

  it('makes each item once', () => {
    const s = createAdventure(1);
    s.stock = stock(6, 5, 5);
    make(s, 'plate-armour');
    make(s, 'plate-armour');
    expect([countOf(member(s, 0), 'plate-armour'), member(s, 0).fullLives, materialsLeft(s, member(s, 0))]).toEqual([1, 4, stock(4, 5, 4)]);
    expect(craftView(s, member(s, 0)).rows[4]).toMatchObject({ state: 'made', missing: '' });
  });

  it('shows all eight to someone with nothing, and where to look', () => {
    const view = craftView(createAdventure(1), member(createAdventure(1), 0));
    expect(view.rows.map((r) => [r.name, r.state])).toEqual(['Master rounds', 'Power core', 'Winged boots', 'Snowshoes', 'Plate armour', 'Guardian helmet', 'Heat cloak', 'Obsidian boots'].map((n) => [n, 'missing']));
    expect(view.note).toMatch(/vaults/i);
    expect(craftView({ stock: stock(1, 0, 0), mode: 'group' }, member(createAdventure(1), 0)).note).toMatch(/every piece once/);
  });

  it('works only next to him, for the living, while playing', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    s.stock = stock(6, 5, 5);
    const possible = () => [atCraftsman(s, me), (craftFrom(s, input(key('snowshoes')), me), countOf(me, 'snowshoes'))];
    put(s, 0, at(200, 900));
    expect(possible()).toEqual([false, 0]);
    put(s, 0, at(shopAt.x, shopAt.y));
    me.out = true;
    expect(possible()).toEqual([false, 0]);
    me.out = false;
    s.phase = 'lost';
    expect(possible()).toEqual([false, 0]);
    s.phase = 'playing';
    expect(possible()).toEqual([true, 1]);
  });

  it('is opened and closed like a shop, with E or the Craft button', () => {
    const s = createAdventure(1);
    put(s, 0, at(shopAt.x, shopAt.y));
    const none = { menu: false, close: false, inventory: false, map: false, shop: false };
    const press = { ...none, shop: true };
    expect(adventureButtons(true, s, member(s, 0)).shop).toBe('Craft');
    expect(panelAfter(null, press, s, false, true)).toBe('craft');
    expect(panelAfter('craft', press, s, false, true)).toBeNull();
    expect(panelAfter('craft', none, s, false, true)).toBe('craft');
    expect(panelAfter('craft', { ...none, close: true }, s, false, true)).toBeNull();
    expect(panelAfter('craft', { ...none, menu: true }, s, false, true)).toBe('menu');
    expect(panelAfter('craft', none, s, false, false)).toBeNull();
    expect(panelAfter(null, press, s, true, false)).toBe('shop');
    expect(panelAfter(null, press, s, false, false)).toBeNull();
    for (const open of ['menu', 'map', 'inventory'] as const) expect(panelAfter(open, press, s, false, true)).toBe(open);
  });
});

describe('Recipes', () => {
  it('eight steel, seven crystals and seven feathers are enough for everything, and the world has one more of each', () => {
    const s = createAdventure(1);
    s.stock = stock(8, 7, 7);
    for (const kind of CRAFTED_KINDS) make(s, kind);
    const me = member(s, 0);
    expect([me.items, me.crafted, materialsLeft(s, me)]).toEqual([CRAFTED_KINDS.map(powerUpNumber), [...CRAFTED_KINDS], stock(0, 0, 0)]);
    expect(stockOf(theWorld()!.items)).toEqual(stock(6, 5, 5));
  });
});

describe('Crafted damage', () => {
  /** The health that the boss loses with each of these shots from nearby. */
  const losses = (s: GameState, shots: number): number[] => {
    const me = put(s, 0, at(1300, 640, 'field'));
    return Array.from({ length: shots }, () => {
      const before = s.bosses[0]!.hp;
      me.fireCooldownTicks = 0;
      Object.assign(s.bosses[0]!, at(1500, 640, 'field'));
      me.invulnerableTicks = 1e6;
      me.x = at(1300, 0, 'field').x;
      me.y = 640;
      const shot = me.shotsFired;
      for (let t = 0; t < 60 && s.bosses[0]!.hp === before; t++) run(s, me.shotsFired === shot ? { fire: true, aim: { x: s.bosses[0]!.x, y: s.bosses[0]!.y } } : {});
      return before - s.bosses[0]!.hp;
    });
  };

  it('Master rounds give 6 more', () => {
    const s = createAdventure(1);
    wear(member(s, 0), 'damage', 'damage', 'damage', 'damage', 'master-rounds');
    expect(losses(s, 1)).toEqual([11]);
  });

  it('with a Power core the fourth shot does three times as much, and is marked', () => {
    const s = createAdventure(1);
    wear(member(s, 0), 'damage', 'damage', 'damage', 'damage', 'master-rounds', 'power-core');
    expect(losses(s, 4)).toEqual([11, 11, 11, 33]);
    expect(losses(s, 4)).toEqual([11, 11, 11, 33]);
  });
});

describe('Crafted speed', () => {
  const speed = (s: GameState, from: Vec, ticks = 20) => {
    const me = put(s, 0, from);
    run(s, { right: true }, ticks);
    return ((me.x - from.x) / ticks) * TICKS_PER_SECOND;
  };

  it('Winged boots come on top of 5 buffs, and only one pair of boots works', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    wear(me, 'speed', 'speed', 'speed', 'speed', 'speed', 'speed', 'winged-boots');
    expect(walkFactor(me)).toBeCloseTo(1.75);
    expect(speed(s, at(200, 400))).toBeCloseTo(PLAYER_SPEED * 1.75);
    wear(me, 'snowshoes');
    expect(speed(s, at(200, 400))).toBeCloseTo(PLAYER_SPEED * 1.6);
  });

  it("with Snowshoes deep snow doesn't slow", () => {
    const s = createAdventure(1);
    const snow = at(1050, 800);
    expect(groundAt(s, snow)).toBe('snow');
    const slow = speed(s, snow);
    wear(member(s, 0), 'snowshoes');
    expect(speed(s, snow)).toBeCloseTo(speed(s, at(200, 400)));
    expect(slow).toBeLessThan(speed(s, snow) * 0.8);
  });

  it('with every speed bonus nobody gets into a wall, a block or a closed gate', () => {
    useRooms({
      shop: roomFile(960, 640, [
        start(200, 320), exit(90, 90), wall(400, 0, 20, 200), wall(400, 300, 20, 340), gate('a', 400, 200, 20, 100), lever('a', 200, 560), lever('a', 800, 560),
        block('p', 600, 200), spot('p', 720, 200), puzzleDoor('p', 860, 0, 20, 120), craftsman(300, 100), item('steel', 320, 400), item('steel', 320, 440), item('crystal', 320, 480),
      ]),
    });
    expect(worldMistakes()).toEqual([]);
    const s = createAdventure(5);
    const me = member(s, 0);
    wear(me, 'speed', 'speed', 'speed', 'speed', 'speed', 'hunter-boots', 'dash');
    Object.assign(me, { merged: { 'hunter-boots': 'winged-boots' }, gems: { 'hunter-boots': 2 }, points: { ...me.points, speed: 5 } });
    expect(walkFactor(me)).toBeCloseTo(2.35);
    me.speedBoostTicks = 1e6;
    let random = 7;
    const next = (n: number) => (random = (random * 48271) % 2147483647) % n;
    let keys: Partial<InputState> = {};
    for (let t = 0; t < 60 * TICKS_PER_SECOND; t++) {
      if (t % 25 === 0) keys = { left: next(2) === 0, right: next(2) === 0, up: next(2) === 0, down: next(2) === 0 };
      if (t % 900 === 0) put(s, 0, t % 1800 === 0 ? at(200, 320) : at(700, 400));
      run(s, { ...keys, dash: t % 240 === 0 });
      const inside = s.walls.find((w) => distanceToRect(me, w) < PLAYER_RADIUS - 0.01);
      if (inside) throw new Error(`inside ${JSON.stringify(inside)} at ${me.x}, ${me.y} in tick ${t}`);
    }
  });
});

describe('Crafted defence', () => {
  it('Plate armour gives 2 lives, and 2 more as the most', () => {
    const s = createAdventure(1);
    const me = Object.assign(member(s, 0), { lives: 3, fullLives: 5 });
    s.stock = stock(2, 0, 1);
    make(s, 'plate-armour');
    expect([me.lives, me.fullLives]).toEqual([5, 7]);
  });

  it.each([['alone', []], ['with the shield power', ['shield']]] as const)('a Guardian helmet takes a hit, and is back after 15 seconds, %s', (_, more) => {
    const s = createAdventure(1);
    const me = put(s, 0, at(400, 500));
    wear(me, ...more);
    s.stock = stock(0, 1, 1);
    make(s, 'guardian-helmet');
    run(s, {}, 2);
    expect(me.shielded).toBe(true);
    me.invulnerableTicks = 0;
    s.shooterShots = [{ x: me.x, y: me.y, vx: 1, vy: 0 }];
    run(s);
    expect([me.lives, me.shielded]).toEqual([2, false]);
    run(s, {}, 15 * TICKS_PER_SECOND - 2);
    expect(me.shielded).toBe(false);
    run(s, {}, 3);
    expect(me.shielded).toBe(true);
  });
});

describe('Crafted items stay', () => {
  it('with who made them when they die and are brought back', () => {
    const s = group('Ana', 'Ben');
    s.stock = stock(6, 5, 5);
    for (const kind of CRAFTED_KINDS) make(s, kind);
    const me = member(s, 0);
    const before = itemsOnGround(s).length;
    die(s);
    expect([itemsOnGround(s).length, me.items.length]).toEqual([before, 6]);
    wear(member(s, 1), 'heart');
    put(s, 1, me);
    run(s, {}, 2);
    expect([me.out, me.items.length, me.crafted.length, materialsLeft(s, me)]).toEqual([false, 6, 6, stock(0, 0, 0)]);
  });
});

describe('Craftsman in a room file', () => {
  const mistakes = (objects: TestObject[], more: Record<string, string> = {}) => {
    useRooms({ a: roomFile(1920, 1280, [start(200, 200), exit(1800, 1200), ...objects]), ...more });
    return worldMistakes();
  };
  const enough = [item('steel', 400, 100), item('steel', 440, 100), item('feather', 480, 100)];

  it('follows the rules for a shop', () => {
    expect(mistakes([craftsman(600, 600), ...enough])).toEqual([]);
    expect(mistakes([craftsman(600, 600), ...enough, wall(590, 590, 40, 40)])[0]).toMatch(/the craftsman at \(600, 600\)/);
    expect(mistakes([craftsman(600, 600), shop(700, 600), ...enough])[0]).toMatch(/120/);
    expect(mistakes([craftsman(600, 600), shop(725, 600), ...enough])).toEqual([]);
  });

  it("can't be in an arena", () => {
    const arena = roomFile(1920, 1280, [marked(teleport('T1', 200, 200, 'a/T1')), wall(900, 600, 40, 40), craftsman(600, 600), enemy('laser-boss', 1400, 600)]);
    expect(mistakes([teleport('T1', 400, 400, 'b/T1'), ...enough], { b: arena })[0]).toMatch(/^b: the craftsman can't be in the room of the laser-boss/);
  });

  it('material without a craftsman, or a craftsman without enough, is a mistake', () => {
    expect(mistakes([item('steel', 400, 100)])).toEqual(['The world has steel, but no craftsman who makes something of it.']);
    expect(mistakes([craftsman(600, 600), item('steel', 400, 100)])).toEqual(['The world has a craftsman, but not enough steel, crystals and feathers for anything he makes.']);
  });

  it('a material can be left by a boss like other items', () => {
    const arena = roomFile(1920, 1280, [teleport('T1', 200, 200, 'a/T1'), wall(900, 600, 40, 40), enemy('laser-boss', 1400, 600), appears(item('crystal', 1000, 800), 'boss-defeated'), appears(item('feather', 1100, 800), 'boss-defeated')]);
    expect(mistakes([teleport('T1', 400, 400, 'b/T1'), craftsman(600, 600)], { b: arena })).toEqual([]);
  });
});

it('tells players at a puzzle door and at a stuck block what is going on', () => {
  useRooms({
    shop: roomFile(960, 640, [
      start(200, 320), exit(90, 90), puzzleDoor('p', 500, 0, 20, 640), item('speed', 800, 300),
      block('p', 200, 200), spot('p', 320, 200), wall(240, 160, 40, 40),
    ]),
  });
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(1);
  const me = put(s, 0, at(470, 320));
  expect(adventureHint(s, me)).toBe('Locked. A puzzle in this room opens it.');
  put(s, 0, at(200 - PLAYER_RADIUS, 220));
  run(s, { right: true }, 20);
  expect(s.puzzles[0]!.blocks![0]).toMatchObject({ x: 240 });
  put(s, 0, at(260, 240 + PLAYER_RADIUS));
  run(s, { up: true }, TICKS_PER_SECOND / 2);
  expect(adventureHint(s, me)).toBeNull();
  run(s, { up: true }, TICKS_PER_SECOND);
  expect(adventureHint(s, me)).toMatch(/blocks go back/);
  expect(MATERIALS).toHaveLength(6);
});
