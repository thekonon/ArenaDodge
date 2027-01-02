import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, PLAYER_SPEED, TICKS_PER_SECOND } from '../game/constants';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, PlayerRole } from '../game/types';
import { createPickupNotices } from '../render/pickupNotices';
import { craftView } from '../ui/craftWindow';
import { inventoryLines, slotLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { ARMOUR, type Bonus, bonusText, MAX_TIER, WEAPON_GEMS } from './armour';
import { countOf, extraDamage, fireRateFactor, powerUpNumber, walkFactor, weaponLevel } from './carried';
import { atCraftsman, materialsLeft } from './crafting';
import { armourLives, useGear } from './gear';
import { findGift, give } from './gifts';
import { itemDescription } from './itemText';
import { leftAfter, noStock, recipesOf } from './recipes';
import { ARMOUR_KINDS, type ArmourKind } from './room';
import { craftsman, exit, item, roomFile, start, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const ROLES: PlayerRole[] = ['hunter', 'mage', 'warrior'];
const PLACE = { hunter: 400, mage: 600, warrior: 800 };
const MATERIAL = [...Array(5).fill('hide'), ...Array(4).fill('iron')] as string[];
const files = (...more: TestObject[]) => ({
  a: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), ...ROLES.map((r) => craftsman(PLACE[r], 900, r)), ...MATERIAL.map((k, i) => item(k, 100 + i * 80, 100)), wall(1500, 200, 20, 400), ...more]),
});
beforeEach(() => {
  useRooms(files());
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const all = { ...noStock(), hide: 5, iron: 4, gem: 6 };
const solo = (role: PlayerRole = 'hunter', stock = all): GameState => Object.assign(createAdventure(1, undefined, 'solo', 'easy', role), { stock });
const run = (s: GameState, keys: Partial<InputState> = {}, i = 0) => step(s, s.players.map((_, n) => input(n === i ? keys : {})));
const go = (s: GameState, role: PlayerRole, i = 0): Member => Object.assign(member(s, i), { x: PLACE[role], y: 900 });
const make = (s: GameState, kind: ArmourKind, i = 0) => {
  const { role } = ARMOUR[kind];
  go(s, role, i);
  run(s, { [`buy${recipesOf(role).findIndex((r) => r.kind === kind) + 1}`]: true }, i);
};
/** Uses a gem at the crafter of their class: on a piece of theirs, or on the weapon in hand. */
const gem = (s: GameState, kind: string, i = 0) => {
  const { role } = member(s, i);
  go(s, role, i);
  const n = recipesOf(role).findIndex((r) => r.kind === kind);
  run(s, { [`buy${(n < 0 ? 4 : n) + 1}`]: true }, i);
};

describe('The crafters of the classes', () => {
  it.each(ROLES)('the one for the %s makes its four pieces, for which 5 hide and 4 iron are enough, and they are worn at once', (role) => {
    const s = solo(role);
    const kinds = ARMOUR_KINDS.filter((k) => ARMOUR[k].role === role);
    expect(recipesOf(role).map((r) => r.kind)).toEqual(kinds);
    for (const kind of kinds) make(s, kind);
    const me = member(s, 0);
    expect(Object.values(me.worn).sort()).toEqual([...kinds].sort());
    expect([materialsLeft(s, me), me.purse]).toEqual([{ ...noStock(), gem: 6 }, 0]);
    expect(Object.values(leftAfter(all, kinds)).every((n) => n >= 0)).toBe(true);
    // Once each.
    s.stock = { ...all, hide: 20, iron: 20, gem: 0 };
    for (const kind of kinds) make(s, kind);
    expect(me.crafted).toEqual(kinds);
  });

  it('a dropped piece can not be made again nor take a gem until its owner has it back', () => {
    const s = solo('hunter', { ...all, hide: 20, iron: 20, gem: 3 });
    const me = member(s, 0);
    make(s, 'hunter-hood');
    run(s, { drop: [powerUpNumber('hunter-hood')] });
    me.x += 35;
    run(s, { buy1: true });
    expect([me.items, me.gems, materialsLeft(s, me).gem]).toEqual([[], {}, 3]);
    expect(craftView(s, me).rows[0]).toMatchObject({ state: 'made', missing: expect.stringContaining('dropped') });
    me.x -= 35;
    run(s);
    run(s, { buy1: true });
    expect([me.worn.head, me.gems]).toEqual(['hunter-hood', { 'hunter-hood': 1 }]);
  });

  it('others can look but get nothing, whatever they send', () => {
    const s = solo('mage');
    for (const role of ['hunter', 'warrior'] as const) {
      const me = go(s, role);
      expect(atCraftsman(s, me)).toBe(true);
      for (let n = 1; n <= 8; n++) run(s, { [`buy${n}`]: true });
      run(s, { gear: ['wear:warrior-helm', 'gem:warrior-helm', 'gem:hunter-hood', 'wear:hunter-hood'] });
      expect([me.items, me.crafted, me.worn, me.gems]).toEqual([[], [], {}, {}]);
      const view = craftView(s, me);
      expect(view.rows.map((r) => r.state)).toEqual(Array(4).fill('missing'));
      expect([view.rows.length, view.note]).toEqual([4, expect.stringContaining(`Only ${role}s`)]);
    }
    expect(craftView(s, go(s, 'mage')).rows.map((r) => r.state)).toEqual([...Array(4).fill('possible'), 'gem']);
  });

  it('says what is missing, and where it is found', () => {
    const s = solo('warrior', { ...noStock(), hide: 1 });
    const view = craftView(s, go(s, 'warrior'));
    expect(view).toMatchObject({ title: "Warriors' crafter", materials: ['hide', 'iron', 'gem'] });
    expect(view.rows.map((r) => r.missing)).toEqual(['Missing: 1 iron', 'Missing: 2 iron', 'Missing: 1 hide, 1 iron', 'Missing: 1 hide', 'An upgrade gem would bring 2 more levels.']);
    expect(craftView({ ...s, stock: noStock() }, member(s, 0)).note).toContain('levels of the three kingdoms');
    make(s, 'warrior-mail');
    expect([countOf(member(s, 0), 'warrior-mail'), s.stock.hide]).toEqual([0, 1]);
  });

  it('what one finds is there for everyone, and each uses their own', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana', 'hunter');
    addMember(s, 'Ben', 'warrior');
    const notices = createPickupNotices();
    notices.update(s, member(s, 1));
    for (let i = 0; i < 9; i++) {
      Object.assign(member(s, 0), { x: 100 + i * 80, y: 100 });
      run(s);
    }
    expect(s.stock).toEqual({ ...all, gem: 0 });
    expect(notices.update(s, member(s, 1)).map((n) => n.text).sort()).toEqual(['Found for everyone: 4 iron', 'Found for everyone: 5 hide']);
    make(s, 'hunter-coat', 0);
    make(s, 'warrior-mail', 1);
    expect(s.players.map((m) => [m.worn.body, materialsLeft(s, m).hide])).toEqual([['hunter-coat', 3], ['warrior-mail', 3]]);
  });

  it('rooms with an unknown role, or with hide and nobody who uses it, are reported', () => {
    useRooms(files(craftsman(1200, 900, 'bard')));
    expect(worldMistakes().join()).toContain('has the role "bard". Roles are: hunter, mage, warrior.');
    useRooms({ a: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), item('hide', 100, 100)]) });
    expect(worldMistakes()).toEqual(['The world has hide, but no craftsman with a "role" who makes something of it.']);
    useRooms({ a: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), craftsman(800, 900, 'mage')]) });
    expect(worldMistakes().join()).toContain('the role "mage", but not enough hide and iron');
  });
});

