import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cameraIn } from '../game/maps';
import { noise } from '../game/recordedRun';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { cellExplored, cellsAcross, cellsDown, EXPLORE_CELL, explore, roomExplored } from './explored';
import { exit, roomFile, start, teleport, testRooms } from './testRooms';
import { theWorld, useRooms } from './theWorld';

const NOTHING = input();
beforeEach(() => useRooms(testRooms()));
afterEach(() => useRooms(null));

const room = (id: string) => theWorld()!.rooms.findIndex((r) => r.id === id);
/** The explored cells of a room, a line of # and . per row. */
function picture(state: GameState, id: string): string[] {
  const index = room(id);
  const r = theWorld()!.rooms[index]!;
  return Array.from({ length: cellsDown(r) }, (_, y) => Array.from({ length: cellsAcross(r) }, (_, x) => (cellExplored(state, index, r, x, y) ? '#' : '.')).join(''));
}
/** Someone in a room of the test world, as if they had just come in at p. */
function at(id: string, p: Vec): GameState {
  const state = createAdventure(1);
  const r = theWorld()!.rooms[room(id)]!;
  Object.assign(member(state, 0), { x: r.x + p.x, y: r.y + p.y });
  step(state, NOTHING);
  return state;
}

describe('Exploring', () => {
  it('a corner of a room of 2 × 2 screens is a quarter of it', () => {
    const full = '######......';
    const none = '............';
    expect(picture(at('hall', { x: 60, y: 60 }), 'hall')).toEqual([full, full, full, full, none, none, none, none]);
  });

  it('walking to the right edge and back explores the upper half, and it stays', () => {
    const s = at('hall', { x: 60, y: 450 });
    const me = member(s, 0);
    const { x: left } = theWorld()!.rooms[room('hall')]!;
    me.y = 300;
    for (; me.x < left + 1890; me.x += 4) explore(s);
    for (; me.x > left + 60; me.x -= 4) explore(s);
    expect(picture(s, 'hall').slice(0, 4)).toEqual(Array(4).fill('############'));
    expect(picture(s, 'hall').slice(6)).toEqual(Array(2).fill('............'));
  });

  it('a room of one screen is explored at once, and other rooms are not', () => {
    const s = createAdventure(1);
    step(s, NOTHING);
    expect([roomExplored(s, room('hall')), roomExplored(s, room('cellar'))]).toEqual([true, false]);
    expect(picture(at('cellar', { x: 400, y: 300 }), 'cellar')).toEqual(Array(4).fill('######'));
  });

  it('starts anew with the adventure', () => {
    const s = createAdventure(1);
    Object.assign(member(s, 0), theWorld()!.exit);
    step(s, NOTHING);
    expect(s.phase).toBe('complete');
    expect(roomExplored(s, room('cellar'))).toBe(true);
    for (let i = 0; i < 40; i++) step(s, NOTHING);
    step(s, input({ action: true }));
    step(s, NOTHING);
    expect(s.phase).toBe('playing');
    expect(roomExplored(s, room('cellar'))).toBe(false);
    expect(picture(s, 'hall').join('')).toContain('#');
  });

  it('dead players explore nothing', () => {
    const s = createAdventure(1);
    Object.assign(member(s, 0), { out: true });
    explore(s);
    expect(s.explored).toEqual([]);
  });

  it('never changes a list that a copy of the state may have', () => {
    const s = createAdventure(1);
    explore(s);
    const before = s.explored;
    const copy = [...before];
    explore(s);
    expect(s.explored).toBe(before);
    member(s, 0).x += 900;
    explore(s);
    expect(s.explored).not.toBe(before);
    expect(before).toEqual(copy);
  });

  it('follows the rule on its cells in rooms of any size, also where cells are cut off', () => {
    for (let round = 0; round < 60; round++) {
      const w = 960 + 20 * Math.floor(noise(round) * 60);
      const h = 640 + 20 * Math.floor(noise(round + 100) * 50);
      useRooms({ a: roomFile(w, h, [start(200, 200), exit(500, 400), teleport('T', 400, 200)]) });
      const s = createAdventure(1);
      const r = theWorld()!.rooms[0]!;
      const views: Vec[] = [];
      for (let i = 0; i < 4; i++) {
        Object.assign(member(s, 0), { x: 16 + noise(round * 9 + i) * (w - 32), y: 16 + noise(round * 7 + i + 50) * (h - 32) });
        views.push(cameraIn(r, member(s, 0)));
        explore(s);
      }
      for (let y = 0; y < cellsDown(r); y++) {
        for (let x = 0; x < cellsAcross(r); x++) {
          const c = { x: (x * EXPLORE_CELL + Math.min(w, (x + 1) * EXPLORE_CELL)) / 2, y: (y * EXPLORE_CELL + Math.min(h, (y + 1) * EXPLORE_CELL)) / 2 };
          const inView = views.some((v) => c.x >= v.x && c.x <= v.x + 960 && c.y >= v.y && c.y <= v.y + 640);
          expect(cellExplored(s, 0, r, x, y), `${w} × ${h}, cell ${x}, ${y}`).toBe(inView);
        }
      }
    }
  });
});
