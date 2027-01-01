import { afterAll, describe, expect, it } from 'vitest';
import { adventureHint } from '../render/adventureHud';
import { mapView } from '../render/mapView';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState } from '../game/types';
import { continueAdventure, canContinue } from './checkpoints';
import { createAdventure } from './adventure';
import { isClosed } from './arena';
import { mapLayout } from './mapLayout';
import { enemy, exit, marked, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { roomAt } from './world';

const portal = (name: string, x: number, y: number, to?: string, opens = 'visited'): TestObject => ({ ...teleport(name, x, y, to), props: { opens } });
/** hall → way → arena on foot, and a portal from the hall into the arena and back. */
const files = () => ({
  hall: roomFile(960, 640, [start(200, 500), teleport('T1', 800, 300, 'way/T1'), portal('boss', 500, 150, 'arena/yard')]),
  way: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1'), teleport('T2', 800, 300, 'arena/T1')]),
  arena: roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'way/T2')), portal('yard', 150, 500, 'hall/boss'), wall(600, 300, 20, 200), enemy('main-boss', 960, 640), exit(960, 1000)]),
});
afterAll(() => useRooms(null));
const pad = (key: string) => theWorld()!.teleports.find((t) => t.key === key)!;
const go = (s: GameState, i: number, key: string) => {
  Object.assign(member(s, i), { x: pad(key).x, y: pad(key).y, arrivedOn: null, invulnerableTicks: 1e6 });
  step(s, s.players.map(() => input()));
  return roomAt(theWorld()!, member(s, i))!.id;
};
const begin = (mode: 'solo' | 'group' = 'solo') => {
  useRooms(files());
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(1, undefined, mode);
  if (mode === 'group') for (const n of ['Ana', 'Ben']) addMember(s, n);
  return s;
};

describe('Portals', () => {
  it('are closed until somebody has been there, and say so', () => {
    const s = begin();
    expect(go(s, 0, 'hall/boss')).toBe('hall');
    expect(adventureHint(s, member(s, 0))).toMatch(/opens once you.*been there/);
    expect(isClosed(s, pad('hall/T1'))).toBe(false);
  });

  it('open for everyone once one has been there, and back only after the fight', () => {
    const s = begin('group');
    expect(go(s, 0, 'way/T2')).toBe('arena');
    expect(go(s, 1, 'hall/boss')).toBe('arena');
    expect([isClosed(s, pad('arena/yard')), go(s, 0, 'arena/yard')]).toEqual([true, 'arena']);
    expect(adventureHint(s, member(s, 0))).toMatch(/opens when the boss is defeated/);
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'arena')];
    expect(go(s, 0, 'arena/yard')).toBe('hall');
  });

  it('stay open after dying and continuing, and are closed when it starts over', () => {
    const s = begin();
    go(s, 0, 'way/T2');
    s.reached = [theWorld()!.rooms.findIndex((r) => r.id === 'arena')];
    s.phase = 'lost';
    expect(canContinue(s)).toBe(true);
    continueAdventure(s);
    expect(isClosed(s, pad('hall/boss'))).toBe(false);
    expect(isClosed(createAdventure(1), pad('hall/boss'))).toBe(true);
  });

  it('bring no room closer on the map, and no line leads from them', () => {
    const s = begin();
    const withPortals = mapLayout(theWorld()!);
    go(s, 0, 'way/T2');
    s.explored = Object.fromEntries(Object.keys(s.explored).map((k) => [k, s.explored[k as never]])) as never;
    const view = mapView(s, member(s, 0));
    expect(view.teleports.some((t) => t.portal)).toBe(true);
    expect(view.lines.length).toBeLessThanOrEqual(1);
    const without = files();
    without.hall = roomFile(960, 640, [start(200, 500), teleport('T1', 800, 300, 'way/T1')]);
    without.arena = roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'way/T2')), wall(600, 300, 20, 200), enemy('main-boss', 960, 640), exit(960, 1000)]);
    useRooms(without);
    expect(mapLayout(theWorld()!)).toEqual(withPortals);
  });
});

describe('Portals in a room file', () => {
  it('are no way into a room', () => {
    useRooms({ ...files(), way: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1')]), arena: roomFile(1920, 1280, [portal('yard', 150, 500, 'hall/boss'), teleport('T1', 150, 150, 'way/T1'), exit(960, 1000)]) });
    expect(worldMistakes().join()).toMatch(/arena.*(reach|way|leads)/);
  });

  it('have only "visited", and need another room', () => {
    useRooms({ ...files(), way: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1'), portal('T2', 800, 300, 'arena/T1', 'cleared')]) });
    expect(worldMistakes()).toContain('way: the teleport at (800, 300) has "opens" = "cleared", but only "visited" is possible.');
    useRooms({ ...files(), way: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1'), teleport('T2', 800, 300, 'arena/T1'), portal('T3', 400, 400)]) });
    expect(worldMistakes().join()).toMatch(/way: the teleport "T3" opens once another room was visited/);
  });
});
