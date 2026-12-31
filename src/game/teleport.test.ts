import { describe, expect, it } from 'vitest';
import { damageBoss } from './boss';
import { CLEARED_WAVE_SECONDS, ENEMY_MIN_SPAWN_DISTANCE, PLAYER_RADIUS, SHOOTER_RADIUS, SHOP_INPUT_GUARD_TICKS, TICKS_PER_SECOND } from './constants';
import { enemyRadius } from './enemies';
import { MAP_ORDER, MAPS, mapOf } from './maps';
import { distance } from './math';
import { endRun } from './shop';
import { startRun } from './state';
import { step } from './step';
import { groupPlayingState, groupState, input, member, playingState } from './testUtils';
import type { GameState, MapId } from './types';
import { distanceToRect, openAreaCount, walkDistance } from './walls';

const COUNTDOWN = CLEARED_WAVE_SECONDS * TICKS_PER_SECOND;

/** A group run on `from` in boss wave `wave`, with teleport mode on and only the boss alive. */
function bossWave(from: MapId, seed = 1, players = 2, wave = 5): GameState {
  const s = groupPlayingState(players, seed, from);
  s.teleportMode = true;
  s.wave = wave;
  s.enemies = [];
  s.boss = { x: 40, y: 40, hp: 1, maxHp: 50, shotTicks: 1e9 };
  return s;
}
const defeatBoss = (s: GameState) => damageBoss(s, 1, 1);
const ticks = (s: GameState, n: number) => {
  for (let t = 0; t < n; t++) step(s, []);
};

describe('Switching teleport mode', () => {
  function shop(): GameState {
    const s = groupState(['Ana', 'Ben']);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    return s;
  }

  it('is off for a new group; T switches it, for everyone, and clears the ready marks', () => {
    const s = shop();
    expect(s.teleportMode).toBe(false);
    step(s, [input({ action: true }), input()]);
    expect(member(s, 0).ready).toBe(true);
    const rev = s.progressRevision;
    step(s, [input(), input({ teleport: true })]);
    expect([s.teleportMode, member(s, 0).ready, s.progressRevision]).toEqual([true, false, rev + 1]);
    step(s, [input({ teleport: true }), input()]);
    expect(s.teleportMode).toBe(false);
  });

  it('not while paused, with a popup open, or in solo', () => {
    const paused = groupPlayingState(2);
    step(paused, [input({ pause: true })]);
    step(paused, [input({ teleport: true })]);
    expect(paused.teleportMode).toBe(false);
    for (const popup of ['mapMenuOpen', 'layoutOpen'] as const) {
      const s = shop();
      member(s, 0)[popup] = true;
      step(s, [input({ teleport: true })]);
      expect(s.teleportMode).toBe(false);
    }
    const solo = playingState();
    endRun(solo);
    step(solo, input({ teleport: true }));
    expect(solo.teleportMode).toBe(false);
  });
});

