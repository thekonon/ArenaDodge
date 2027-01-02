import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PLAYER_SPEED, TICKS_PER_SECOND } from '../game/constants';
import { addMember, removeMember, returnMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, PlayerRole } from '../game/types';
import { asks, craftView, mergeView, pressMerge } from '../ui/craftWindow';
import { inventoryLines, slotLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { ARMOUR, isArmour, tierOf } from './armour';
import { countOf, extraDamage, fireRateFactor, hasShieldPower, type NumberedKind, ownedOf, powerUpNumber, walkFactor, wears } from './carried';
import { craftState } from './crafting';
import { armourLives, slotOf, useGear } from './gear';
import { findGift, give, giveAll } from './gifts';
import { resetItems } from './items';
import { armourFor, MERGE_KINDS, MERGE_PRICE, type MergeKind, mergeRefusal, togetherText } from './merging';
import { noStock, RECIPES } from './recipes';
import { type ArmourKind, CRAFTED_KINDS, GEAR_SLOTS, LEATHER_KINDS } from './room';
import { unpackAdventure, packAdventure } from './save';
import { craftsman, exit, ground, item, mapProps, roomFile, start } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/** Enough for the crafters, or the rooms would have a mistake. */
const MATERIAL = [...Array(5).fill('hide'), ...Array(4).fill('iron')].map((k: string, i) => item(k, 100 + i * 55, 200));
const ROLES: PlayerRole[] = ['hunter', 'mage', 'warrior'];
const PLACE = { hunter: 400, mage: 600, warrior: 800 };
beforeEach(() => {
  useRooms({
    a: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), ...ROLES.map((r) => craftsman(PLACE[r], 900, r)), craftsman(1000, 900), ...['leather-vest', ...Array(8).fill('steel'), ...Array(7).fill('crystal'), ...Array(7).fill('feather')].map((k: string, i) => item(k, 100 + i * 55, 100)), ...MATERIAL, ground('snow', 1400, 400, 200, 200)]),
  });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const solo = (role: PlayerRole = 'hunter') => createAdventure(1, undefined, 'solo', 'easy', role);
const run = (s: GameState, keys: Partial<InputState> = {}, i = 0) => step(s, s.players.map((_, n) => input(n === i ? keys : {})));
const have = (m: Member, ...kinds: NumberedKind[]) => (m.items = [...m.items, ...kinds.map(powerUpNumber)]);
const wear = (m: Member, kind: NumberedKind) => useGear(m, [`wear:${kind}`]);
const merge = (s: GameState, kind: string, i = 0) => {
  const m = member(s, i);
  Object.assign(m, { x: PLACE[m.role], y: 900 });
  run(s, { gear: [`merge:${kind}`] }, i);
};
/** Someone who has both, neither of them on, and money for it. */
const ready = (role: PlayerRole, kind: MergeKind, purse = MERGE_PRICE) => {
  const s = solo(role);
  const me = Object.assign(member(s, 0), { purse });
  have(me, kind, armourFor(role, kind));
  return { s, me };
};
const now = (m: Member) => [m.lives, m.fullLives];

it('everything that can be worn and is not armour of a class can be merged', () => {
  const worn = [...CRAFTED_KINDS, ...LEATHER_KINDS].filter((k) => slotOf(k) && !isArmour(k));
  expect([...MERGE_KINDS].sort()).toEqual(worn.sort());
});

describe.each(ROLES)('For the %s', (role) => {
  it.each(MERGE_KINDS)('%s goes into the piece for the same part, which is worn then and has what both give', (kind) => {
    const { s, me } = ready(role, kind, 250);
    const into = armourFor(role, kind);
    expect([ARMOUR[into].role, ARMOUR[into].slot]).toEqual([role, slotOf(kind)]);
    // What each gives on its own.
    const gives = () => [walkFactor(me), fireRateFactor(me), extraDamage(me), armourLives(me)];
    const none = gives();
    wear(me, kind);
    const first = gives();
    wear(me, into);
    const second = gives();
    merge(s, kind);
    expect([me.purse, me.worn, me.merged, countOf(me, kind), ownedOf(me, kind), wears(me, kind), wears(me, into)]).toEqual([50, { [slotOf(into)!]: into }, { [into]: kind }, 0, 1, true, true]);
    gives().forEach((n, i) => expect(n).toBeCloseTo(first[i]! + second[i]! - none[i]!));
    expect(hasShieldPower(me)).toBe(kind === 'guardian-helmet');
    // In the bag nothing of it works.
    useGear(me, [`off:${slotOf(into)}`]);
    expect([gives(), wears(me, kind), hasShieldPower(me)]).toEqual([none, false, false]);
  });
});

