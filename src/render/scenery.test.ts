import { describe, expect, it } from 'vitest';
import { THEMES } from '../adventure/room';
import { theWorld } from '../adventure/theWorld';
import { inRoomArea, type Room } from '../adventure/world';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { frameAt, lookOf, MAX_THINGS, particlesAt, PARTICLES, sceneryOf, signArea, TOUCH_PARTICLES, type Look, type Thing } from './scenery';

const world = theWorld()!;
const rooms = world.rooms.map((room) => [room.id, room] as const);
const away = (p: Vec, { x, y, w, h }: Wall) => Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h));
const kindOf = (t: Thing) => t.frames[0].replace(/-1$/, '');
const thingsOf = (room: Room) => sceneryOf(world, room);

describe('Scenery', () => {
  it.each(rooms)('%s has things, and the same ones every time', (_, room) => {
    const things = thingsOf(room);
    expect(things.length).toBeGreaterThan(3);
    expect(things.length).toBeLessThanOrEqual(MAX_THINGS);
    expect(thingsOf(room)).toEqual(things);
    for (const t of things) for (const frame of t.frames) expect(frame.startsWith(`${lookOf(room.theme)}-`)).toBe(true);
  });

  it.each(rooms)('%s: they touch nothing that matters', (_, room) => {
    for (const t of thingsOf(room)) {
      expect(inRoomArea(room, t, 20)).toBe(true);
      // Half a picture is 12 units.
      const areas = [...room.walls, ...world.gates, ...world.ground, ...world.signs.map(signArea), ...world.puzzles.flatMap((p) => [...p.blocks, ...p.spots])];
      expect(areas.filter((a) => away(t, a) < 12)).toEqual([]);
      const places = [...world.teleports, ...world.shops, ...world.craftsmen, ...world.items, ...world.levers, ...world.volcanoes, ...world.puzzles.flatMap((p) => [...p.plates, ...p.targets]), world.start, world.exit];
      expect(places.filter((p) => Math.hypot(p.x - t.x, p.y - t.y) < 28)).toEqual([]);
    }
  });

  it.each([...THEMES, null])('theme %s has at least four kinds, one of which moves', (theme) => {
    const things = world.rooms.filter((r) => r.theme === theme).flatMap(thingsOf);
    expect(new Set(things.map(kindOf)).size).toBeGreaterThanOrEqual(4);
    expect(things.some((t) => t.frames.length === 2)).toBe(true);
  });

  it('a room that is changed to another theme has its things at the same places', () => {
    const room = world.rooms.find((r) => r.theme === 'grass')!;
    const frozen = thingsOf({ ...room, theme: 'frost' });
    expect(frozen.map(({ x, y }) => [x, y])).toEqual(thingsOf(room).map(({ x, y }) => [x, y]));
    expect(frozen.every((t) => t.frames[0].startsWith('frost-'))).toBe(true);
  });

  it('a sign leaves room for all lines of its text', () => {
    expect(signArea({ x: 500, y: 300, w: 200, text: 'One\nTwo\nThree', large: false, color: null })).toEqual({ x: 400, y: 258, w: 200, h: 84 });
  });

  it('those that move change their picture, not all at once', () => {
    const moving = world.rooms.flatMap(thingsOf).filter((t) => t.frames.length === 2);
    for (const t of moving) expect(new Set(Array.from({ length: 200 }, (_, tick) => frameAt(t, tick))).size).toBe(2);
    expect(new Set(moving.slice(0, 20).map((t) => t.frames.indexOf(frameAt(t, 100) as never))).size).toBe(2);
  });
});

describe('Particles', () => {
  const looks: Look[] = [...THEMES, 'hall'];
  it.each(looks)('%s: 24 or 12 faint and small ones, on the screen, from the time alone', (look) => {
    const camera = { x: 5000, y: 300 };
    for (let ticks = 0; ticks < 2000; ticks += 37) {
      const list = particlesAt(look, ticks, camera, false);
      expect(list).toHaveLength(PARTICLES);
      expect(particlesAt(look, ticks, camera, true)).toHaveLength(TOUCH_PARTICLES);
      expect(particlesAt(look, ticks, camera, false)).toEqual(list);
      for (const p of list) {
        expect(p.x >= camera.x && p.x <= camera.x + SCREEN_WIDTH && p.y >= camera.y && p.y <= camera.y + SCREEN_HEIGHT).toBe(true);
        expect(p.size).toBeLessThanOrEqual(4);
        expect(p.alpha).toBeGreaterThanOrEqual(0);
        expect(p.alpha).toBeLessThanOrEqual(0.45);
      }
    }
  });

  it('they hang in the room when the screen moves', () => {
    const before = particlesAt('grass', 500, { x: 1000, y: 1000 }, false);
    const after = particlesAt('grass', 500, { x: 1010, y: 1000 }, false);
    expect(after.filter((p, i) => Math.abs(p.x - before[i]!.x) < 1e-6).length).toBeGreaterThan(18);
  });
});
