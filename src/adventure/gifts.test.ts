import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { DEFAULT_PROGRESS } from '../game/state';
import { step } from '../game/step';
import { addMember } from '../game/group';
import { input, member } from '../game/testUtils';
import type { GameState } from '../game/types';
import { ARMOUR, isArmour } from './armour';
import { ARMS, canUse, isWeapon } from './arms';
import { createPickupNotices } from '../render/pickupNotices';
import { createAdventure } from './adventure';
import { materialsLeft } from './crafting';
import { CRAFTED_KINDS, isMaterial } from './room';
import { countOf, extraDamage, fireRateFactor, itemOf, powerUpNumber, walkFactor } from './carried';
import { findGift, gifts, giftList, give, giveAll } from './gifts';
import { FUSE_TICKS, itemsOnGround, leaveItems } from './items';
import { itemName, itemPhrase } from './itemText';
import { cracked, door, exit, item, roomFile, start, testRooms } from './testRooms';
import { theWorld, useRooms } from './theWorld';

afterEach(() => useRooms(null));
const room = (...objects: Parameters<typeof roomFile>[2]) => useRooms({ a: roomFile(1920, 640, [start(200, 320), exit(1800, 320), ...objects]) });
const run = (s: GameState, keys: Parameters<typeof input>[0] = {}, ticks = 1) => {
  for (let i = 0; i < ticks; i++) step(s, input(keys));
};
const get = (s: GameState, id: string, i = 0, who = '') => give(s, member(s, i), findGift(id)!, who);

describe('Item ids', () => {
  it('kinds that are all alike have theirs whatever is in the world, and keys and letters get one from their name', () => {
    useRooms(testRooms());
    expect(gifts().map((g) => g.id)).toEqual(['speed', 'attack-speed', 'damage', 'piercing', 'heavy-rounds', 'shield', 'life', 'heart', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'shotgun', 'sniper-rifle', 'storm-staff', 'fire-staff', 'sword', 'spear', 'google-blaster', 'leather-cap', 'shoulder-pads', 'leather-vest', 'leather-boots', 'master-rounds', 'power-core', 'winged-boots', 'snowshoes', 'plate-armour', 'guardian-helmet', 'heat-cloak', 'obsidian-boots', 'hunter-hood', 'hunter-cloak', 'hunter-coat', 'hunter-boots', 'mage-hat', 'mage-mantle', 'mage-robe', 'mage-shoes', 'warrior-helm', 'warrior-pauldrons', 'warrior-mail', 'warrior-greaves', 'steel', 'crystal', 'feather', 'hide', 'iron', 'gem', 'health-potion', 'mana-potion']);
    room(item('key', 300, 100, 'Laser key'), item('letter', 400, 100, "Ána's note!", 'x'), item('speed', 500, 100));
    expect(gifts().slice(55).map((g) => g.id)).toEqual(['laser-key', 'ána-s-note']);
  });

  it('the same id is never given twice, except to keys of one name', () => {
    room(item('letter', 300, 100, 'Torn note', 'a'), item('letter', 400, 100, 'Torn note', 'b'), item('key', 500, 100, 'Turret'), item('key', 600, 100, 'Turret'), item('letter', 700, 100, 'Turret-2', 'c'), item('letter', 800, 100, '!?', 'd'));
    expect(gifts().slice(55).map((g) => g.id)).toEqual(['torn-note', 'torn-note-2', 'turret-2', 'turret-2-2', 'letter']);
    expect(findGift('torn-note-2')!.item.text).toBe('b');
    expect(findGift('turret')!.item.kind).toBe('turret');
    expect(findGift(' TURRET-2 ')!.item.kind).toBe('key');
  });

  it("each item of the game's own world is in the list, with its name and what it does", () => {
    const lines = giftList().split('\n');
    expect(lines).toHaveLength(gifts().length);
    expect(lines[0]).toMatch(/^speed +Movement speed +You walk 10% faster/);
    for (const { kind, name } of theWorld()!.items) if (kind === 'key' || kind === 'letter') expect(giftList()).toContain(name);
    expect(new Set(gifts().map((g) => g.id)).size).toBe(gifts().length);
    expect(findGift('laser-key')!.item.name).toBe('Laser key');
  });
});