describe('What both give', () => {
  it('boots add up: 140% with Winged boots in Hunter\'s boots, and 210% with buffs in tier 3', () => {
    const { s, me } = ready('hunter', 'winged-boots');
    merge(s, 'winged-boots');
    expect(walkFactor(me)).toBeCloseTo(1.4);
    const mage = ready('mage', 'winged-boots');
    merge(mage.s, 'winged-boots');
    mage.me.gems = { 'mage-shoes': 2 };
    have(mage.me, ...Array<NumberedKind>(5).fill('speed'));
    expect(walkFactor(mage.me)).toBeCloseTo(2.1);
  });

  it('the shield is back after 15 seconds, and is not lost by merging', () => {
    const { s, me } = ready('hunter', 'guardian-helmet');
    wear(me, 'guardian-helmet');
    run(s);
    expect(me.shielded).toBe(true);
    merge(s, 'guardian-helmet');
    expect([me.shielded, fireRateFactor(me)]).toEqual([true, 1.15]);
    me.invulnerableTicks = 0;
    s.shooterShots = [{ x: me.x, y: me.y, vx: 1, vy: 0 }];
    run(s);
    expect([me.shielded, me.shieldTicks <= 15 * TICKS_PER_SECOND, me.shieldTicks > 14 * TICKS_PER_SECOND]).toEqual([false, true, true]);
  });

  it('deep snow does not slow down who has Snowshoes in their boots', () => {
    const speed = (kind: MergeKind) => {
      const { s, me } = ready('warrior', kind);
      merge(s, kind);
      Object.assign(me, { x: 1450, y: 500 });
      run(s, { right: true });
      return ((me.x - 1450) * TICKS_PER_SECOND) / PLAYER_SPEED / walkFactor(me);
    };
    expect(speed('snowshoes')).toBeCloseTo(1);
    expect(speed('leather-boots')).toBeLessThan(0.8);
  });

  it('heat and lava: as with the piece itself', () => {
    const heat = (role: PlayerRole, kind: MergeKind, x: number, merged: boolean) => {
      useRooms({ a: roomFile(1920, 1280, [start(200, 900), exit(1800, 1200), ...ROLES.map((r) => craftsman(PLACE[r], 900, r)), ...MATERIAL, ground('lava', 900, 500, 200, 200), ground('water', 1400, 500, 200, 200)], mapProps({ hot: true })) });
      const { s, me } = ready(role, kind);
      if (merged) merge(s, kind);
      else wear(me, kind);
      Object.assign(me, { x, y: 600, heat: 0, invulnerableTicks: 1e6 });
      for (let t = 0; t < 60; t++) run(s);
      return me.heat;
    };
    for (const [kind, x] of [['heat-cloak', 1000], ['heat-cloak', 400], ['obsidian-boots', 1000]] as const) expect(heat('mage', kind, x, true), kind).toBeCloseTo(heat('mage', kind, x, false));
  });

  it('a gem afterwards raises the armour, and the piece in it gives what it gave', () => {
    const { s, me } = ready('warrior', 'plate-armour');
    merge(s, 'plate-armour');
    expect(armourLives(me)).toBe(4);
    Object.assign(me, { lives: 3 });
    const full = me.fullLives;
    s.stock = { ...noStock(), gem: 1 };
    me.crafted = ['warrior-mail'];
    run(s, { buy3: true });
    expect([tierOf(me, 'warrior-mail'), armourLives(me), now(me)]).toEqual([2, 5, [4, full + 1]]);
  });
});

