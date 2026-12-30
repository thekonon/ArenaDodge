import { describe, expect, it } from 'vitest';
import { cameraFor, DEFAULT_MAP_ID, inputAim, inView, mapOf, MAPS, toMapAim, viewFocus, viewOf } from './maps';
import { createInitialState } from './state';
import { updateBoss } from './boss';
import {
  BOSS_RADIUS,
  BOSS_SHOT_SPEED,
  BULLET_SPEED,
  ENEMY_MIN_SPAWN_DISTANCE,
  PATH_CELL,
  PICKUP_MIN_SPAWN_DISTANCE,
  PICKUP_RADIUS,
  PICKUP_SPAWN_INTERVAL_TICKS,
  PLAYER_RADIUS,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  SHOOTER_RADIUS,
  SHOOTER_SHOT_SPEED,
  SPAWN_BAND,
  SPAWN_DETOUR_FACTOR,
  SPAWN_DETOUR_SLACK,
  TICKS_PER_SECOND,
  WAVE_DURATION_TICKS,
} from './constants';
import { advanceWave, enemyRadius, moveEnemies, spawnStats, spawnWave } from './enemies';
import { updateShooters } from './shooters';
import { updatePowerUps } from './powerups';
import { autoTarget, updateBullets, withAutoFire } from './shooting';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, playingState } from './testUtils';
import type { GameState, InputState, Vec } from './types';
import { clearPathFieldCache, distanceToRect, openCellsFor, pathField, pathFieldStats, walkDistance } from './walls';

const divide = MAPS.divide;

describe('Runs are played on a map', () => {
  it('a new game is on Divide unless told otherwise', () => {
    expect(DEFAULT_MAP_ID).toBe('divide');
    expect(createInitialState(1).mapId).toBe('divide');
    expect(createInitialState(1, undefined, 'group').mapId).toBe('divide');
    expect(mapOf(createInitialState(1, undefined, 'solo', 'classic'))).toBe(MAPS.classic);
  });
});

describe('The Divide map', () => {
  it('is 3 × 3 screens with its two walls meeting in a T, a start in the lower-left room and its own rules', () => {
    expect([divide.width, divide.height]).toEqual([2880, 1920]);
    expect(divide.walls).toEqual([
      { x: 0, y: 950, w: 2040, h: 20 },
      { x: 2030, y: 560, w: 20, h: 1000 },
    ]);
    const [across, down] = divide.walls;
    // The T: the end of the horizontal wall reaches into the vertical one.
    expect(across!.x + across!.w).toBeGreaterThan(down!.x);
    expect(across!.y).toBeGreaterThan(down!.y);
    expect(across!.y + across!.h).toBeLessThan(down!.y + down!.h);
    expect(divide.start).toEqual({ x: 960, y: 1440 });
    expect(divide.start.y).toBeGreaterThan(across!.y + across!.h);
    expect(divide.start.x).toBeLessThan(down!.x);
    expect(divide).toMatchObject({ waveWalls: false, spawns: 'offscreen', pickups: 'onscreen' });
  });

  it('the old arena stays as the internal classic map', () => {
    expect(MAPS.classic).toMatchObject({ width: 960, height: 640, walls: [], start: { x: 480, y: 320 }, waveWalls: true, spawns: 'edges', pickups: 'anywhere' });
  });
});