describe('Giving', () => {
  it('the numbers of older kinds stay as they were', () => {
    expect((['damage', 'attack-speed', 'speed', 'shield', 'life', 'heart'] as const).map(powerUpNumber)).toEqual([1000, 1001, 1002, 1003, 1004, 1005]);
  });

  it("each item of the game's own world can be given, is carried, and shows its message", () => {
    for (const gift of gifts().filter((g) => !isMaterial(g.item.kind))) {
      const { kind } = gift.item;
      const s = createAdventure(1, undefined, 'solo', 'easy', (isWeapon(kind) && ARMS[kind].role) || (isArmour(kind) && ARMOUR[kind].role) || 'hunter');
      const me = member(s, 0);
      const notices = createPickupNotices();
      notices.update(s, me);
      expect(give(s, me, gift)).toBe(`You now have ${itemPhrase(gift.item)}.`);
      const texts = notices.update(s, me).map((n) => n.text);
      const text = texts.find((x) => x === `You have ${itemPhrase(gift.item)}`) ?? texts.at(-1);
      if (gift.id === 'life') expect([me.lives, me.fullLives, me.items, text]).toEqual([3, 3, [], '1 extra life']);
      else expect([countOf(me, gift.item.kind), text]).toEqual([1, `You have ${itemPhrase(gift.item)}`]);
      run(s, {}, 5);
      expect(me.items).toHaveLength(gift.id === 'life' ? 0 : 1);
    }
  });

  it('a crafted item works as if made, and uses no material', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    s.stock = { steel: 1, crystal: 0, feather: 2, hide: 0, iron: 0, gem: 0 };
    for (const id of CRAFTED_KINDS) {
      expect(get(s, id)).toMatch(/^You now have/);
      const { items } = me;
      expect(get(s, id)).toMatch(/^You already have .*: another would do nothing\.$/);
      expect(me.items).toBe(items);
    }
    useGear(me, ['fit', 'wear:winged-boots']);
    expect([materialsLeft(s, me), me.crafted, me.fullLives, walkFactor(me), extraDamage(me)]).toEqual([{ steel: 1, crystal: 0, feather: 2, hide: 0, iron: 0, gem: 0 }, [], 4, 1.25, 6]);
  });

  it('material is for the whole group', () => {
    const s = createAdventure(1, DEFAULT_PROGRESS, 'group');
    for (const name of ['Ana', 'Ben']) addMember(s, name);
    const notices = createPickupNotices();
    notices.update(s, member(s, 1));
    expect(get(s, 'steel', 0, 'Ana')).toBe('Everyone in the group now has a piece of steel more.');
    get(s, 'feather');
    get(s, 'feather');
    expect(s.players.map((m) => [materialsLeft(s, m), m.items])).toEqual([[{ steel: 1, crystal: 0, feather: 2, hide: 0, iron: 0, gem: 0 }, []], [{ steel: 1, crystal: 0, feather: 2, hide: 0, iron: 0, gem: 0 }, []]]);
    expect(notices.update(s, member(s, 1)).map((n) => n.text)).toEqual(['Found for everyone: 2 feathers', 'Found for everyone: 1 steel']);
  });

  it('buffs and powers work, and keys open their doors', () => {
    room(item('key', 100, 100, 'K'), door(400, 0, 20, 640, 'K'));
    const s = createAdventure(1);
    const me = member(s, 0);
    for (const id of ['speed', 'attack-speed', 'damage', 'damage', 'piercing', 'heavy-rounds', 'shield']) get(s, id);
    useGear(me, ['fit']);
    expect([walkFactor(me), fireRateFactor(me), extraDamage(me)]).toEqual([1.1, 1.2, 6]);
    run(s, { right: true }, 120);
    expect(me.x).toBeLessThan(400);
    get(s, 'k');
    run(s, { right: true }, 60);
    expect(me.x).toBeGreaterThan(420);
    // The world's own key is still where it was.
    expect(itemsOnGround(s).map((l) => itemOf(l.item)!.kind)).toEqual(['key']);
  });

  it("dynamite explodes and is used up, and the world's own stays where it is", () => {
    room(item('dynamite', 100, 100), cracked(300, 0, 20, 640));
    const s = createAdventure(1);
    get(s, 'dynamite');
    run(s, { grenade: true });
    expect(s.fuses).toHaveLength(1);
    // A teammate has the world's own meanwhile.
    s.taken = [0];
    run(s, {}, FUSE_TICKS + 1);
    expect([s.opened, s.taken, member(s, 0).items, itemsOnGround(s)]).toEqual([[0], [0], [], []]);
  });

  it('a turret can be placed, taken back and left behind', () => {
    useRooms(testRooms());
    const s = createAdventure(1);
    const me = member(s, 0);
    get(s, 'turret');
    run(s, { turret: true });
    run(s, { place: true, aim: { x: me.x + 30, y: me.y } });
    expect([s.turrets.length, me.items]).toEqual([1, []]);
    run(s, { turret: true });
    expect([s.turrets.length, countOf(me, 'turret')]).toEqual([0, 1]);
    leaveItems(s, me);
    expect(itemsOnGround(s).map((l) => itemOf(l.item)!.kind)).toEqual(['turret']);
  });
});