describe('Lives when merging', () => {
  it('coat on: 2 more at once', () => {
    const { s, me } = ready('hunter', 'plate-armour');
    wear(me, 'hunter-coat');
    Object.assign(me, { lives: 3, fullLives: 6 });
    merge(s, 'plate-armour');
    expect(now(me)).toEqual([5, 8]);
  });

  it('Plate armour on: the coat goes on with it, for 1 more', () => {
    const { s, me } = ready('hunter', 'plate-armour');
    wear(me, 'plate-armour');
    Object.assign(me, { lives: 7, fullLives: 7 });
    merge(s, 'plate-armour');
    expect([me.worn.body, now(me)]).toEqual(['hunter-coat', [8, 8]]);
    useGear(me, ['off:body', 'wear:hunter-coat']);
    expect(now(me)).toEqual([5, 8]);
  });

  it('taking off, dropping and picking up in any order never gives a life', () => {
    const { s, me } = ready('hunter', 'plate-armour');
    merge(s, 'plate-armour');
    Object.assign(me, { lives: 1, invulnerableTicks: 1e9 });
    const full = me.fullLives;
    let random = 5;
    const next = (n: number) => (random = (random * 48271) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      const what = next(4);
      if (what === 0) run(s, { gear: ['off:body'] });
      else if (what === 1) run(s, { gear: ['wear:hunter-coat'] });
      else if (what === 2) run(s, { drop: [powerUpNumber('hunter-coat')] });
      else run(s, { gear: ['merge:plate-armour'] });
      // Away from it, and back.
      me.x += 100;
      run(s);
      me.x -= 100;
      run(s);
      expect([me.lives, me.fullLives], `step ${i}`).toEqual([1, me.worn.body ? full : full - 3]);
    }
  });
});

describe('At the crafter', () => {
  it('200 coins, and not with fewer', () => {
    const { s, me } = ready('warrior', 'guardian-helmet', 120);
    merge(s, 'guardian-helmet');
    expect([me.purse, me.merged, mergeRefusal(me, 'guardian-helmet')]).toEqual([120, {}, 'You need 80 more coins.']);
    me.purse = 250;
    merge(s, 'guardian-helmet');
    expect([me.purse, me.merged, me.worn.head]).toEqual([50, { 'warrior-helm': 'guardian-helmet' }, 'warrior-helm']);
  });

  it('nothing happens elsewhere, for what does not fit, is not there, or is no such thing', () => {
    const asksFor = (kind: string, change: (m: Member, s: GameState) => void, x?: number) => {
      const { s, me } = ready('hunter', 'plate-armour', 1000);
      change(me, s);
      Object.assign(me, { x: x ?? PLACE.hunter, y: 900 });
      const before = structuredClone([me.items, me.worn, me.merged, me.purse, me.lives, me.fullLives]);
      run(s, { gear: [`merge:${kind}`] });
      expect([me.items, me.worn, me.merged, me.purse, me.lives, me.fullLives], `${kind} ${x}`).toEqual(before);
    };
    const nothing = () => {};
    // Nowhere near, at another class's, and at the craftsman.
    for (const x of [200, PLACE.mage, PLACE.warrior, 1000]) asksFor('plate-armour', nothing, x);
    for (const kind of ['leather-vest', 'hunter-coat', 'damage', 'pistol', '', 'toString', 'constructor']) asksFor(kind, nothing);
    // Another part of the body only.
    asksFor('plate-armour', (m) => (m.items = (['plate-armour', 'hunter-cloak'] as const).map(powerUpNumber)));
    asksFor('plate-armour', (m) => (m.items = [powerUpNumber('hunter-coat')]));
    asksFor('plate-armour', (m, s) => {
      addMember(Object.assign(s, { mode: 'group' }), 'Ben');
      m.out = true;
    });
  });

  it('each armour takes one, and two go into two', () => {
    const { s, me } = ready('mage', 'winged-boots', 1000);
    have(me, 'snowshoes', 'mage-hat', 'leather-cap');
    Object.assign(me, { x: PLACE.mage, y: 900 });
    run(s, { gear: ['merge:winged-boots', 'merge:snowshoes', 'merge:leather-cap', 'merge:leather-cap'] });
    expect([me.merged, me.purse, countOf(me, 'snowshoes')]).toEqual([{ 'mage-shoes': 'winged-boots', 'mage-hat': 'leather-cap' }, 600, 1]);
    expect(mergeRefusal(me, 'snowshoes')).toBe("In your Mage's shoes: Winged boots. Nothing else fits.");
  });

  it('what is merged can not be made, found or given again', () => {
    const { s, me } = ready('hunter', 'plate-armour', 400);
    have(me, 'leather-vest', 'hunter-hood', 'leather-cap');
    merge(s, 'plate-armour');
    s.stock = { ...noStock(), steel: 9, crystal: 9, feather: 9 };
    expect(craftState(s, me, RECIPES.find((r) => r.kind === 'plate-armour')!)).toBe('made');
    expect(give(s, me, findGift('plate-armour')!)).toContain('already have');
    const other = ready('hunter', 'leather-vest');
    merge(other.s, 'leather-vest');
    const lying = theWorld()!.items[0]!;
    Object.assign(other.me, { x: lying.x, y: lying.y });
    run(other.s);
    expect(countOf(other.me, 'leather-vest')).toBe(0);
    giveAll(s, me);
    expect([countOf(me, 'plate-armour'), me.merged]).toEqual([0, { 'hunter-coat': 'plate-armour' }]);
    giveAll(s, me);
    expect(giveAll(s, me)).toBe('You already have everything.');
  });
});

