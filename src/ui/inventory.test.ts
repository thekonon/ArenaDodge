import { afterAll, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { itemOf, powerUpNumber } from '../adventure/carried';
import { ARMOUR_KINDS, CRAFTED_KINDS, FIRST_WEAPONS, ITEM_KINDS, type ItemKind } from '../adventure/room';
import { door, exit, item, roomFile, shop, start } from '../adventure/testRooms';
import { theWorld, useRooms } from '../adventure/theWorld';
import { addMember } from '../game/group';
import { member } from '../game/testUtils';
import type { GameState, Member } from '../game/types';
import { createPickupNotices } from '../render/pickupNotices';
import { adventureButtons } from './adventureButtons';
import { shopRows } from './adventureShop';
import { inventoryLines, levelView, purseLine, slotLines, tabAfter, tabLines, tabOf } from './inventory';

useRooms({
  hall: roomFile(1920, 1280, [
    start(300, 640), exit(1700, 640), door(1000, 100, 20, 100, 'Red key'),
    item('letter', 100, 100, 'Note', '<b>Run!</b>'), item('letter', 200, 100, 'Note', 'two'), item('speed', 300, 100), item('speed', 400, 100), item('speed', 500, 100),
    item('attack-speed', 600, 100), item('key', 700, 100, 'Red key'), item('key', 800, 100, 'Red key'), item('key', 900, 100, 'Blue key'), item('dynamite', 100, 300), item('turret', 200, 300), shop(800, 1000),
  ]),
});
afterAll(() => useRooms(null));

const all = () => theWorld()!.items.map((_, i) => i);
const index = (kind: string) => theWorld()!.items.findIndex((i) => i.kind === kind);
const solo = (items: number[]): GameState => {
  const s = createAdventure(1);
  member(s, 0).items = items;
  return s;
};

describe('Inventory', () => {
  it('shows kinds in a fixed order, equal items once with their number, and each letter by itself', () => {
    const s = solo(all());
    expect(inventoryLines(s, member(s, 0)).map((l) => [l.name, l.count])).toEqual([
      ['Movement speed', 3], ['Attack speed', 1], ['Red key', 2], ['Blue key', 1], ['Dynamite', 1], ['Turret', 1], ['Note', 1], ['Note', 1],
    ]);
    expect(inventoryLines(solo([]), member(solo([]), 0))).toEqual([]);
  });

  it('says what each does, keeps letters as written, and offers a use only where there is one', () => {
    const s = solo(all());
    const lines = inventoryLines(s, member(s, 0));
    expect(lines[0]!.description).toContain('You walk 10% faster');
    expect(lines.map((l) => l.use?.label ?? null)).toEqual([null, null, null, null, 'Light it here', 'Place it', 'Read', 'Read']);
    expect(lines[6]!.text).toBe('two');
    expect(lines[7]!.text).toBe('<b>Run!</b>');
  });

  it('offers to take back a turret next to you', () => {
    const s = solo([index('turret')]);
    s.turrets = [{ x: member(s, 0).x + 30, y: member(s, 0).y, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0, item: index('turret') }];
    expect(inventoryLines(s, member(s, 0))[0]!.use!.label).toBe('Take back the one here');
  });
});

describe('Tabs of the inventory', () => {
  it('has every kind of item on exactly the tab where it belongs', () => {
    const on = (tab: string) => new Set(([...ITEM_KINDS, ...CRAFTED_KINDS, ...ARMOUR_KINDS, ...FIRST_WEAPONS, 'damage', 'health-potion', 'mana-potion'] as ItemKind[]).filter((k) => tabOf(k) === tab));
    expect(on('wearable')).toEqual(new Set([
      'leather-cap', 'shoulder-pads', 'leather-vest', 'leather-boots', 'winged-boots', 'snowshoes', 'plate-armour', 'guardian-helmet', 'heat-cloak', 'obsidian-boots', ...ARMOUR_KINDS,
      ...FIRST_WEAPONS, 'shotgun', 'sniper-rifle', 'storm-staff', 'fire-staff', 'sword', 'spear', 'google-blaster',
    ]));
    expect(on('materials')).toEqual(new Set(['steel', 'crystal', 'feather', 'hide', 'iron', 'gem']));
    expect(on('notes')).toEqual(new Set(['letter']));
    expect(on('other')).toEqual(new Set([
      'speed', 'attack-speed', 'key', 'dynamite', 'turret', 'heart', 'piercing', 'shield', 'heavy-rounds', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds',
      'master-rounds', 'power-core', 'damage', 'health-potion', 'mana-potion',
    ]));
  });

  it('say how many things are on them, equal ones each, and what is worn or held not at all', () => {
    const s = solo([index('letter'), index('speed'), index('speed'), index('speed'), index('key'), ...(['leather-cap', 'plate-armour', 'shotgun', 'health-potion', 'damage'] as const).map(powerUpNumber)]);
    Object.assign(member(s, 0), { worn: { body: 'plate-armour' } });
    s.stock = { ...s.stock, steel: 2 };
    expect(tabLines(inventoryLines(s, member(s, 0))).map((t) => [t.name, t.count])).toEqual([['Wearable', 2], ['Materials', 2], ['Notes', 1], ['Other', 6]]);
    expect(tabLines([]).map((t) => t.count)).toEqual([0, 0, 0, 0]);
  });

  it('opens on the one chosen last, and a letter read with its key changes only what is open now', () => {
    let tab = tabAfter({ now: 'wearable', chosen: 'wearable' }, 'open');
    expect(tab.now).toBe('wearable');
    const then = (...what: Parameters<typeof tabAfter>[1][]) => what.map((w) => (tab = tabAfter(tab, w)).now);
    expect(then('materials', 'open')).toEqual(['materials', 'materials']);
    expect(then('other', 'open', 'read', 'open')).toEqual(['other', 'other', 'notes', 'other']);
    expect(then('open', 'read', 'notes', 'open')).toEqual(['other', 'notes', 'notes', 'notes']);
  });
});

describe('Dropping from the inventory', () => {
  const group = (items: number[], purse = 0): GameState => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    Object.assign(member(s, 0), { items, purse });
    return s;
  };
  const drops = (s: GameState) => inventoryLines(s, member(s, 0)).map((l) => l.drop);

  it('offers it for each thing that is carried, with the number of the first of its kind', () => {
    const s = group(all());
    const lines = inventoryLines(s, member(s, 0));
    for (const l of lines.filter((x) => x.kind !== 'letter')) expect([l.name, itemOf(l.drop!)!.kind, l.drop]).toEqual([l.name, l.kind, member(s, 0).items.find((i) => itemOf(i)!.kind === l.kind && (l.kind !== 'key' || itemOf(i)!.name === l.name))]);
    expect([new Set(lines.map((l) => l.drop)).size, lines.some((l) => l.drop === null)]).toEqual([lines.length, false]);
  });

  it('never for materials and the first weapon; alone as well, but not for coins', () => {
    const s = group([powerUpNumber('dash'), ...CRAFTED_KINDS.map(powerUpNumber), powerUpNumber('shotgun')]);
    member(s, 0).weapon = 'shotgun';
    s.stock = { steel: 2, crystal: 1, feather: 1, hide: 0, iron: 0, gem: 0 };
    expect(inventoryLines(s, member(s, 0)).filter((l) => l.drop === null).map((l) => l.kind)).toEqual(['pistol', 'steel', 'crystal', 'feather']);
    const alone = solo(all());
    member(alone, 0).purse = 130;
    expect([drops(alone), purseLine(alone, member(alone, 0))]).toEqual([drops(group(all())), null]);
  });

  it('also for what is worn and the weapon in hand, but not for the first one', () => {
    const s = solo([powerUpNumber('plate-armour'), powerUpNumber('shotgun')]);
    Object.assign(member(s, 0), { worn: { body: 'plate-armour' }, weapon: 'shotgun' });
    const slots = () => slotLines(member(s, 0)).flatMap((l) => (l.line ? [[l.line.kind, l.line.drop]] : []));
    expect(slots()).toEqual([['plate-armour', powerUpNumber('plate-armour')], ['shotgun', powerUpNumber('shotgun')]]);
    member(s, 0).weapon = 'pistol';
    expect(slots()[1]).toEqual(['pistol', null]);
  });

  it('shows the coins with a button for 50, or for the rest, and none without coins', () => {
    const line = (purse: number) => { const s = group([], purse); return purseLine(s, member(s, 0)); };
    expect([130, 50, 30, 0].map(line)).toEqual([
      { coins: '130 coins', drop: 'Drop 50' }, { coins: '50 coins', drop: 'Drop 50' }, { coins: '30 coins', drop: 'Drop 30' }, { coins: '0 coins', drop: null },
    ]);
  });
});