describe('Giving everything at once', () => {
  const counts = (s: GameState) => Object.fromEntries(gifts().map((g) => [g.id, countOf(member(s, 0), g.item.kind)]));

  it("a new player gets all of the game's own world, and it works", () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    const before = structuredClone([s.taken, s.dropped, s.opened, s.bosses]);
    const answer = giveAll(s, me);
    expect(answer).toMatch(/^You now have everything\. New: Movement speed x5, .*Extra life x6, .*Laser key.*, 1000 coins\.$/);
    const names = answer.replace(/^.*New: |\.$/g, '').split(', ').map((n) => n.replace(/ x\d+$/, ''));
    for (const { item } of gifts()) expect(names.includes(itemName(item)), item.kind).toBe(!isMaterial(item.kind) && !(isWeapon(item.kind) && !canUse('hunter', item.kind)) && !(isArmour(item.kind) && ARMOUR[item.kind].role !== 'hunter'));
    for (const kind of CRAFTED_KINDS) expect(countOf(me, kind)).toBe(1);
    const kinds = { speed: 5, 'attack-speed': 5, damage: 2, piercing: 1, 'heavy-rounds': 1, shield: 1, heart: 1, dynamite: 1, turret: 1, 'laser-bot': 1, 'blast-wave': 1, 'ring-cannon': 1, life: 0 };
    expect(counts(s)).toMatchObject(kinds);
    for (const { kind, name } of theWorld()!.items) if (kind === 'key' || kind === 'letter') expect(me.items.filter((i) => itemOf(i)!.name === name)).toHaveLength(1);
    expect(me.worn).toMatchObject({ head: 'hunter-hood', shoulders: 'hunter-cloak', body: 'hunter-coat', boots: 'hunter-boots' });
    useGear(me, ['fit']);
    expect([me.lives, me.fullLives, me.purse, extraDamage(me)]).toEqual([9, 9, 1000, 14]);
    expect([s.taken, s.dropped, s.opened, s.bosses]).toEqual(before);
    const carried = me.items;
    run(s, { fire: true, aim: { x: me.x + 100, y: me.y } }, 300);
    expect([me.items, me.shielded, s.bullets.length > 0]).toEqual([carried, true, true]);
    run(s, { grenade: true });
    expect([s.fuses.length, countOf(me, 'dynamite')]).toEqual([1, 0]);
  });

  it('only what is missing, so nothing the second time, and lost lives stay lost', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    for (const id of ['speed', 'speed', 'speed', 'heart', 'heart', 'laser-key']) get(s, id);
    me.purse = 1500;
    expect(giveAll(s, me, 'Ana')).toMatch(/^Ana now has everything\. New: Movement speed x2, (?!.*(, Heart|Laser key|coins))/);
    expect(counts(s)).toMatchObject({ speed: 5, heart: 2 });
    expect([me.items.filter((i) => itemOf(i)!.name === 'Laser key').length, me.purse]).toEqual([1, 1500]);
    me.lives = 1;
    const { items } = me;
    expect(giveAll(s, me, 'Ana')).toBe('Ana already has everything.');
    expect([me.items, me.lives, me.fullLives]).toEqual([items, 1, 9]);
  });

  it('not to the dead, nor when the adventure is over, nor in Survival', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    me.out = true;
    expect(giveAll(s, me)).toContain('You are dead');
    s.phase = 'lost';
    expect(giveAll(s, me)).toContain('The adventure is over');
    s.game = 'survival';
    expect(giveAll(s, me)).toContain('items are only for adventures');
    expect([me.items, me.purse, me.fullLives]).toEqual([[], 0, 2]);
  });

  it('no item has the id', () => {
    room(item('key', 300, 100, 'All'));
    expect(findGift('all')).toBeUndefined();
    expect(findGift('all-2')!.item.name).toBe('All');
  });
});

describe("When an item can't be given", () => {
  beforeEach(() => useRooms(testRooms()));

  it('no more of a kind than do something', () => {
    const s = createAdventure(1);
    const me = member(s, 0);
    for (const [id, most] of [['speed', 5], ['attack-speed', 5], ['piercing', 1], ['shield', 1], ['heavy-rounds', 1], ['laser-bot', 1], ['blast-wave', 1], ['ring-cannon', 1]] as const) {
      for (let i = 0; i < most; i++) expect(get(s, id)).toMatch(/^You now have/);
      const before = me.items;
      expect(get(s, id)).toMatch(/^You already have .*: another would do nothing\.$/);
      expect(me.items).toBe(before);
    }
    expect(get(s, 'piercing', 0, 'Ana')).toBe('Ana already has the piercing power: another would do nothing.');
  });

  it('not to the dead, nor when the adventure is over, nor in Survival', () => {
    const s = createAdventure(1, DEFAULT_PROGRESS, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    member(s, 1).out = true;
    expect(get(s, 'life', 1, 'Ben')).toBe('Ben is dead: a teammate with a heart has to bring them back first.');
    s.phase = 'lost';
    expect(get(s, 'life', 0, 'Ana')).toBe('The adventure is over: start it again first.');
    s.game = 'survival';
    expect(get(s, 'life', 0, 'Ana')).toBe('Ana is playing Survival: items are only for adventures.');
    expect(s.players.map((m) => [m.lives, m.items])).toEqual([[2, []], [2, []]]);
  });

  it('there is no such item', () => {
    for (const id of ['lazer-key', '', 'key', 'coins', '__proto__']) expect(findGift(id)).toBeUndefined();
  });
});