describe('A merge belongs to its player', () => {
  const pair = () => {
    const s = createAdventure(1, undefined, 'group', 'easy');
    for (const name of ['Ana', 'Ben', 'Cy']) addMember(s, name, 'hunter');
    s.players.forEach((m, i) => Object.assign(m, { x: 300, y: 300 + 300 * i, invulnerableTicks: 1e6 }));
    const ana = Object.assign(member(s, 0), { purse: 200 });
    have(ana, 'plate-armour', 'hunter-coat');
    merge(s, 'plate-armour');
    return { s, ana, ben: member(s, 1) };
  };

  it('a teammate gets the coat alone, and she has both again with it', () => {
    const { s, ana, ben } = pair();
    Object.assign(ana, { lives: 2 });
    run(s, { drop: [powerUpNumber('hunter-coat')] });
    expect([ana.worn, ana.merged, armourLives(ana)]).toEqual([{}, { 'hunter-coat': 'plate-armour' }, 0]);
    const place = { x: ana.x, y: ana.y };
    Object.assign(ana, { x: 1500, y: 1000 });
    run(s);
    Object.assign(ben, place);
    run(s);
    expect([ben.worn, ben.merged, armourLives(ben)]).toEqual([{ body: 'hunter-coat' }, {}, 1]);
    run(s, { drop: [powerUpNumber('hunter-coat')] }, 1);
    Object.assign(ben, { x: 200, y: 200 });
    run(s);
    const lives = ana.lives;
    Object.assign(ana, place);
    run(s);
    expect([ana.worn, armourLives(ana), ana.lives]).toEqual([{ body: 'hunter-coat' }, 3, lives]);
  });

  it('stays through death, leaving and coming back, and a save', () => {
    const { s, ana } = pair();
    Object.assign(ana, { lives: 1, invulnerableTicks: 0, shielded: false, shieldTicks: 1e6 });
    s.shooterShots = [{ x: ana.x, y: ana.y, vx: 1, vy: 0 }];
    run(s);
    expect([ana.out, ana.merged, ana.worn.body]).toEqual([true, { 'hunter-coat': 'plate-armour' }, 'hunter-coat']);
    const mark = removeMember(s, ana.slot, true)!;
    const later = unpackAdventure(JSON.parse(JSON.stringify(packAdventure(s))))!;
    expect(returnMember(later, mark, 'Ana')).toMatchObject({ merged: { 'hunter-coat': 'plate-armour' }, worn: { body: 'hunter-coat' } });
  });

  it('nobody has one when the adventure starts over', () => {
    const { s } = pair();
    resetItems(s);
    expect(s.players.map((m) => m.merged)).toEqual([{}, {}, {}]);
  });
});

