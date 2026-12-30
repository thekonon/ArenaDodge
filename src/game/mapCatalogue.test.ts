import { describe, expect, it } from 'vitest';
import {
  BOSS_RADIUS,
  ENEMY_MIN_SPAWN_DISTANCE,
  SHOOTER_RADIUS,
  SPAWN_BAND,
  SPAWN_DETOUR_FACTOR,
  SPAWN_DETOUR_SLACK,
} from './constants';
import { wallFits } from './builtWalls';
import { enemyRadius, spawnStats, spawnWave } from './enemies';
import { inView, isMapId, MAP_ORDER, mapOf, MAPS, mapSizeLabel, viewOf } from './maps';
import { groupPlayingState, playingState } from './testUtils';
import type { MapId, Vec, Wall } from './types';
import { clearLine, distanceToRect, openAreaCount, walkDistance } from './walls';

describe('map catalogue', () => {
  it('offers five maps in order, with names and sizes', () => {
    expect(MAP_ORDER.map((id) => [MAPS[id].name, mapSizeLabel(MAPS[id])])).toEqual([
      ['Arena', '1 screen'],
      ['Divide', '3 × 3 screens'],
      ['Ruins', '4 × 4 screens'],
      ['Canyon', '5 × 3 screens'],
      ['Fortress', '4 × 4 screens'],
    ]);
  });

  it('knows map ids from untrusted data', () => {
    expect(isMapId('ruins')).toBe(true);
    expect(isMapId('Ruins')).toBe(false);
    expect(isMapId(3)).toBe(false);
    expect(isMapId(undefined)).toBe(false);
  });

  it('the new maps have no wave walls, spawn off-screen and put pickups on screen', () => {
    for (const id of ['ruins', 'canyon', 'fortress'] as const) {
      expect(MAPS[id]).toMatchObject({ waveWalls: false, spawns: 'offscreen', pickups: 'onscreen' });
    }
  });
});

describe('Rules every map keeps', () => {
  it.each(MAP_ORDER)('%s: one connected area for enemies and for the boss, every wall inside, start in the open', (id) => {
    const s = playingState(1, id);
    const map = mapOf(s);
    expect(openAreaCount(s, 'small')).toBe(1);
    expect(openAreaCount(s, 'boss')).toBe(1);
    for (const w of map.walls) {
      expect(w.x).toBeGreaterThanOrEqual(0);
      expect(w.y).toBeGreaterThanOrEqual(0);
      expect(w.x + w.w).toBeLessThanOrEqual(map.width);
      expect(w.y + w.h).toBeLessThanOrEqual(map.height);
    }
    // Clear of every wall by more than the boss, so a group's start spread is open too.
    for (const w of map.walls) expect(distanceToRect(map.start, w)).toBeGreaterThan(BOSS_RADIUS + 60);
  });
});

/** Player positions to sweep spawns with, per new map: the start, corners, rooms and hideouts. */
const LAYOUTS: Record<'ruins' | 'canyon' | 'fortress', Vec[][]> = {
  ruins: [
    [{ x: 1920, y: 1280 }],
    [{ x: 460, y: 1300 }],
    [{ x: 1880, y: 2200 }],
    [{ x: 3700, y: 120 }],
    [
      { x: 520, y: 420 },
      { x: 3240, y: 2100 },
      { x: 1920, y: 1280 },
      { x: 2900, y: 1280 },
    ],
  ],
  canyon: [
    [{ x: 500, y: 960 }],
    [{ x: 2400, y: 300 }],
    [{ x: 4500, y: 1700 }],
    [{ x: 410, y: 500 }],
    [
      { x: 500, y: 960 },
      { x: 2400, y: 300 },
      { x: 3600, y: 1600 },
      { x: 4550, y: 260 },
    ],
  ],
  fortress: [
    [{ x: 1920, y: 1280 }],
    [{ x: 200, y: 200 }],
    [{ x: 3600, y: 2400 }],
    [{ x: 700, y: 640 }],
    [
      { x: 1920, y: 1280 },
      { x: 400, y: 2300 },
      { x: 3500, y: 400 },
      { x: 1920, y: 300 },
    ],
  ],
};