describe('Camera follows the player', () => {
  it('centres on the character', () => {
    expect(cameraFor(divide, { x: 1500, y: 1000 })).toEqual({ x: 1020, y: 680 });
  });

  it('stops at the map edges and in every corner', () => {
    expect(cameraFor(divide, { x: 100, y: 1800 })).toEqual({ x: 0, y: 1280 });
    expect(cameraFor(divide, { x: 14, y: 14 })).toEqual({ x: 0, y: 0 });
    expect(cameraFor(divide, { x: 2866, y: 14 })).toEqual({ x: 1920, y: 0 });
    expect(cameraFor(divide, { x: 2866, y: 1906 })).toEqual({ x: 1920, y: 1280 });
    expect(cameraFor(divide, { x: 14, y: 1906 })).toEqual({ x: 0, y: 1280 });
  });

  it('never moves on the one-screen classic map', () => {
    for (const p of [{ x: 14, y: 14 }, { x: 480, y: 320 }, { x: 946, y: 626 }]) expect(cameraFor(MAPS.classic, p)).toEqual({ x: 0, y: 0 });
    const s = playingState();
    expect(viewOf(s, s.players[0]!)).toEqual({ x: 0, y: 0, w: 960, h: 640 });
  });

  it('a member who is out, or watching, sees what the first teammate still in sees', () => {
    const s = groupPlayingState(3, 1, 'divide');
    Object.assign(member(s, 0), { x: 300, y: 300 });
    Object.assign(member(s, 1), { x: 1500, y: 1000 });
    Object.assign(member(s, 2), { x: 2500, y: 1500 });
    expect(viewFocus(s, member(s, 2))).toBe(member(s, 2));
    member(s, 0).out = true;
    expect(viewFocus(s, member(s, 0))).toBe(member(s, 1));
    expect(viewOf(s, member(s, 0))).toEqual({ x: 1020, y: 680, w: 960, h: 640 });
    member(s, 1).inRun = false; // joined during the run: watching
    expect(viewFocus(s, member(s, 1))).toBe(member(s, 2));
    member(s, 2).out = true;
    expect(viewFocus(s, member(s, 2))).toBe(member(s, 2)); // nobody left in: their own
  });

  it('inView takes a margin', () => {
    const r = { x: 100, y: 100, w: 960, h: 640 };
    expect(inView(r, { x: 100, y: 100 })).toBe(true);
    expect(inView(r, { x: 90, y: 300 })).toBe(false);
    expect(inView(r, { x: 90, y: 300 }, 20)).toBe(true);
    expect(inView(r, { x: 110, y: 300 }, -20)).toBe(false);
  });
});

describe('A run on Divide', () => {
  const onDivide = (seed = 1) => {
    const s = playingState(seed, 'divide');
    for (const m of s.players) m.invulnerableTicks = 1e9;
    return s;
  };
  const toWave = (s: GameState, wave: number) => {
    s.wave = wave - 1;
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    s.enemies = [];
    s.boss = null;
    advanceWave(s);
    expect(s.wave).toBe(wave);
  };

  it('starts at (960, 1440) with its two walls, which stay on waves 2 and 5 with no random walls', () => {
    const s = onDivide();
    expect(member(s, 0)).toMatchObject({ x: 960, y: 1440 });
    expect(s.walls).toEqual(divide.walls);
    for (const wave of [2, 3, 5, 8]) {
      toWave(s, wave);
      expect(s.walls).toEqual(divide.walls);
    }
  });

  it('a group starts spread around the start point', () => {
    const s = groupPlayingState(4, 1, 'divide');
    const xs = s.players.map((m) => m.x);
    const ys = s.players.map((m) => m.y);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(960);
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(1440);
  });

  it("the character can't leave the 2880 × 1920 map or cross its walls", () => {
    const go = (keys: Partial<InputState>, ticks = 600) => {
      const s = onDivide();
      for (let t = 0; t < ticks; t++) {
        s.enemies = [];
        step(s, input(keys));
      }
      return member(s, 0);
    };
    expect(go({ left: true }).x).toBeCloseTo(PLAYER_RADIUS);
    expect(go({ down: true }).y).toBeCloseTo(1920 - PLAYER_RADIUS);
    expect(go({ up: true }).y).toBeCloseTo(970 + PLAYER_RADIUS);
    expect(go({ right: true }).x).toBeCloseTo(2030 - PLAYER_RADIUS);
    // Below the end of the upright wall, the way to the right is open, out to the map's edge.
    const s = onDivide();
    for (let t = 0; t < 900; t++) {
      s.enemies = [];
      step(s, input(t < 300 ? { down: true } : { right: true }));
    }
    expect(member(s, 0).x).toBeCloseTo(2880 - PLAYER_RADIUS);
  });

  it('bullets, boss shots and shooter shots fly on past 960 × 640 and are removed at the map edge', () => {
    const s = onDivide();
    s.boss = null;
    s.bullets = [{ x: 1500, y: 1700, vx: BULLET_SPEED, vy: 0, damage: 1 }];
    s.bossShots = [{ x: 1500, y: 1750, vx: BOSS_SHOT_SPEED, vy: 0 }];
    s.shooterShots = [{ x: 1500, y: 1800, vx: SHOOTER_SHOT_SPEED, vy: 0 }];
    for (let t = 0; t < 5; t++) {
      updateBullets(s);
      updateBoss(s);
      updateShooters(s);
    }
    expect([s.bullets.length, s.bossShots.length, s.shooterShots.length]).toEqual([1, 1, 1]);
    for (let t = 0; t < 3000; t++) {
      updateBullets(s);
      updateBoss(s);
      updateShooters(s);
    }
    expect([s.bullets.length, s.bossShots.length, s.shooterShots.length]).toEqual([0, 0, 0]);
  });

  it("every open cell is reachable for the boss's size", () => {
    const s = onDivide();
    const dist = pathField(s, 'boss');
    const { cols, rows, open } = openCellsFor(s, 'boss');
    expect([cols, rows]).toEqual([144, 96]);
    let openCount = 0;
    for (let i = 0; i < open.length; i++) {
      if (!open[i]) continue;
      openCount++;
      expect(dist[i]).toBeLessThan(Infinity);
    }
    expect(openCount).toBeGreaterThan(cols * rows * 0.8);
  });

  it('the cached, cell-keyed path field moves enemies exactly as a field computed afresh every tick', () => {
    const run = (fresh: boolean) => {
      const s = onDivide(3);
      // Behind the walls, in the upper rooms and the right side, so they need the way around.
      s.enemies = [];
      for (let i = 0; i < 12; i++) s.enemies.push(enemyAt(200 + i * 220, i % 2 ? 300 : 700, 1));
      s.waveTicks = -1e9;
      const trace: number[] = [];
      for (let t = 0; t < 900; t++) {
        if (fresh) clearPathFieldCache();
        step(s, input(t % 300 < 150 ? { up: true, left: t % 2 === 0 } : { right: true }));
        for (const e of s.enemies) trace.push(e.x, e.y);
      }
      return trace;
    };
    const cached = run(false);
    expect(cached.length).toBeGreaterThan(1000);
    const before = pathFieldStats.computed;
    expect(run(true)).toEqual(cached);
    // The fresh run really did compute fields along the way.
    expect(pathFieldStats.computed - before).toBeGreaterThan(100);
  }, 20000);
});