describe('The Merge page', () => {
  it('is only at the crafter of the own class', () => {
    const { s, me } = ready('hunter', 'plate-armour');
    expect((['hunter', 'mage', 'warrior', null] as const).map((r) => craftView(s, me, r).merge !== null)).toEqual([true, false, false, false]);
  });

  it('says what goes into what, what both give, and why it is not possible', () => {
    const { me } = ready('hunter', 'plate-armour', 300);
    have(me, 'winged-boots');
    expect(mergeView(me).rows).toEqual([
      { kind: 'plate-armour', name: "Plate armour into Hunter's coat", description: 'Together: you have 3 more lives, and you attack 5% more often.', why: null },
      { kind: 'winged-boots', name: "Winged boots into Hunter's boots", description: 'Together: you walk 40% faster.', why: "First have the Hunter's boots made." },
    ]);
    me.crafted = ['hunter-boots'];
    expect(mergeView(me).rows[1]!.why).toBe("You don't have the Hunter's boots any more.");
    me.items = [];
    expect(mergeView(me)).toMatchObject({ rows: [], note: expect.stringContaining('nothing to merge') });
  });

  it.each(ROLES)('its numbers are those of the rules, for the %s in each tier', (role) => {
    for (const kind of MERGE_KINDS) {
      for (const gems of [0, 1, 2]) {
        const { s, me } = ready(role, kind);
        const into: ArmourKind = armourFor(role, kind);
        me.gems = { [into]: gems };
        const before = [armourLives(me), fireRateFactor(me), extraDamage(me), walkFactor(me)];
        merge(s, kind);
        const [lives, attacks, levels, speed] = [armourLives(me), fireRateFactor(me), extraDamage(me), walkFactor(me)].map((n, i) => n - before[i]!);
        const text = togetherText(me, kind);
        const number = (words: RegExp) => Number(words.exec(text)?.[1] ?? 0);
        expect([number(/have (\d+) more li/), number(/attack (\d+)%/), number(/is (\d+) level/), number(/walk (\d+)%/)], `${kind} ${gems}`).toEqual([lives, Math.round(attacks! * 100), levels, Math.round(speed! * 100)]);
      }
    }
  });

  it('asks before it merges: once, a double click, a second press, and too late', () => {
    const first = pressMerge(null, 'plate-armour', 1000);
    expect(first).toEqual({ asked: { kind: 'plate-armour', at: 1000 }, merges: false });
    expect(pressMerge(first.asked, 'plate-armour', 1300)).toEqual({ asked: first.asked, merges: false });
    expect(pressMerge(first.asked, 'plate-armour', 1500)).toEqual({ asked: null, merges: true });
    expect(pressMerge(first.asked, 'heat-cloak', 1500)).toEqual({ asked: { kind: 'heat-cloak', at: 1500 }, merges: false });
    expect(pressMerge(first.asked, 'plate-armour', 4100)).toEqual({ asked: { kind: 'plate-armour', at: 4100 }, merges: false });
    expect([asks(first.asked, 3900), asks(first.asked, 4000), asks(null, 0)]).toEqual([true, false, false]);
  });
});

it('the inventory names both and says what each gives, worn or not', () => {
  const { s, me } = ready('hunter', 'plate-armour');
  merge(s, 'plate-armour');
  const line = { kind: 'hunter-coat', name: "Hunter's coat + Plate armour", description: expect.stringMatching(/Tier 1 of 3: you have 1 more life.*\n\nMerged with Plate armour: you have 2 more lives\.$/s) };
  const slot = slotLines(me)[GEAR_SLOTS.indexOf('body')]!.line!;
  expect(slot).toMatchObject({ ...line, use: { kind: 'gear off:body' }, drop: powerUpNumber('hunter-coat') });
  // Other gear says that it can be merged, as long as it isn't.
  have(me, 'heat-cloak');
  expect(inventoryLines(s, me)[0]!.description).toContain('can merge it');
  me.items = me.items.slice(0, -1);
  useGear(me, ['off:body']);
  expect(inventoryLines(s, me)).toMatchObject([{ ...line, use: { kind: 'gear wear:hunter-coat' } }]);
});