describe('Large maps follow Divide\'s rules', () => {
  it.each(['ruins', 'canyon', 'fortress'] as const)(
    '%s: spawns are off-screen, near a view, clear of walls and players, and nearly all with a short way in',
    (id: MapId & keyof typeof LAYOUTS) => {
      const map = MAPS[id];
      const fallbacks = spawnStats.fallbacks;
      let spawned = 0;
      let longWay = 0;
      const problems: string[] = [];
      for (let seed = 1; seed <= 25; seed++) {
        for (const layout of LAYOUTS[id]) {
          const s = layout.length === 1 ? playingState(seed, id) : groupPlayingState(layout.length, seed, id);
          s.players.forEach((m, i) => Object.assign(m, layout[i]));
          for (const wave of [1, 3, 5, 10]) {
            s.wave = wave;
            spawnWave(s);
            const views = s.players.map((m) => viewOf(s, m));
            const all = [
              ...s.enemies.map((e) => ({ p: e as Vec, r: enemyRadius(e.tier), cls: 'small' as const })),
              ...s.shooters.map((e) => ({ p: e as Vec, r: SHOOTER_RADIUS, cls: 'small' as const })),
              ...(s.boss ? [{ p: s.boss as Vec, r: BOSS_RADIUS, cls: 'boss' as const }] : []),
            ];
            for (const { p, r, cls } of all) {
              spawned++;
              const fail = (why: string) => problems.push(`seed ${seed} wave ${wave} ${JSON.stringify(layout)} ${why} at ${p.x},${p.y}`);
              if (p.x < r || p.y < r || p.x > map.width - r || p.y > map.height - r) fail('outside the map');
              if (views.some((v) => inView(v, p, r))) fail('on a screen');
              if (s.walls.some((w) => distanceToRect(p, w) < r + 10)) fail('near a wall');
              if (s.players.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < ENEMY_MIN_SPAWN_DISTANCE)) fail('near a player');
              if (!views.some((v) => inView(v, p, SPAWN_BAND + r))) fail('far from every view');
              const straight = Math.min(...s.players.map((m) => Math.hypot(m.x - p.x, m.y - p.y)));
              if (walkDistance(s, p, cls) > SPAWN_DETOUR_FACTOR * straight + SPAWN_DETOUR_SLACK) longWay++;
            }
          }
        }
      }
      expect(problems.slice(0, 5)).toEqual([]);
      const fell = spawnStats.fallbacks - fallbacks;
      // Only fallback spawns may have a long way in, and fallbacks stay rare.
      expect(longWay).toBeLessThanOrEqual(fell);
      expect(fell / spawned).toBeLessThanOrEqual(0.02);
    },
    30000,
  );
});

describe('The new maps', () => {
  it('Ruins: the start is in an open plaza', () => {
    const s = playingState(1, 'ruins');
    for (const w of s.walls) expect(distanceToRect({ x: 1920, y: 1280 }, w)).toBeGreaterThan(300);
  });

  it('Canyon: the bands are joined only through passes', () => {
    const s = playingState(1, 'canyon');
    // Straight up from the start: the band wall is in the way; through a pass the way is clear.
    expect(clearLine(s.walls, { x: 500, y: 960 }, { x: 500, y: 300 })).toBe(false);
    expect(clearLine(s.walls, { x: 980, y: 900 }, { x: 980, y: 300 })).toBe(true);
  });

  it('Canyon: every alcove is open on one side only', () => {
    const s = playingState(1, 'canyon');
    // Each alcove: from the back, the way out is only through its open side.
    for (const [x, back, out] of [
      [410, 600, 380],
      [1510, 600, 380],
      [2610, 600, 380],
      [3710, 600, 380],
      [710, 1320, 1540],
      [2110, 1320, 1540],
      [3110, 1320, 1540],
      [4110, 1320, 1540],
    ] as const) {
      expect(clearLine(s.walls, { x, y: back }, { x, y: out }, 14)).toBe(true);
      expect(clearLine(s.walls, { x, y: back }, { x: x - 150, y: back }, 0)).toBe(false);
      expect(clearLine(s.walls, { x, y: back }, { x: x + 150, y: back }, 0)).toBe(false);
    }
  });

  it('Fortress: the keep is left only through its four gates', () => {
    const s = playingState(1, 'fortress');
    const c = { x: 1920, y: 1280 };
    // Straight out through each gate is clear; diagonally out hits the keep.
    for (const to of [{ x: 1920, y: 800 }, { x: 1920, y: 1760 }, { x: 1300, y: 1280 }, { x: 2540, y: 1280 }]) {
      expect(clearLine(s.walls, c, to, 14)).toBe(true);
    }
    for (const to of [{ x: 1300, y: 800 }, { x: 2540, y: 800 }, { x: 1300, y: 1760 }, { x: 2540, y: 1760 }]) {
      expect(clearLine(s.walls, c, to)).toBe(false);
    }
  });

  it('Fortress: a built wall can narrow a gate, but the last open gate cannot be closed', () => {
    const s = playingState(1, 'fortress');
    s.enemies = [];
    s.shooters = [];
    Object.assign(s.players[0]!, { x: 1920, y: 1280 });
    // Three gates closed by walls 20 outside them (too narrow for anyone to pass).
    const closers: Wall[] = [
      { x: 1840, y: 960, w: 160, h: 20 },
      { x: 1840, y: 1580, w: 160, h: 20 },
      { x: 1440, y: 1200, w: 20, h: 160 },
    ];
    s.builtWalls = closers.map((w) => ({ ...w, hp: 10, owner: 1 }));
    expect(wallFits(s, { x: 2380, y: 1200, w: 20, h: 160 })).toBe(false);
    // Narrowing it, with room for the boss beside the wall, is allowed.
    expect(wallFits(s, { x: 2480, y: 1120, w: 20, h: 160 })).toBe(true);
  });
});