describe('Enemies spawn just off-screen on Divide', () => {
  const layouts: Vec[][] = [
    [{ x: 960, y: 1440 }],
    [{ x: 40, y: 1880 }],
    [{ x: 2400, y: 300 }],
    [{ x: 2000, y: 1000 }],
    [
      { x: 300, y: 300 },
      { x: 2600, y: 300 },
      { x: 300, y: 1700 },
      { x: 2600, y: 1700 },
    ],
    [
      { x: 500, y: 600 },
      { x: 1500, y: 1300 },
      { x: 2500, y: 1000 },
      { x: 1400, y: 200 },
    ],
  ];

  it('every enemy, shooter and boss of a wave is inside the map, off every view, near one, clear of walls and players, with a short way in', () => {
    const fallbacks = spawnStats.fallbacks;
    let spawned = 0;
    const problems: string[] = [];
    for (let seed = 1; seed <= 25; seed++) {
      for (const layout of layouts) {
        const s = layout.length === 1 ? playingState(seed, 'divide') : groupPlayingState(layout.length, seed, 'divide');
        s.players.forEach((m, i) => Object.assign(m, layout[i]));
        for (const wave of [1, 3, 5, 10, 15]) {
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
            if (p.x < r || p.y < r || p.x > divide.width - r || p.y > divide.height - r) fail('outside the map');
            if (views.some((v) => inView(v, p, r))) fail('on a screen');
            if (!views.some((v) => inView(v, p, SPAWN_BAND + r))) fail('far from every view');
            const straight = Math.min(...s.players.map((m) => Math.hypot(m.x - p.x, m.y - p.y)));
            if (walkDistance(s, p, cls) > SPAWN_DETOUR_FACTOR * straight + SPAWN_DETOUR_SLACK) fail('behind a wall (long way in)');
            if (s.walls.some((w) => distanceToRect(p, w) < r + 10)) fail('near a wall');
            if (s.players.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < ENEMY_MIN_SPAWN_DISTANCE)) fail('near a player');
          }
        }
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
    expect(spawned).toBeGreaterThan(5000);
    expect(spawnStats.fallbacks - fallbacks).toBe(0);
  }, 20000);

  it('a run on Divide starts with its first wave out of sight', () => {
    const s = playingState(7, 'divide');
    const view = viewOf(s, member(s, 0));
    expect(s.enemies.length).toBeGreaterThan(0);
    for (const e of s.enemies) expect(inView(view, e, enemyRadius(e.tier))).toBe(false);
  });
});