describe('Touch buttons in an adventure', () => {
  it('are shown only on touch, in an adventure being played, when there is something to use or take', () => {
    const s = solo([]);
    const me = member(s, 0);
    const skills = { skill: 'Skill', health: null, mana: null };
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', map: 'Map', shop: null, dynamite: null, turret: null, blast: null, dash: null, upgrade: null, read: null, ...skills });
    me.items = [index('dynamite'), index('turret')];
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', map: 'Map', shop: null, dynamite: 'Dynamite ×1', turret: 'Turret ×1', blast: null, dash: null, upgrade: null, read: null, ...skills });
    me.items = [...me.items, powerUpNumber('blast-wave')];
    expect(adventureButtons(true, s, me).blast).toBe('Blast');
    me.blastTicks = 121;
    expect(adventureButtons(true, s, me).blast).toBe('Blast 3');
    me.items = [...me.items, powerUpNumber('dash')];
    expect(adventureButtons(true, s, me).dash).toBe('Dash');
    me.dashWait = 181;
    expect(adventureButtons(true, s, me).dash).toBe('Dash 4');
    me.mana = 12 * 23;
    me.items = [...me.items, powerUpNumber('health-potion'), powerUpNumber('health-potion'), powerUpNumber('mana-potion')];
    expect(adventureButtons(true, s, me)).toMatchObject({ skill: 'Skill 23/40', health: 'Health ×2', mana: 'Mana ×1' });
    s.turrets = [{ x: me.x, y: me.y, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    expect(adventureButtons(true, s, me).turret).toBe('Take turret');
    const none = { bag: null, map: null, shop: null, dynamite: null, turret: null, blast: null, dash: null, upgrade: null, read: null, skill: null, health: null, mana: null };
    Object.assign(me, { x: 800, y: 950 });
    expect(adventureButtons(true, s, me).shop).toBe('Shop');
    expect(adventureButtons(false, s, me)).toEqual(none);
    s.phase = 'complete';
    expect(adventureButtons(true, s, me)).toEqual(none);
    expect(adventureButtons(true, undefined, me)).toEqual(none);
  });
});

describe('who has picked up what', () => {
  const group = () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    return s;
  };
  const red = () => index('key');

  it('names the player and the item for 3 seconds, to everyone', () => {
    const s = group();
    const n = createPickupNotices();
    expect(n.update(s, s.players[0])).toEqual([]);
    s.runTicks = 10;
    member(s, 1).items = [red()];
    expect(n.update(s, s.players[0])).toEqual([{ slot: 2, yours: false, item: true, text: 'Ben has the Red key' }]);
    s.runTicks = 189;
    member(s, 0).items = [index('letter')];
    expect(n.update(s, s.players[0]).map((x) => x.text)).toEqual(['You have the letter "Note"', 'Ben has the Red key']);
    s.runTicks = 190;
    expect(n.update(s, s.players[0])).toHaveLength(1);
  });

  it('follows the server when a teammate was first, and says nothing about what was carried before', () => {
    const s = group();
    member(s, 1).items = [index('turret')];
    const n = createPickupNotices();
    n.update(s, s.players[0]);
    member(s, 0).items = [red()];
    expect(n.update(s, s.players[0])[0]!.text).toBe('You have the Red key');
    member(s, 0).items = [];
    member(s, 1).items = [index('turret'), red()];
    expect(n.update(s, s.players[0]).map((x) => x.text)).toEqual(['Ben has the Red key']);
    expect(itemOf(red())!.name).toBe('Red key');
  });
});

describe('Shop window', () => {
  const rows = (purse: number, more: Partial<Member> = {}, mode: 'solo' | 'group' = 'solo') => {
    const s = solo([]);
    Object.assign(member(s, 0), { purse, ...more });
    return shopRows({ mode }, member(s, 0));
  };

  it('shows the goods of a group or of someone alone, with the price of their next level', () => {
    expect(rows(1000).map((r) => [r.name, r.level, r.price])).toEqual([
      ['Level 2', 'You are level 1', '50 coins'], ['Health potion', '', '150 coins'], ['Mana potion', '', '40 coins'], ['Restore 1 life', '', 'None missing'],
    ]);
    expect(rows(1000, { level: 4, items: [powerUpNumber('mana-potion')] }, 'group').map((r) => [r.name, r.level, r.price])).toEqual([
      ['Level 5', 'You are level 4', '125 coins'], ['Health potion', '', '150 coins'], ['Mana potion', '1 in your bag', '40 coins'], ['Restore 1 life', '', 'None missing'], ['Heart', '', '60 coins'],
    ]);
  });

  it('says what a heart does alone and in a group', () => {
    const { description } = rows(1000, {}, 'group')[4]!;
    expect(description).toContain('If you play alone, it brings you back with 1 life');
    expect(description).toContain('In a group, walk up to a dead teammate');
  });

  it('says why something can\'t be bought', () => {
    expect(rows(40).map((r) => r.why)).toEqual(['You need 10 more coins.', 'You need 110 more coins.', null, 'You have all your lives.']);
    expect(rows(1000, { level: 16 })[0]).toMatchObject({ name: 'Level', price: 'Highest', why: 'This is the highest level.' });
    expect(rows(1000, { items: Array(5).fill(powerUpNumber('health-potion')) })[1]!.why).toBe("You can't carry more than 5.");
  });

  it('says how many lives are missing, and sells one', () => {
    const [, , , row] = rows(50, { lives: 2, fullLives: 7 });
    expect(row).toMatchObject({ level: '5 missing', price: '100 coins', why: 'You need 50 more coins.' });
    expect(row!.description).toContain('You have 2 of 7 lives');
  });
});

describe('Level in the bag', () => {
  it('shows what each thing is now, what a point brings, and a button only while there is a point for it', () => {
    const me = member(solo([]), 0);
    expect(levelView(me)).toMatchObject({ level: 'Level 1', points: 'No points to spend' });
    expect(levelView(me)!.stats.some((l) => l.open)).toBe(false);
    Object.assign(me, { level: 9, points: { attacks: 2, speed: 0, mana: 5, lives: 0 } });
    expect(levelView(me)).toEqual({
      level: 'Level 9',
      points: '1 point to spend',
      stats: [
        { stat: 'attacks', name: 'Attack speed', points: '2/5', now: '+20%', next: 'A point: +10%', open: true },
        { stat: 'speed', name: 'Movement speed', points: '0/5', now: '+0%', next: 'A point: +5%', open: true },
        { stat: 'mana', name: 'Mana', points: '5/5', now: '200 at most', next: 'This is the most.', open: false },
        { stat: 'lives', name: 'Lives', points: '0/5', now: `${me.fullLives} at most`, next: 'A point: +1', open: true },
      ],
    });
    expect(levelView(undefined)).toBeNull();
  });

  it('potions have a button there as long as they would do something', () => {
    const s = solo([powerUpNumber('health-potion'), powerUpNumber('mana-potion')]);
    const me = member(s, 0);
    const uses = () => inventoryLines(s, me).filter((l) => l.kind.endsWith('potion')).map((l) => l.use?.kind ?? null);
    expect(uses()).toEqual([null, null]);
    Object.assign(me, { lives: 1, mana: 0 });
    expect(uses()).toEqual(['gear drink:health', 'gear drink:mana']);
  });
});