/** As the plan says: what each piece gives in tiers 1, 2 and 3. */
const PLAN: Record<ArmourKind, Partial<Record<Bonus, number[]>>> = {
  'hunter-hood': { attacks: [0.15, 0.25, 0.35] },
  'hunter-cloak': { levels: [2, 3, 4] },
  'hunter-coat': { lives: [1, 2, 3], attacks: [0.05, 0.1, 0.15] },
  'hunter-boots': { speed: [0.15, 0.25, 0.35] },
  'mage-hat': { levels: [2, 3, 4] },
  'mage-mantle': { attacks: [0.1, 0.2, 0.3] },
  'mage-robe': { lives: [1, 2, 3] },
  'mage-shoes': { speed: [0.15, 0.25, 0.35] },
  'warrior-helm': { lives: [1, 2, 3] },
  'warrior-pauldrons': { levels: [2, 3, 4] },
  'warrior-mail': { lives: [2, 3, 4] },
  'warrior-greaves': { speed: [0.15, 0.2, 0.25] },
};

describe('Armour of a class', () => {
  it.each(ARMOUR_KINDS)('%s gives what it says in each of its three tiers, while it is worn', (kind) => {
    const s = solo(ARMOUR[kind].role);
    const me = member(s, 0);
    const { lives, fullLives } = me;
    make(s, kind);
    for (let tier = 1; tier <= 3; tier++) {
      const of = (what: Bonus) => PLAN[kind][what]?.[tier - 1] ?? 0;
      const now = [me.lives - lives, me.fullLives - fullLives, armourLives(me), fireRateFactor(me), weaponLevel(me, me.weapon), walkFactor(me)];
      [of('lives'), of('lives'), of('lives'), 1 + of('attacks'), of('levels'), 1 + of('speed')].forEach((n, i) => expect(now[i], `${kind} ${tier} ${i}`).toBeCloseTo(n));
      for (const n of Object.values(PLAN[kind]).map((t) => t[tier - 1]!)) expect(bonusText(kind, tier)).toContain(`${n < 1 ? Math.round(n * 100) : n}`);
      gem(s, kind);
    }
    // A fourth gem does nothing, and without the piece all is as before.
    expect([me.gems[kind], materialsLeft(s, me).gem]).toEqual([MAX_TIER - 1, 4]);
    useGear(me, [`off:${ARMOUR[kind].slot}`]);
    expect([me.fullLives, me.lives, fireRateFactor(me), weaponLevel(me, me.weapon), walkFactor(me)]).toEqual([fullLives, lives, 1, 0, 1]);
    // Put on again, its tier is still there.
    useGear(me, [`wear:${kind}`]);
    expect([me.fullLives - fullLives, me.lives]).toEqual([PLAN[kind].lives?.[2] ?? 0, lives]);
    expect(itemDescription({ kind })).toContain('Tier 1 of 3');
  });

  it('gives no lives for putting it on and off', () => {
    const s = solo('warrior');
    const me = member(s, 0);
    const most = me.fullLives + 3;
    make(s, 'warrior-helm');
    make(s, 'warrior-mail');
    const before = [me.lives, me.fullLives];
    expect(before).toEqual([most, most]);
    for (let i = 0; i < 3; i++) useGear(me, ['off:head', 'off:body', 'wear:warrior-helm', 'wear:warrior-mail']);
    expect(me.fullLives).toBe(most);
    expect(me.lives).toBeLessThanOrEqual(most);
  });

  it('nobody is given armour of another class', () => {
    const s = solo('mage');
    expect(give(s, member(s, 0), findGift('warrior-helm')!)).toBe("You are a Mage: only warriors can wear a Warrior's helm.");
    expect(member(s, 0).items).toEqual([]);
    expect(give(s, member(s, 0), findGift('mage-hat')!)).toBe("You now have a Mage's hat.");
  });

  it('walls stop the fastest player there can be', () => {
    const s = solo();
    make(s, 'hunter-boots');
    gem(s, 'hunter-boots');
    gem(s, 'hunter-boots');
    const me = member(s, 0);
    me.items = [...me.items, ...Array(5).fill(powerUpNumber('speed'))];
    Object.assign(me, { level: 6, points: { attacks: 0, speed: 5, mana: 0, lives: 0 } });
    expect(walkFactor(me)).toBeCloseTo(2.1);
    Object.assign(me, { x: 1200, y: 400 });
    run(s, { right: true });
    expect(me.x - 1200).toBeCloseTo((PLAYER_SPEED * 2.1) / TICKS_PER_SECOND);
    for (let t = 0; t < 120; t++) run(s, { right: true });
    expect(me.x).toBeCloseTo(1500 - PLAYER_RADIUS);
  });
});

