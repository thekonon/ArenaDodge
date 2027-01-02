import { afterAll, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { itemOf, powerUpNumber } from '../adventure/carried';
import { CRAFTED_KINDS } from '../adventure/room';
import { door, exit, item, roomFile, shop, start } from '../adventure/testRooms';
import { theWorld, useRooms } from '../adventure/theWorld';
import { addMember } from '../game/group';
import { member } from '../game/testUtils';
import type { GameState } from '../game/types';
import { createPickupNotices } from '../render/pickupNotices';
import { adventureButtons } from './adventureButtons';
import { shopRows } from './adventureShop';
import { inventoryLines, purseLine } from './inventory';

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

describe('Dropping from the inventory', () => {
  const group = (items: number[], purse = 0): GameState => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    Object.assign(member(s, 0), { items, purse });
    return s;
  };
  const drops = (s: GameState) => inventoryLines(s, member(s, 0)).map((l) => l.drop);

  it('offers it in a group for each thing that can be dropped, with the number of the first of its kind', () => {
    const s = group(all());
    const lines = inventoryLines(s, member(s, 0));
    expect(lines.filter((l) => l.drop === null).map((l) => l.kind)).toEqual(['letter', 'letter']);
    for (const l of lines.filter((x) => x.kind !== 'letter')) expect([l.name, itemOf(l.drop!)!.kind, l.drop]).toEqual([l.name, l.kind, member(s, 0).items.find((i) => itemOf(i)!.kind === l.kind && (l.kind !== 'key' || itemOf(i)!.name === l.name))]);
    expect(new Set(lines.map((l) => l.drop)).size).toBe(lines.length - 1);
  });

  it('never for Dash, crafted things and materials, and never alone', () => {
    const s = group([powerUpNumber('dash'), ...CRAFTED_KINDS.map(powerUpNumber)]);
    s.stock = { steel: 2, crystal: 1, feather: 1, hide: 0, iron: 0, gem: 0 };
    expect(drops(s)).toEqual(Array(12).fill(null));
    const alone = solo(all());
    member(alone, 0).purse = 130;
    expect([new Set(drops(alone)), purseLine(alone, member(alone, 0))]).toEqual([new Set([null]), null]);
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
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', map: 'Map', shop: null, dynamite: null, turret: null, blast: null, dash: null, upgrade: null, read: null });
    me.items = [index('dynamite'), index('turret')];
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', map: 'Map', shop: null, dynamite: 'Dynamite ×1', turret: 'Turret ×1', blast: null, dash: null, upgrade: null, read: null });
    me.items = [...me.items, powerUpNumber('blast-wave')];
    expect(adventureButtons(true, s, me).blast).toBe('Blast');
    me.blastTicks = 121;
    expect(adventureButtons(true, s, me).blast).toBe('Blast 3');
    me.items = [...me.items, powerUpNumber('dash')];
    expect(adventureButtons(true, s, me).dash).toBe('Dash');
    me.dashWait = 181;
    expect(adventureButtons(true, s, me).dash).toBe('Dash 4');
    s.turrets = [{ x: me.x, y: me.y, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    expect(adventureButtons(true, s, me).turret).toBe('Take turret');
    const none = { bag: null, map: null, shop: null, dynamite: null, turret: null, blast: null, dash: null, upgrade: null, read: null };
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
  const rows = (items: number[], purse: number, bought: Record<string, number> = {}, mode: 'solo' | 'group' = 'solo') => {
    const s = solo(items);
    Object.assign(member(s, 0), { purse, bought });
    return shopRows({ mode }, member(s, 0));
  };

  it('shows the goods of a group or of someone alone, with the price of their next level', () => {
    expect(rows([], 1000).map((r) => [r.name, r.level, r.price])).toEqual([
      ['Attack speed', '0 of 2 bought', '60 coins'], ['Movement speed', '0 of 2 bought', '40 coins'], ['Damage', '0 of 2 bought', '80 coins'], ['Restore lives', '', 'None missing'],
    ]);
    expect(rows([], 1000, { damage: 1, heart: 3 }, 'group').map((r) => r.price)).toEqual(['60 coins', '40 coins', '160 coins', '60 coins', 'None missing']);
  });

  it('says what a heart does alone and in a group', () => {
    const { description } = rows([], 1000, {}, 'group')[3]!;
    expect(description).toContain('If you play alone, it brings you back with 1 life');
    expect(description).toContain('In a group, walk up to a dead teammate');
  });

  it('says why something can\'t be bought', () => {
    expect(rows([], 50).map((r) => r.why)).toEqual(['You need 10 more coins.', null, 'You need 30 more coins.', 'You have all your lives.']);
    expect(rows([], 1000, { damage: 2 })[2]).toMatchObject({ price: 'Sold out', why: 'No more here. Bosses leave more.' });
    expect(rows(Array(5).fill(index('speed')), 1000)[1]!.why).toBe('5 already work: more would do nothing.');
    expect(rows([], 60, {}, 'group')[3]!.why).toBeNull();
  });

  it('says how many lives are missing and what all of them cost', () => {
    const s = solo([]);
    const row = (purse: number) => shopRows(s, Object.assign(member(s, 0), { purse, lives: 2, fullLives: 7 }))[3]!;
    expect(row(500)).toMatchObject({ level: '5 missing', price: '500 coins', why: null });
    expect(row(500).description).toContain('You have 2 of 7 lives');
    expect(row(450).why).toBe('You need 50 more coins.');
  });
});
