import { describe, expect, it } from 'vitest';
import { BOSS_RADIUS, PATH_CELL } from './constants';
import { MAP_ORDER, mapOf } from './maps';
import { noise } from './recordedRun';
import { playingState } from './testUtils';
import type { GameState, Vec, Wall } from './types';
import { chaseStep, distanceToRect, FIGHT_WALK_LIMIT, openCellsFor, pathField, ROOM_WALK_LIMIT, walkDistance, type SizeClass } from './walls';

/** One room of an adventure as path finding sees it, with one player. */
function inRoom(room: Wall, walls: Wall[], player: Vec): GameState {
  const s = playingState();
  Object.assign(s, { room, walls, builtWalls: [] });
  Object.assign(s.players[0]!, player);
  return s;
}

/** The rule itself: a centre at least r from every wall and edge. */
function byTheRule(area: Wall, walls: readonly Wall[], r: number): Uint8Array {
  const cols = Math.ceil(area.w / PATH_CELL);
  const open = new Uint8Array(cols * Math.ceil(area.h / PATH_CELL));
  for (let i = 0; i < open.length; i++) {
    const p = { x: area.x + ((i % cols) + 0.5) * PATH_CELL, y: area.y + (Math.floor(i / cols) + 0.5) * PATH_CELL };
    const inside = p.x >= area.x + r && p.y >= area.y + r && p.x <= area.x + area.w - r && p.y <= area.y + area.h - r;
    open[i] = inside && walls.every((w) => distanceToRect(p, w) >= r) ? 1 : 0;
  }
  return open;
}

const radius: Record<SizeClass, number> = { small: 18, boss: BOSS_RADIUS };
const scattered = (room: Wall, count: number): Wall[] =>
  Array.from({ length: count }, (_, i) => {
    const long = 60 + Math.floor(noise(i) * 400);
    const [w, h] = noise(i + 500) < 0.5 ? [long, 20] : [20, long];
    return { x: room.x + Math.floor(noise(i + 1000) * (room.w - w)), y: room.y + Math.floor(noise(i + 1500) * (room.h - h)), w, h };
  });

describe('where enemies can stand', () => {
  it.each(MAP_ORDER)('follows the rule on %s', (id) => {
    const s = playingState(1, id);
    const { width, height } = mapOf(s);
    for (const cls of ['small', 'boss'] as const) {
      expect(Buffer.from(openCellsFor(s, cls).open).equals(Buffer.from(byTheRule({ x: 0, y: 0, w: width, h: height }, s.walls, radius[cls]))), cls).toBe(true);
    }
  });

  it('follows the rule in a room that lies elsewhere on the hidden map', () => {
    const room = { x: 2120, y: 0, w: 1930, h: 1290 };
    const s = inRoom(room, scattered(room, 30), { x: 2200, y: 60 });
    for (const cls of ['small', 'boss'] as const) {
      expect(Buffer.from(openCellsFor(s, cls).open).equals(Buffer.from(byTheRule(room, s.walls, radius[cls]))), cls).toBe(true);
    }
  });
});

describe('ways through a room', () => {
  const room = { x: 5000, y: 0, w: 1920, h: 1280 };

  it('go round a wall', () => {
    const s = inRoom(room, [{ x: 5900, y: 0, w: 20, h: 700 }], { x: 6100, y: 200 });
    const mover = { x: 5700, y: 200 };
    for (let t = 0; t < 1000 && Math.hypot(mover.x - 6100, mover.y - 200) > 5; t++) chaseStep(s, mover, 12, 'small', s.players[0]!, 2);
    expect(Math.hypot(mover.x - 6100, mover.y - 200)).toBeLessThanOrEqual(5);
  });

  it('are the same as in a room at the corner of the map', () => {
    const corner = { ...room, x: 0 };
    const walls = scattered(corner, 25);
    const a = inRoom(corner, walls, { x: 960, y: 640 });
    const b = inRoom(room, walls.map((w) => ({ ...w, x: w.x + 5000 })), { x: 5960, y: 640 });
    expect(Array.from(pathField(b, 'small'))).toEqual(Array.from(pathField(a, 'small')));
  });

  it('end after the limit: whoever has none stands still', () => {
    const shut = inRoom(room, [{ x: 5900, y: 0, w: 20, h: 1280 }], { x: 6100, y: 200 });
    const mover = { x: 5700, y: 200 };
    chaseStep(shut, mover, 12, 'small', shut.players[0]!, 2);
    expect(mover).toEqual({ x: 5700, y: 200 });
    expect(walkDistance(shut, mover, 'small')).toBe(Infinity);

    const long = { x: 5000, y: 0, w: 4000, h: 640 };
    for (const [away, moves] of [[ROOM_WALK_LIMIT - 10, true], [ROOM_WALK_LIMIT + 10, false]] as const) {
      const s = inRoom(long, [{ x: 8000, y: 600, w: 20, h: 40 }], { x: 5100 + away, y: 300 });
      const far = { x: 5100, y: 300 };
      chaseStep(s, far, 12, 'small', s.players[0]!, 2);
      expect(far.x > 5100, String(away)).toBe(moves);
    }
  });

  it('are longer in a fight room, whose enemies come from everywhere', () => {
    const long = { x: 5000, y: 0, w: 5000, h: 640, waves: 2 };
    for (const [away, moves] of [[FIGHT_WALK_LIMIT - 100, true], [FIGHT_WALK_LIMIT + 100, false]] as const) {
      // Out of sight, so that it needs the way round the wall.
      const s = inRoom(long, [{ x: 5300, y: 200, w: 20, h: 200 }], { x: 5100 + away, y: 300 });
      const far = { x: 5100, y: 300 };
      for (let t = 0; t < 30; t++) chaseStep(s, far, 12, 'small', s.players[0]!, 2);
      expect(far.x !== 5100 || far.y !== 300, String(away)).toBe(moves);
    }
  });

  it.each([['', 0, 50], [' of a fight', 2, 50]] as const)('are found quickly in a room%s of 10 × 10 screens, also when a door opens', (_, waves, most) => {
    const large = { x: 0, y: 0, w: 9600, h: 6400, waves };
    const walls = scattered(large, 100);
    const times: number[] = [];
    // Each round is a layout never seen before, as after a door opens.
    for (let round = 0; round < 8; round++) {
      const s = inRoom(large, walls.slice(round), { x: 4800, y: 3200 });
      const before = performance.now();
      pathField(s, 'small');
      times.push(performance.now() - before);
    }
    const middle = [...times].sort((a, b) => a - b)[4]!;
    console.log(`[room paths] waves ${waves}: new layout of 10 × 10 screens: ${middle.toFixed(1)} ms (worst ${Math.max(...times).toFixed(1)} ms)`);
    expect(middle).toBeLessThan(most);
  });
});
