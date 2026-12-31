import { afterAll, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { itemOf } from '../adventure/carried';
import { door, exit, item, roomFile, start } from '../adventure/testRooms';
import { theWorld, useRooms } from '../adventure/theWorld';
import { addMember } from '../game/group';
import { member } from '../game/testUtils';
import type { GameState } from '../game/types';
import { createPickupNotices } from '../render/pickupNotices';
import { adventureButtons } from './adventureButtons';
import { inventoryLines } from './inventory';

useRooms({
  hall: roomFile(1920, 1280, [
    start(300, 640), exit(1700, 640), door(1000, 100, 20, 100, 'Red key'),
    item('letter', 100, 100, 'Note', '<b>Run!</b>'), item('letter', 200, 100, 'Note', 'two'), item('speed', 300, 100), item('speed', 400, 100), item('speed', 500, 100),
    item('attack-speed', 600, 100), item('key', 700, 100, 'Red key'), item('key', 800, 100, 'Red key'), item('key', 900, 100, 'Blue key'), item('dynamite', 100, 300), item('turret', 200, 300),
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
    expect(lines[6]!.text).toBe('<b>Run!</b>');
  });

  it('offers to take back a turret next to you', () => {
    const s = solo([index('turret')]);
    s.turrets = [{ x: member(s, 0).x + 30, y: member(s, 0).y, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0, item: index('turret') }];
    expect(inventoryLines(s, member(s, 0))[0]!.use!.label).toBe('Take back the one here');
  });
});

describe('Touch buttons in an adventure', () => {
  it('are shown only on touch, in an adventure being played, when there is something to use or take', () => {
    const s = solo([]);
    const me = member(s, 0);
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', dynamite: null, turret: null });
    me.items = [index('dynamite'), index('turret')];
    expect(adventureButtons(true, s, me)).toEqual({ bag: 'Bag', dynamite: 'Dynamite ×1', turret: 'Turret ×1' });
    s.turrets = [{ x: me.x, y: me.y, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    expect(adventureButtons(true, s, me).turret).toBe('Take turret');
    const none = { bag: null, dynamite: null, turret: null };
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