describe('A defeated boss picks the next map', () => {
  it('any of the four others about equally often, never the current one', () => {
    const counts = new Map<string, number>();
    for (let seed = 1; seed <= 400; seed++) {
      const s = bossWave('ruins', seed * 7919, 1);
      defeatBoss(s);
      counts.set(s.teleportTo!, (counts.get(s.teleportTo!) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['canyon', 'classic', 'divide', 'fortress']);
    for (const n of counts.values()) expect(n).toBeGreaterThan(65);
  }, 20_000);

  it('with the mode off or in solo: no map and no random number drawn', () => {
    const off = bossWave('divide');
    off.teleportMode = false;
    const solo = playingState(1, 'divide');
    solo.boss = { x: 40, y: 40, hp: 1, maxHp: 50, shotTicks: 1e9 };
    for (const s of [off, solo]) {
      const rng = s.rng;
      defeatBoss(s);
      expect([s.teleportTo, s.rng]).toEqual([null, rng]);
      s.enemies = [];
      ticks(s, COUNTDOWN);
      expect(s.mapId).toBe('divide');
    }
    expect(off.wave).toBe(6);
  });
});

describe('The teleport', () => {
  it('3 seconds after the boss falls the next wave starts on the picked map, not before', () => {
    const s = bossWave('divide');
    defeatBoss(s);
    const to = s.teleportTo!;
    ticks(s, COUNTDOWN - 1);
    expect([s.mapId, s.wave]).toEqual(['divide', 5]);
    ticks(s, 1);
    expect([s.mapId, s.wave, s.teleportTo, s.chosenMapId]).toEqual([to, 6, null, 'divide']);
  });

  it('from and to every map: players on open floor by the start, the wave clear of them and of the walls, with a way in', () => {
    for (const from of MAP_ORDER) {
      for (const to of MAP_ORDER) {
        if (from === to) continue;
        for (const wave of [5, 10]) {
          const s = bossWave(from, 11 + wave, 4, wave);
          defeatBoss(s);
          s.teleportTo = to;
          ticks(s, COUNTDOWN);
          const map = mapOf(s);
          const label = `${from} to ${to}, wave ${s.wave}`;
          expect(map, label).toBe(MAPS[to]);
          expect(s.enemies.length + s.shooters.length, label).toBeGreaterThan(20);
          // One connected area for the boss's size: the next boss can reach the players from wherever it comes.
          expect(openAreaCount(s, 'boss'), label).toBe(1);
          for (const m of s.players) {
            expect(distance(m, map.start), label).toBeLessThan(150);
            for (const w of s.walls) expect(distanceToRect(m, w), label).toBeGreaterThanOrEqual(PLAYER_RADIUS);
          }
          const movers = [...s.enemies.map((e) => ({ e, r: enemyRadius(e.tier) })), ...s.shooters.map((e) => ({ e, r: SHOOTER_RADIUS }))];
          for (const { e, r } of movers) {
            expect(e.x >= 0 && e.y >= 0 && e.x <= map.width && e.y <= map.height, label).toBe(true);
            // The wave has already moved for one tick, hence the few units of slack.
            for (const m of s.players) expect(distance(e, m), label).toBeGreaterThan(ENEMY_MIN_SPAWN_DISTANCE - 5);
            for (const w of s.walls) expect(distanceToRect(e, w), label).toBeGreaterThan(r - 5);
            // On Arena enemies start right on the edge, outside the path grid's open cells, and walk straight in.
            if (map.spawns === 'offscreen') expect(walkDistance(s, e, 'small'), label).toBeLessThan(Infinity);
          }
        }
      }
    }
  }, 20_000);

  it('players keep what they carry, and the score and wave go on', () => {
    const s = bossWave('divide');
    s.progress.lifeLevel = 2;
    Object.assign(member(s, 0), { lives: 2, shielded: true, grenades: 1, lasers: 1, turrets: 1, speedBoostTicks: 600, killsTowardLife: 7 });
    defeatBoss(s);
    const score = s.score;
    ticks(s, COUNTDOWN);
    expect(member(s, 0)).toMatchObject({ lives: 2, shielded: true, grenades: 1, lasers: 1, turrets: 1, killsTowardLife: 8 });
    expect(member(s, 0).speedBoostTicks).toBe(600 - COUNTDOWN);
    expect(s.score).toBeGreaterThan(score);
  });

  it('again after the next boss, to another map again', () => {
    const s = bossWave('divide');
    defeatBoss(s);
    ticks(s, COUNTDOWN);
    const first = s.mapId;
    s.wave = 10;
    s.enemies = [];
    s.shooters = [];
    s.boss = { x: 40, y: 40, hp: 1, maxHp: 100, shotTicks: 1e9 };
    defeatBoss(s);
    ticks(s, COUNTDOWN);
    expect(s.mapId).not.toBe(first);
    expect(s.wave).toBe(11);
  });

  it('a player who is out stays out, and a later revive puts them beside a teammate on the new map', () => {
    const s = bossWave('divide', 3, 3);
    Object.assign(member(s, 2), { out: true, outTick: 1 });
    defeatBoss(s);
    s.teleportTo = 'canyon';
    ticks(s, COUNTDOWN);
    expect(member(s, 2).out).toBe(true);
    step(s, [input({ pause: true })]);
    s.progress.coins = 10_000;
    step(s, [input({ buy9: true })]);
    expect(member(s, 2)).toMatchObject({ out: false, x: member(s, 0).x, y: member(s, 0).y });
    expect(distance(member(s, 2), MAPS.canyon.start)).toBeLessThan(150);
  });

  it('a pause holds the countdown', () => {
    const s = bossWave('divide');
    defeatBoss(s);
    ticks(s, 60);
    const left = s.waveTicks;
    step(s, [input({ pause: true })]);
    ticks(s, 600);
    expect([s.waveTicks, s.mapId, s.teleportTo === null]).toEqual([left, 'divide', false]);
    step(s, [input({ action: true }), input({ action: true })]);
    ticks(s, COUNTDOWN - 60 + 1);
    expect(s.mapId).not.toBe('divide');
  });
});

describe('What stays behind', () => {
  it('nothing placed, dropped or flying follows, and nothing is paid back', () => {
    const s = bossWave('divide');
    defeatBoss(s);
    ticks(s, COUNTDOWN - 1);
    s.progress.coins = 500;
    const at = { x: 1500, y: 1000 };
    s.turrets = [{ ...at, hp: 20, owner: 1, cooldownTicks: 1e9 } as never, { ...at, x: 1700, hp: 20, owner: 2, cooldownTicks: 1e9 } as never];
    s.builtWalls = [{ x: 1500, y: 1200, w: 160, h: 20, hp: 10, owner: 1 }];
    s.bossShots = [{ ...at, vx: 1, vy: 0 }];
    s.shooterShots = [{ ...at, vx: 1, vy: 0 } as never];
    s.bullets = [{ ...at, vx: 1, vy: 0 } as never];
    s.pickup = { ...at, kind: 'shield', ageTicks: 0 };
    ticks(s, 1);
    expect(s.wave).toBe(6);
    for (const list of [s.turrets, s.builtWalls, s.bossShots, s.shooterShots, s.bullets, s.grenades, s.blasts, s.laserBeams]) expect(list).toEqual([]);
    expect(s.pickup).toBeNull();
    expect(s.players.map((m) => m.turrets)).toEqual([0, 0]);
    expect(s.progress.coins).toBe(500);
  });
});

describe("The group's chosen map stays", () => {
  it('the next run starts on it again, with nothing pending', () => {
    const s = bossWave('divide');
    defeatBoss(s);
    ticks(s, COUNTDOWN);
    defeatBoss(Object.assign(s, { boss: { x: 40, y: 40, hp: 1, maxHp: 1, shotTicks: 1e9 } }));
    expect(s.teleportTo).not.toBeNull();
    // Everyone is hit during the second countdown: no teleport, the run just ends.
    endRun(s);
    const last = s.mapId;
    ticks(s, 600);
    expect([s.phase, s.mapId, s.chosenMapId]).toEqual(['shop', last, 'divide']);
    startRun(s);
    expect([s.mapId, s.teleportTo, s.teleportMode]).toEqual(['divide', null, true]);
    expect(s.walls).toEqual(MAPS.divide.walls);
  });
});