describe('Pickups and auto-fire on Divide', () => {
  it('pickups appear inside a player view, at least 150 from players and clear of walls', () => {
    const problems: string[] = [];
    let made = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const layout of [[{ x: 960, y: 1440 }], [{ x: 2000, y: 1000 }], [{ x: 300, y: 300 }, { x: 2600, y: 1700 }, { x: 1500, y: 600 }]]) {
        const s = layout.length === 1 ? playingState(seed, 'divide') : groupPlayingState(layout.length, seed, 'divide');
        s.players.forEach((m, i) => Object.assign(m, layout[i]));
        for (let k = 0; k < 5; k++) {
          s.pickup = null;
          s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
          updatePowerUps(s);
          const p = s.pickup!;
          expect(p).not.toBeNull();
          made++;
          const views = s.players.map((m) => viewOf(s, m));
          if (!views.some((v) => inView(v, p, -PICKUP_RADIUS))) problems.push(`off-screen ${seed} ${p.x},${p.y}`);
          if (s.players.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < PICKUP_MIN_SPAWN_DISTANCE)) problems.push(`near a player ${seed}`);
          if (s.walls.some((w) => distanceToRect(p, w) < PICKUP_RADIUS + 10)) problems.push(`near a wall ${seed}`);
        }
      }
    }
    expect(made).toBe(900);
    expect(problems).toEqual([]);
  });

  it('auto-fire ignores an enemy just outside the view and shoots one just inside', () => {
    const s = playingState(1, 'divide');
    const m = member(s, 0);
    const view = viewOf(s, m);
    s.enemies = [enemyAt(view.x + view.w + 5, m.y)];
    expect(autoTarget(s, m)).toBeNull();
    expect(withAutoFire(s, input({ autoFire: true }), m).fire).toBe(false);
    s.enemies.push(enemyAt(view.x - 5, m.y + 10), enemyAt(m.x, view.y + 3));
    expect(autoTarget(s, m)).toBe(s.enemies[2]);
    expect(withAutoFire(s, input({ autoFire: true }), m).fire).toBe(true);
  });

  it('on the old arena every enemy is in view, as before', () => {
    const s = playingState(1);
    const m = member(s, 0);
    s.enemies = [enemyAt(950, 630), enemyAt(10, 10)];
    m.x = 900;
    m.y = 600;
    expect(autoTarget(s, m)).toBe(s.enemies[0]);
  });
});

