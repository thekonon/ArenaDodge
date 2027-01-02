import { expect, it } from 'vitest';
import { member } from '../game/testUtils';
import { mapView } from '../render/mapView';
import { createAdventure } from './adventure';
import { leadsToBoss } from './arena';
import { theWorld } from './theWorld';
import { inRoomArea } from './world';

const world = theWorld()!;
const marked = (beaten: number[]) => world.teleports.filter((t) => leadsToBoss({ beaten }, t)).map((t) => t.key).sort();
const number = (id: string) => world.rooms.findIndex((r) => r.id === id);
/** On foot, and from the yard. */
const WAYS = {
  'laser-arena': ['laser-4/T2', 'start/laser'],
  'blast-arena': ['blast-4/T2', 'start/blast'],
  'grass-arena': ['grass-4/T2', 'start/grass'],
  throne: ['ice-1/T1', 'start/throne', 'workshop/T2'],
  'ice-arena': ['ice-4/T2', 'lava-1/T1', 'start/ice'],
  'lava-arena': ['lava-4/T2', 'start/lava'],
};

it('at the start exactly the ways into the six arenas lead to a boss', () => {
  expect(marked([])).toEqual(Object.values(WAYS).flat().sort());
});

it.each(Object.entries(WAYS))('once the boss of %s is defeated, its ways are like others', (id, ways) => {
  expect(marked([number(id)])).toEqual(Object.values(WAYS).flat().filter((w) => !ways.includes(w)).sort());
});

it('a fight room that is won changes nothing', () => {
  expect(marked([number('laser-2'), number('laser-4')])).toEqual(marked([]));
});

it('the map marks them, until the boss is defeated', () => {
  const s = createAdventure(1);
  const yard = number('start');
  s.explored = world.rooms.map((_, i) => (i === yard ? 'f'.repeat(1000) : ''));
  const portals = () => mapView(s, member(s, 0)).teleports.filter((t) => t.portal);
  expect(world.teleports.filter((t) => t.portal !== undefined && inRoomArea(world.rooms[yard]!, t))).toHaveLength(6);
  expect(portals().map((t) => t.boss)).toEqual(Array(6).fill(true));
  s.beaten = [number('laser-arena')];
  expect(portals().filter((t) => t.boss)).toHaveLength(5);
  expect(mapView(s, member(s, 0)).teleports.filter((t) => !t.portal).some((t) => t.boss)).toBe(false);
});
