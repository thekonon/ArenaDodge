import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, PlayerRole } from '../game/types';
import { upgradeLine, weaponLine } from '../render/adventureHud';
import { inventoryLines, slotLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { countOf, extraDamage, fireRateFactor, type NumberedKind, powerUpNumber, walkFactor } from './carried';
import { gainCrafted } from './crafting';
import { useGear, wearNew } from './gear';
import { findGift, give, giveAll } from './gifts';
import { itemsOnGround } from './items';
import { exit, item, roomFile, start } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

const LYING = ['leather-boots', 'shotgun', 'shotgun', 'sword', 'google-blaster', 'leather-vest', 'damage'];
beforeEach(() => {
  useRooms({ a: roomFile(1920, 640, [start(200, 500), exit(1800, 500), ...LYING.slice(0, 6).map((k, i) => item(k, 200 + 200 * i, 100))]) });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const solo = (role: PlayerRole = 'hunter') => createAdventure(1, undefined, 'solo', 'easy', role);
const run = (s: GameState, keys: Partial<InputState> = {}) => step(s, s.players.map((_, i) => input(i === 0 ? keys : {})));
/** Walks onto the n-th thing that lies there, and away again. */
const take = (s: GameState, n: number, i = 0) => {
  const m = member(s, i);
  const at = theWorld()!.items[n]!;
  Object.assign(m, { x: at.x, y: at.y });
  run(s);
  Object.assign(m, { x: at.x, y: 400 });
  run(s);
};
const have = (m: Member, ...kinds: NumberedKind[]) => (m.items = [...m.items, ...kinds.map(powerUpNumber)]);

describe('Finding weapons and gear', () => {
  it('only the own class takes a weapon, one of each, and it stays there for the others', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana', 'hunter');
    addMember(s, 'Ben', 'warrior');
    addMember(s, 'Cy', 'hunter');
    const lying = itemsOnGround(s).length;
    for (const n of [1, 2, 3]) for (const i of [0, 1, 2]) take(s, n, i);
    expect(s.players.map((m) => [countOf(m, 'shotgun'), countOf(m, 'sword')])).toEqual([[1, 0], [0, 1], [1, 0]]);
    for (const i of [0, 1, 2]) take(s, 4, i);
    expect(s.players.map((m) => countOf(m, 'google-blaster'))).toEqual([1, 1, 1]);
    expect(itemsOnGround(s)).toHaveLength(lying);
    // Into the bag, not into the hands.
    expect(s.players.map((m) => m.weapon)).toEqual(['pistol', 'knife', 'pistol']);
  });

  it('gear goes on at once if its slot is empty, and into the bag if not', () => {
    const s = solo();
    const me = member(s, 0);
    take(s, 0);
    expect([me.worn, walkFactor(me)]).toEqual([{ boots: 'leather-boots' }, 1.1]);
    gainCrafted(me, 'winged-boots');
    expect([me.worn, walkFactor(me)]).toEqual([{ boots: 'winged-boots' }, 1.25]);
    have(me, 'obsidian-boots');
    wearNew(me, 'obsidian-boots', false);
    expect(me.worn.boots).toBe('winged-boots');
    expect(inventoryLines(s, me).map((l) => l.kind)).toEqual(['obsidian-boots', 'leather-boots']);
  });
});

describe('Wearing', () => {
  it('cap and pads work while they are worn', () => {
    const me = member(solo('warrior'), 0);
    have(me, 'leather-cap', 'shoulder-pads');
    expect([fireRateFactor(me), extraDamage(me)]).toEqual([1, 0]);
    useGear(me, ['wear:leather-cap', 'wear:shoulder-pads']);
    expect([fireRateFactor(me), extraDamage(me)]).toEqual([1.1, 1]);
    useGear(me, ['off:head', 'off:shoulders']);
    expect([fireRateFactor(me), extraDamage(me), me.worn]).toEqual([1, 0, {}]);
  });

  it('nobody heals by changing armour', () => {
    const s = solo();
    const me = member(s, 0);
    take(s, 5);
    expect([me.lives, me.fullLives]).toEqual([3, 3]);
    useGear(me, ['off:body']);
    expect([me.lives, me.fullLives]).toEqual([2, 2]);
    useGear(me, ['wear:leather-vest', 'wear:leather-vest']);
    expect([me.lives, me.fullLives]).toEqual([2, 3]);
    gainCrafted(me, 'plate-armour');
    expect([me.lives, me.fullLives, me.worn.body]).toEqual([4, 4, 'plate-armour']);
  });

  it('without the Guardian helmet its shield is gone', () => {
    const me = member(solo(), 0);
    gainCrafted(me, 'guardian-helmet');
    me.shielded = true;
    useGear(me, ['off:head']);
    expect(me.shielded).toBe(false);
  });
});

describe('Upgrades', () => {
  it('work only in a weapon, stay in it, and come out again for another one', () => {
    const s = solo();
    const me = member(s, 0);
    have(me, 'shotgun', 'damage', 'damage', 'heavy-rounds');
    expect([extraDamage(me), weaponLine(me), upgradeLine(me, false), upgradeLine(me, true)]).toEqual([0, 'Pistol', 'U: use 3 upgrades', 'Upgrade button: use 3 upgrades']);
    run(s, { gear: ['fit'] });
    expect([extraDamage(me), weaponLine(me), upgradeLine(me, false)]).toEqual([5, 'Pistol +5', null]);
    run(s, { gear: ['next'] });
    expect([me.weapon, extraDamage(me)]).toEqual(['shotgun', 0]);
    run(s, { gear: ['out:pistol', 'fit:damage'] });
    expect([extraDamage(me), countOf(me, 'heavy-rounds')]).toEqual([2, 1]);
    run(s, { gear: ['next', 'next', 'next'] });
    expect([me.weapon, extraDamage(me)]).toEqual(['pistol', 0]);
  });

  it('stay in the weapon of someone who dies', () => {
    const s = solo();
    const me = member(s, 0);
    have(me, 'damage', 'master-rounds');
    useGear(me, ['fit']);
    Object.assign(me, { lives: 1, invulnerableTicks: 0 });
    s.shooterShots = [{ x: me.x, y: me.y, vx: 1, vy: 0 }];
    run(s);
    expect([s.phase, extraDamage(me), s.dropped]).toEqual(['lost', 7, []]);
  });

  it('a request for what someone does not have does nothing', () => {
    const me = member(solo(), 0);
    have(me, 'sword', 'speed');
    const before = structuredClone(me);
    useGear(me, ['hold:sword', 'hold:spear', 'hold:toString', 'wear:winged-boots', 'wear:speed', 'wear:constructor', 'off:head', 'off:nose', 'out:sword', 'out:pistol', 'fit', 'fit:speed', 'next', 'dance', '']);
    expect(me).toEqual(before);
  });

  it('a change of weapons is no shortcut to the next shot', () => {
    const s = solo();
    const me = member(s, 0);
    have(me, 'google-blaster');
    useGear(me, ['hold:google-blaster']);
    run(s, { fire: true });
    for (let t = 0; t < 118; t++) run(s, { fire: true, gear: t === 0 ? ['next'] : [] });
    expect([me.weapon, me.shotsFired]).toEqual(['pistol', 1]);
    run(s, { fire: true });
    run(s, { fire: true });
    expect(me.shotsFired).toBe(2);
  });
});

describe('The bag', () => {
  it('shows five slots, the weapon with its numbers, and not among the items what is in use', () => {
    const s = solo('mage');
    const me = member(s, 0);
    expect(slotLines(me).map((l) => [l.label, l.line?.name ?? null])).toEqual([['Head', null], ['Shoulders', null], ['Body', null], ['Boots', null], ['Weapon', 'Magic wand']]);
    expect(inventoryLines(s, me)).toEqual([]);
    have(me, 'fire-staff', 'damage', 'damage');
    expect(inventoryLines(s, me).map((l) => [l.name, l.count, l.use?.label])).toEqual([['Damage', 2, 'Put into your Magic wand'], ['Fire staff', 1, 'Take in hand']]);
    useGear(me, ['hold:fire-staff', 'fit']);
    expect(slotLines(me)[4]!.line).toMatchObject({ name: 'Fire staff', use: { kind: 'gear out:fire-staff' } });
    expect(slotLines(me)[4]!.line!.description).toContain('Level 2: 21 damage per hit, 6 around it. 2 upgrades inside.');
    expect(inventoryLines(s, me).map((l) => [l.name, l.use?.kind])).toEqual([['Magic wand', 'gear hold:wand']]);
    useGear(me, ['hold:wand']);
    expect(inventoryLines(s, me)[0]!.description).toContain('2 upgrades are inside.');
  });
});

describe('Commands', () => {
  it('give a weapon to its class only, and everything of it at once', () => {
    const me = member(solo('mage'), 0);
    const s = solo('mage');
    expect(give(s, me, findGift('sword')!, 'Ana')).toBe('Ana is a Mage: only warriors can use a Sword.');
    expect(give(s, me, findGift('google-blaster')!)).toBe('You now have the Google blaster.');
    expect(give(s, me, findGift('google-blaster')!)).toMatch(/already have/);
    giveAll(s, me);
    expect((['storm-staff', 'fire-staff', 'google-blaster', 'sword', 'shotgun'] as const).map((k) => countOf(me, k))).toEqual([1, 1, 1, 0, 0]);
    useGear(me, ['fit']);
    expect(giveAll(s, me)).toBe('You already have everything.');
  });
});