describe('Aim in map positions', () => {
  it('toMapAim adds the camera, and keeps a missing aim missing', () => {
    expect(toMapAim({ x: 10, y: 20 }, { x: 480, y: 1120 })).toEqual({ x: 490, y: 1140 });
    expect(toMapAim({ x: 10, y: 20 }, { x: 0, y: 0 })).toEqual({ x: 10, y: 20 });
    expect(toMapAim(null, { x: 480, y: 1120 })).toBeNull();
  });

  it('on Divide the cursor at the screen centre aims at the view centre, which is the character', () => {
    const s = playingState(1, 'divide');
    const m = member(s, 0);
    const view = viewOf(s, m);
    const aim = inputAim(s, m, { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
    expect(aim).toEqual({ x: view.x + view.w / 2, y: view.y + view.h / 2 });
    expect(aim).toEqual({ x: m.x, y: m.y });
    // In a corner the camera stops, and the same cursor aims off the character.
    m.x = 50;
    m.y = 1900;
    expect(inputAim(s, m, { x: 480, y: 320 })).toEqual({ x: 480, y: 1280 + 320 });
  });

  it('in the shop and on the start screen the aim stays a screen position (the layout drag is on screen)', () => {
    const s = createInitialState(1);
    expect(inputAim(s, member(s, 0), { x: 100, y: 200 })).toEqual({ x: 100, y: 200 });
    const g = groupPlayingState(2, 1, 'divide');
    g.phase = 'shop';
    expect(inputAim(g, member(g, 0), { x: 100, y: 200 })).toEqual({ x: 100, y: 200 });
  });

  it('on the old arena the aim is unchanged during a run too', () => {
    const s = playingState(1);
    expect(inputAim(s, member(s, 0), { x: 700, y: 30 })).toEqual({ x: 700, y: 30 });
  });
});

describe('Walking distance to the players', () => {
  it('next to the player it is about the straight distance', () => {
    const s = playingState(1, 'divide');
    const at = { x: 960 + 300, y: 1440 + 100 };
    const straight = Math.hypot(300, 100);
    const walk = walkDistance(s, at, 'small');
    expect(walk).toBeGreaterThanOrEqual(straight - 2 * PATH_CELL);
    expect(walk).toBeLessThan(straight * 1.1 + PATH_CELL);
  });

  it('just above the long wall, with the player just below it, it is far beyond the detour limit', () => {
    const s = playingState(1, 'divide');
    Object.assign(member(s, 0), { x: 960, y: 1000 });
    const at = { x: 960, y: 900 };
    const straight = Math.hypot(0, 100);
    expect(walkDistance(s, at, 'small')).toBeGreaterThan(SPAWN_DETOUR_FACTOR * straight + SPAWN_DETOUR_SLACK + 1000);
    expect(walkDistance(s, at, 'boss')).toBeGreaterThan(walkDistance(s, at, 'small'));
  });

  it('inside a wall there is no way', () => {
    const s = playingState(1, 'divide');
    expect(walkDistance(s, { x: 500, y: 960 }, 'small')).toBe(Infinity);
    expect(walkDistance(s, { x: 2040, y: 1200 }, 'boss')).toBe(Infinity);
  });
});

describe('Spawns have a short way in', () => {
  it('with the player just below the long wall, nothing of waves 1–15 appears above it', () => {
    const above: string[] = [];
    for (let seed = 1; seed <= 25; seed++) {
      const s = playingState(seed, 'divide');
      Object.assign(member(s, 0), { x: 960, y: 990 });
      for (let wave = 1; wave <= 15; wave++) {
        s.wave = wave;
        spawnWave(s);
        for (const p of [...s.enemies, ...s.shooters, ...(s.boss ? [s.boss] : [])]) {
          if (p.y < 950) above.push(`seed ${seed} wave ${wave} at ${Math.round(p.x)},${Math.round(p.y)}`);
        }
      }
    }
    expect(above).toEqual([]);
  }, 20000);

  it("a boss wave's boss has a short way in for its own size", () => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const at of [{ x: 960, y: 1440 }, { x: 2000, y: 1000 }, { x: 2400, y: 300 }]) {
        const s = playingState(seed, 'divide');
        Object.assign(member(s, 0), at);
        s.wave = 5;
        spawnWave(s);
        const b = s.boss!;
        const straight = Math.hypot(b.x - at.x, b.y - at.y);
        expect(walkDistance(s, b, 'boss')).toBeLessThanOrEqual(SPAWN_DETOUR_FACTOR * straight + SPAWN_DETOUR_SLACK);
      }
    }
  });

  it('on wave 1 every enemy reaches a player standing still in the start room within 16 seconds', () => {
    const late: string[] = [];
    for (let seed = 1; seed <= 25; seed++) {
      const s = playingState(seed, 'divide');
      const p = member(s, 0);
      const pending = new Set(s.enemies);
      for (let t = 0; t < 16 * TICKS_PER_SECOND && pending.size > 0; t++) {
        moveEnemies(s);
        for (const e of pending) if (Math.hypot(e.x - p.x, e.y - p.y) < PLAYER_RADIUS + enemyRadius(e.tier) + 2) pending.delete(e);
      }
      for (const e of pending) late.push(`seed ${seed} enemy at ${Math.round(e.x)},${Math.round(e.y)}`);
    }
    expect(late).toEqual([]);
  });
});