describe('Upgrade gems', () => {
  it('make the weapon in hand two levels better each, three at most, and stay when upgrades are taken out', () => {
    const s = solo();
    const me = member(s, 0);
    me.items = [powerUpNumber('damage')];
    useGear(me, ['fit']);
    for (let n = 1; n <= 5; n++) {
      gem(s, 'pistol');
      expect(extraDamage(me)).toBe(1 + 2 * Math.min(n, WEAPON_GEMS));
    }
    expect(materialsLeft(s, me).gem).toBe(3);
    useGear(me, ['out:pistol']);
    expect([extraDamage(me), me.gems]).toEqual([6, { pistol: 3 }]);
  });

  it('are used only at the crafter of their class, as many as were found, whatever a client sends', () => {
    const s = solo('hunter', { ...all, gem: 1 });
    const me = member(s, 0);
    me.items = [powerUpNumber('shotgun'), powerUpNumber('hunter-hood')];
    const buyAll = { buy1: true, buy5: true, gear: ['gem:pistol', 'gem:hunter-hood', 'gem'] };
    for (const p of [{ x: 200, y: 900 }, { x: PLACE.mage, y: 900 }, { x: PLACE.warrior, y: 900 }]) {
      Object.assign(me, p);
      run(s, buyAll);
      expect(me.gems).toEqual({});
    }
    go(s, 'hunter');
    for (let n = 0; n < 8; n++) run(s, { buy5: true });
    expect([me.gems, materialsLeft(s, me).gem]).toEqual([{ pistol: 1 }, 0]);
  });

  it('raise a piece that is not worn too, but its life counts only when it is', () => {
    const s = solo('warrior');
    const me = member(s, 0);
    make(s, 'warrior-mail');
    Object.assign(me, { lives: 3 });
    const most = me.fullLives;
    gem(s, 'warrior-mail');
    expect([me.lives, me.fullLives]).toEqual([4, most + 1]);
    useGear(me, ['off:body']);
    const without = [me.lives, me.fullLives];
    gem(s, 'warrior-mail');
    expect([me.lives, me.fullLives, me.gems]).toEqual([...without, { 'warrior-mail': 2 }]);
  });

  it("go into a weapon of all classes at one's own crafter", () => {
    const s = solo('warrior');
    Object.assign(member(s, 0), { items: [powerUpNumber('google-blaster')], weapon: 'google-blaster' });
    gem(s, 'google-blaster');
    expect(weaponLevel(member(s, 0), 'google-blaster')).toBe(2);
  });

  it('count once for each player of a group', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana', 'hunter');
    addMember(s, 'Ben', 'warrior');
    s.stock = { ...all, gem: 1 };
    gem(s, 'pistol', 0);
    expect(s.players.map((m) => materialsLeft(s, m).gem)).toEqual([0, 1]);
    gem(s, 'knife', 1);
    expect(s.players.map((m) => m.gems)).toEqual([{ pistol: 1 }, { knife: 1 }]);
  });

  it('have a button at the crafter that says what happens, and none in the bag', () => {
    const s = solo('hunter', { ...all, gem: 3 });
    const me = member(s, 0);
    make(s, 'hunter-coat');
    const rows = () => craftView(s, me).rows.map((r) => [r.kind, r.state, r.missing]);
    expect(rows().slice(2)).toEqual([['hunter-coat', 'gem', 'A gem: tier 2.'], ['hunter-boots', 'possible', ''], ['pistol', 'gem', 'A gem: 2 more levels.']]);
    expect(inventoryLines(s, me).find((l) => l.kind === 'gem')).toMatchObject({ name: 'Upgrade gem', count: 3, use: null });
    expect(itemDescription({ kind: 'gem' })).toContain('The crafter of your class');
    expect(JSON.stringify(slotLines(me))).not.toContain('gear gem');
    gem(s, 'hunter-coat');
    gem(s, 'hunter-coat');
    gem(s, 'pistol');
    expect(rows().slice(2)).toEqual([['hunter-coat', 'made', 'Tier 3 is the highest.'], ['hunter-boots', 'possible', ''], ['pistol', 'made', 'An upgrade gem would bring 2 more levels.']]);
    expect(inventoryLines(s, me).some((l) => l.kind === 'gem')).toBe(false);
    expect(slotLines(me).find((l) => l.line?.kind === 'hunter-coat')!.line!.description).toContain('Tier 3 of 3');
    expect(craftView(s, me, 'mage')).toMatchObject({ rows: [{ state: 'missing' }, { state: 'missing' }, { state: 'missing' }, { state: 'missing' }], note: expect.stringContaining('The crafter for hunters is close by, and also uses your gems.') });
  });

  it('stay with their owner when they die', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana', 'hunter');
    addMember(s, 'Ben', 'warrior');
    s.stock = all;
    make(s, 'hunter-coat');
    gem(s, 'hunter-coat');
    const me = Object.assign(member(s, 0), { lives: 1, invulnerableTicks: 0 });
    s.shooterShots = [{ x: me.x, y: me.y, vx: 1, vy: 0 }];
    run(s);
    expect([me.out, me.worn.body, me.gems]).toEqual([true, 'hunter-coat', { 'hunter-coat': 1 }]);
  });
});

it('the sample world has the crafters, 6 hide and 6 iron lying openly in the 12 levels, and a gem from each of the six bosses', () => {
  useRooms(null);
  const world = theWorld()!;
  const at = (kind: string) => world.items.filter((i) => i.kind === kind);
  const id = (p: { x: number }) => world.rooms.find((r) => p.x >= r.x && p.x < r.x + r.w)!.id;
  const levels = ['blast', 'grass', 'laser'].flatMap((k) => [1, 2, 3, 4].map((n) => `${k}-${n}`));
  expect([...at('hide'), ...at('iron')].map(id).sort()).toEqual(levels);
  expect([at('hide').length, at('iron').length]).toEqual([6, 6]);
  expect([...at('hide'), ...at('iron')].every((i) => i.guard === null)).toBe(true);
  expect(at('gem').map((i) => [id(i), i.guard !== null]).sort()).toEqual(['blast-arena', 'grass-arena', 'ice-arena', 'laser-arena', 'lava-arena', 'throne'].map((r) => [r, true]));
  expect(world.craftsmen.filter((c) => c.role).map((c) => [id(c), c.role])).toEqual(ROLES.map((r) => ['start', r]));
});
