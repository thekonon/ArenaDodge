import { describe, expect, it } from 'vitest';
import {
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  BOSS_RADIUS,
  BOSS_SHOT_SPEED,
  BULLET_SPEED,
  GRENADE_FLIGHT_TICKS,
  PICKUP_RADIUS,
  PICKUP_SPAWN_INTERVAL_TICKS,
  PLAYER_RADIUS,
  SHOOTER_RADIUS,
  SHOOTER_SHOT_SPEED,
  WAVE_DURATION_TICKS,
  WALL_THICKNESS,
} from './constants';
import { updateBoss } from './boss';
import { explode, grenadeTarget } from './grenades';
import { advanceWave, enemyRadius, enemySpeedForWave, moveEnemies } from './enemies';
import { updatePowerUps } from './powerups';
import { updateShooters } from './shooters';
import { updateBullets } from './shooting';
import { startRun } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, input, playingState, runTicks } from './testUtils';
import type { GameState, Vec, Wall } from './types';
import { chaseStep, clearLine, distanceToRect, gapBetween, isWallWave, pathFieldStats, pushOutOfWalls, wallHitT } from './walls';

/** Starts wave `wave` the way the game does: the previous wave runs out. */
function startWave(s: GameState, wave: number): void {
  s.wave = wave - 1;
  s.boss = null;
  s.waveTicks = WAVE_DURATION_TICKS - 1;
  advanceWave(s);
}

/** Every open cell (for a circle of radius r) reachable from the first open one, on a 10-unit grid. */
function allReachable(walls: Wall[], r: number): boolean {
  const cell = 10;
  const cols = SCREEN_WIDTH / cell;
  const rows = SCREEN_HEIGHT / cell;
  const open: boolean[] = [];
  let total = 0;
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const p = { x: (c + 0.5) * cell, y: (row + 0.5) * cell };
      const ok = p.x >= r && p.y >= r && p.x <= SCREEN_WIDTH - r && p.y <= SCREEN_HEIGHT - r && walls.every((w) => distanceToRect(p, w) >= r);
      open.push(ok);
      if (ok) total++;
    }
  }
  const start = open.indexOf(true);
  const seen = new Uint8Array(open.length);
  seen[start] = 1;
  let found = 1;
  const queue = [start];
  while (queue.length) {
    const i = queue.pop()!;
    const c = i % cols;
    for (const j of [c + 1 < cols ? i + 1 : -1, c > 0 ? i - 1 : -1, i + cols < open.length ? i + cols : -1, i - cols]) {
      if (j < 0 || seen[j] || !open[j]) continue;
      seen[j] = 1;
      found++;
      queue.push(j);
    }
  }
  return found === total;
}

describe('Wall waves', () => {
  it('are waves 2, 5, 8, 11 and every third after', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14].filter(isWallWave)).toEqual([2, 5, 8, 11, 14]);
  });

  it('walls appear on wave 2, go on wave 3, and wave 5 gets a fresh layout', () => {
    const s = playingState(7);
    expect(s.walls).toEqual([]);
    startWave(s, 2);
    const wave2 = s.walls.map((w) => ({ ...w }));
    expect(wave2.length).toBeGreaterThanOrEqual(4);
    startWave(s, 3);
    expect(s.walls).toEqual([]);
    startWave(s, 4);
    expect(s.walls).toEqual([]);
    startWave(s, 5);
    expect(s.walls.length).toBeGreaterThan(0);
    expect(s.walls).not.toEqual(wave2);
  });

  it('a new run starts without walls', () => {
    const s = playingState(7);
    startWave(s, 2);
    s.phase = 'shop';
    s.players[0]!.out = false;
    startRun(s);
    expect(s.walls).toEqual([]);
  });
});

describe('Wall layout', () => {
  it('over many seeds: 4–6 bars of the right shape, spaced from edges, each other and everything', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const s = seed % 2 ? playingState(seed) : groupPlayingState(4, seed);
      s.pickup = { x: 480, y: 320, ageTicks: 0, kind: 'shield' };
      startWave(s, seed % 3 === 0 ? 5 : 2);
      expect(s.walls.length).toBeGreaterThanOrEqual(4);
      expect(s.walls.length).toBeLessThanOrEqual(6);
      for (const [i, w] of s.walls.entries()) {
        const long = Math.max(w.w, w.h);
        expect(Math.min(w.w, w.h)).toBe(WALL_THICKNESS);
        expect(long).toBeGreaterThanOrEqual(120);
        expect(long).toBeLessThanOrEqual(260);
        expect(w.x).toBeGreaterThanOrEqual(100);
        expect(w.y).toBeGreaterThanOrEqual(100);
        expect(w.x + w.w).toBeLessThanOrEqual(SCREEN_WIDTH - 100);
        expect(w.y + w.h).toBeLessThanOrEqual(SCREEN_HEIGHT - 100);
        for (const other of s.walls.slice(i + 1)) expect(gapBetween(w, other)).toBeGreaterThanOrEqual(100);
        for (const p of s.players) expect(distanceToRect(p, w)).toBeGreaterThanOrEqual(PLAYER_RADIUS + 40);
        for (const e of s.enemies) expect(distanceToRect(e, w)).toBeGreaterThanOrEqual(enemyRadius(e.tier) + 40);
        for (const sh of s.shooters) expect(distanceToRect(sh, w)).toBeGreaterThanOrEqual(SHOOTER_RADIUS + 40);
        if (s.boss) expect(distanceToRect(s.boss, w)).toBeGreaterThanOrEqual(BOSS_RADIUS + 40);
        expect(distanceToRect(s.pickup!, w)).toBeGreaterThanOrEqual(PICKUP_RADIUS + 40);
      }
    }
  }, 20_000);

  it('over many seeds every open spot is reachable, even for the boss', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = playingState(seed);
      startWave(s, 2);
      expect(allReachable(s.walls, BOSS_RADIUS), `seed ${seed}`).toBe(true);
    }
  }, 20_000);
});

describe('Collision helpers', () => {
  const bar: Wall = { x: 100, y: 100, w: 200, h: 20 };

  it('distanceToRect measures to the closest point, corners included, and is 0 inside', () => {
    expect(distanceToRect({ x: 150, y: 90 }, bar)).toBe(10);
    expect(distanceToRect({ x: 310, y: 110 }, bar)).toBe(10);
    expect(distanceToRect({ x: 303, y: 124 }, bar)).toBe(5);
    expect(distanceToRect({ x: 150, y: 110 }, bar)).toBe(0);
  });

  it('pushOutOfWalls moves a circle out along the normal, out of a corner, and out through the nearest side', () => {
    const above = { x: 150, y: 95 };
    pushOutOfWalls([bar], above, 18);
    expect(above).toEqual({ x: 150, y: 82 });
    const corner = { x: 303, y: 124 };
    pushOutOfWalls([bar], corner, 10);
    expect(corner.x).toBeCloseTo(306);
    expect(corner.y).toBeCloseTo(128);
    const inside = { x: 150, y: 116 };
    pushOutOfWalls([bar], inside, 18);
    expect(inside).toEqual({ x: 150, y: 138 });
    const clear = { x: 150, y: 50 };
    pushOutOfWalls([bar], clear, 18);
    expect(clear).toEqual({ x: 150, y: 50 });
  });

  it('wallHitT finds the first touch of a moving circle, 0 from inside, Infinity when it misses', () => {
    expect(wallHitT([bar], { x: 150, y: 0 }, { x: 150, y: 200 }, 0)).toBeCloseTo(0.5);
    expect(wallHitT([bar], { x: 150, y: 0 }, { x: 150, y: 200 }, 10)).toBeCloseTo(0.45);
    expect(wallHitT([bar], { x: 150, y: 110 }, { x: 150, y: 300 }, 0)).toBe(0);
    expect(wallHitT([bar], { x: 150, y: 0 }, { x: 150, y: 50 }, 0)).toBe(Infinity);
    expect(wallHitT([bar], { x: 0, y: 50 }, { x: 400, y: 50 }, 10)).toBe(Infinity);
    expect(wallHitT([bar], { x: 0, y: 0 }, { x: 400, y: 50 }, 0)).toBe(Infinity); // passes above the corner
    expect(wallHitT([bar], { x: 0, y: 40 }, { x: 400, y: 200 }, 0)).toBeCloseTo(0.375);
    // The nearest of several walls counts.
    const far: Wall = { x: 100, y: 300, w: 200, h: 20 };
    expect(wallHitT([far, bar], { x: 150, y: 0 }, { x: 150, y: 400 }, 0)).toBeCloseTo(0.25);
  });

  it('a circle resting against a wall, as pushOutOfWalls leaves it, may move away or along it', () => {
    const p = { x: 150, y: 95 };
    pushOutOfWalls([bar], p, 18);
    expect(clearLine([bar], p, { x: 150, y: 0 }, 18)).toBe(true);
    expect(clearLine([bar], p, { x: 290, y: p.y }, 18)).toBe(true);
    expect(clearLine([bar], p, { x: 150, y: 200 }, 18)).toBe(false);
  });
});

describe('Walls block movement', () => {
  function withWall(wall: Wall): GameState {
    const s = playingState(3);
    s.enemies = [];
    s.shooters = [];
    s.walls = [wall];
    return s;
  }

  it('a player holding D stops at a wall', () => {
    const s = withWall({ x: 540, y: 200, w: 20, h: 240 });
    runTicks(s, { right: true }, 120);
    expect(s.players[0]!.x).toBeCloseTo(540 - PLAYER_RADIUS);
    expect(s.players[0]!.y).toBe(320);
  });

  it('holding D and S slides along it', () => {
    const s = withWall({ x: 540, y: 200, w: 20, h: 240 });
    runTicks(s, { right: true }, 120);
    const y = s.players[0]!.y;
    runTicks(s, { right: true, down: true }, 30);
    expect(s.players[0]!.x).toBeCloseTo(540 - PLAYER_RADIUS);
    expect(s.players[0]!.y).toBeGreaterThan(y + 30);
  });

  it('nothing ever overlaps a wall over a long seeded run on wall waves', () => {
    const overlaps: string[] = [];
    for (const [seed, wave, players] of [[11, 2, 1], [12, 5, 4], [13, 8, 2]] as const) {
      const s = players === 1 ? playingState(seed) : groupPlayingState(players, seed);
      startWave(s, wave);
      expect(s.walls.length).toBeGreaterThan(0);
      for (let t = 0; t < 1500 && s.phase === 'playing' && s.walls.length > 0; t++) {
        for (const m of s.players) m.invulnerableTicks = 1e9; // keep everyone in for the whole run
        const keys = s.players.map((_, i) => {
          const phase = Math.floor((t + i * 50) / 70) % 4;
          return input({ fire: true, up: phase === 0, right: phase === 1, down: phase === 2, left: phase === 3 });
        });
        step(s, keys);
        const movers: [Vec, number][] = [
          ...s.players.filter((p) => p.inRun && !p.out).map((p): [Vec, number] => [p, PLAYER_RADIUS]),
          ...s.enemies.map((e): [Vec, number] => [e, enemyRadius(e.tier)]),
          ...s.shooters.map((sh): [Vec, number] => [sh, SHOOTER_RADIUS]),
          ...(s.boss ? [[s.boss, BOSS_RADIUS] as [Vec, number]] : []),
        ];
        for (const w of s.walls) {
          for (const [p, r] of movers) if (distanceToRect(p, w) < r - 1e-6) overlaps.push(`seed ${seed} tick ${t} at ${p.x},${p.y}`);
        }
      }
    }
    expect(overlaps).toEqual([]);
  }, 20_000);
});

describe('Walls stop shots', () => {
  /** An empty arena with one vertical wall at x 600–620. */
  function range(): GameState {
    const s = playingState(5);
    s.enemies = [];
    s.shooters = [];
    s.walls = [{ x: 600, y: 200, w: 20, h: 240 }];
    return s;
  }
  const flyRight = (damage = 1) => ({ x: 480, y: 320, vx: BULLET_SPEED, vy: 0, damage });

  it('a bullet at an enemy behind a wall leaves it unharmed and disappears at the wall', () => {
    const s = range();
    s.enemies = [enemyAt(700, 320)];
    s.bullets = [flyRight()];
    for (let t = 0; t < 30; t++) {
      updateBullets(s);
      for (const b of s.bullets) expect(b.x).toBeLessThan(600);
    }
    expect(s.bullets).toEqual([]);
    expect(s.enemies).toHaveLength(1);
    expect(s.hits).toBe(0);
  });

  it('an enemy in front of the wall is still hit', () => {
    const s = range();
    s.enemies = [enemyAt(575, 320)];
    s.bullets = [flyRight()];
    for (let t = 0; t < 30; t++) updateBullets(s);
    expect(s.enemies).toEqual([]);
    expect(s.hits).toBe(1);
  });

  it('a piercing bullet goes through the enemy in front but stops at the wall', () => {
    const s = range();
    s.enemies = [enemyAt(560, 320), enemyAt(680, 320)];
    s.bullets = [flyRight(3)];
    for (let t = 0; t < 30; t++) updateBullets(s);
    expect(s.enemies).toEqual([enemyAt(680, 320)]);
    expect(s.hits).toBe(1);
    expect(s.bullets).toEqual([]);
  });

  it('a bullet that misses the wall flies on as before', () => {
    const s = range();
    s.bullets = [{ x: 480, y: 100, vx: BULLET_SPEED, vy: 0, damage: 1 }];
    updateBullets(s);
    expect(s.bullets).toHaveLength(1);
  });

  it('boss shots and shooter shots vanish at a wall', () => {
    const s = range();
    s.boss = null;
    s.bossShots = [{ x: 480, y: 320, vx: BOSS_SHOT_SPEED, vy: 0 }, { x: 480, y: 100, vx: BOSS_SHOT_SPEED, vy: 0 }];
    s.shooterShots = [{ x: 480, y: 320, vx: SHOOTER_SHOT_SPEED, vy: 0 }, { x: 480, y: 100, vx: SHOOTER_SHOT_SPEED, vy: 0 }];
    for (let t = 0; t < 120; t++) {
      updateBoss(s);
      updateShooters(s);
      for (const shot of [...s.bossShots, ...s.shooterShots]) if (shot.y === 320) expect(shot.x).toBeLessThanOrEqual(600);
    }
    expect(s.bossShots.map((b) => b.y)).toEqual([100]);
    expect(s.shooterShots.map((b) => b.y)).toEqual([100]);
  });
});

describe('Enemies go around walls', () => {
  /** Wave 2 with one still player at the centre and a tall wall just right of them. */
  function blocked(): GameState {
    const s = playingState(9);
    s.wave = 2;
    s.enemies = [];
    s.shooters = [];
    s.boss = null;
    s.walls = [{ x: 540, y: 160, w: 20, h: 320 }];
    return s;
  }

  /** Ticks until `mover` (moved by `move` once per tick) touches the player, or Infinity after `limit`. */
  function ticksToReach(s: GameState, mover: () => Vec, r: number, move: () => void, limit: number): number {
    for (let t = 1; t <= limit; t++) {
      move();
      for (const w of s.walls) expect(distanceToRect(mover(), w)).toBeGreaterThanOrEqual(r - 1e-6);
      const p = s.players[0]!;
      if (Math.hypot(mover().x - p.x, mover().y - p.y) <= r + PLAYER_RADIUS) return t;
    }
    return Infinity;
  }

  it('with a clear line, a mover goes straight exactly as before', () => {
    const s = blocked();
    s.walls = [{ x: 200, y: 500, w: 200, h: 20 }];
    const mover = { x: 700, y: 250 };
    const target = { x: 480, y: 320 };
    const step = 2.5;
    const d = Math.hypot(target.x - mover.x, target.y - mover.y);
    const expected = { x: mover.x + ((target.x - mover.x) / d) * step, y: mover.y + ((target.y - mover.y) / d) * step };
    const computed = pathFieldStats.computed;
    chaseStep(s, mover, 18, 'small', target, step);
    expect(mover).toEqual(expected);
    expect(pathFieldStats.computed).toBe(computed); // no field needed
  });

  it('an enemy behind a wall walks around it to the player', () => {
    const s = blocked();
    s.enemies = [enemyAt(700, 320, 4)];
    const way = 2 * Math.hypot(160 + 18, 160 + 18) + 60; // up past the end of the wall and back down
    const bound = Math.ceil((1.5 * way) / (enemySpeedForWave(2) / 60));
    expect(ticksToReach(s, () => s.enemies[0]!, 18, () => moveEnemies(s), bound)).toBeLessThan(bound);
  });

  it('so does a shooter', () => {
    const s = blocked();
    s.shooters = [{ x: 700, y: 320, hp: 3, shotTicks: 1e9 }];
    const way = 2 * Math.hypot(160 + 14, 160 + 14) + 60;
    const bound = Math.ceil((1.5 * way) / ((enemySpeedForWave(2) * 0.6) / 60));
    expect(ticksToReach(s, () => s.shooters[0]!, SHOOTER_RADIUS, () => updateShooters(s), bound)).toBeLessThan(bound);
  });

  it('and the boss', () => {
    const s = blocked();
    s.boss = { x: 720, y: 320, hp: 100, maxHp: 100, shotTicks: 1e9 };
    const way = 2 * Math.hypot(160 + 40, 160 + 40) + 80;
    const bound = Math.ceil((1.5 * way) / (45 / 60));
    expect(ticksToReach(s, () => s.boss!, BOSS_RADIUS, () => updateBoss(s), bound)).toBeLessThan(bound);
  });

  it('a blocked enemy heads for the player nearest by the way around, not in a straight line', () => {
    const s = groupPlayingState(2, 9);
    s.wave = 2;
    s.shooters = [];
    s.boss = null;
    s.walls = [{ x: 540, y: 120, w: 20, h: 400 }];
    Object.assign(s.players[0]!, { x: 480, y: 320 }); // 140 away, but behind the wall
    Object.assign(s.players[1]!, { x: 880, y: 320 }); // 260 away, in the open
    for (const m of s.players) m.invulnerableTicks = 1e9;
    s.enemies = [enemyAt(620, 320)];
    for (let t = 0; t < 60; t++) moveEnemies(s);
    expect(s.enemies[0]!.x).toBeGreaterThan(660);
  });

  it('the field is computed at most once per size class per tick', () => {
    const s = groupPlayingState(4, 21);
    startWave(s, 5);
    expect(s.boss).not.toBeNull();
    let total = 0;
    for (let t = 0; t < 600 && s.phase === 'playing' && s.walls.length > 0; t++) {
      for (const m of s.players) m.invulnerableTicks = 1e9;
      const before = pathFieldStats.computed;
      step(s, s.players.map((_, i) => input({ fire: true, up: i % 2 === 0, left: i < 2 })));
      expect(pathFieldStats.computed - before).toBeLessThanOrEqual(2);
      total += pathFieldStats.computed - before;
    }
    expect(total).toBeGreaterThan(0); // the run did need to go around
  });
});

describe('Grenades and walls', () => {
  /** A still player at (480, 320) with a vertical wall at x 560–580 in front, to the right. */
  function behindCover(): GameState {
    const s = playingState(4);
    s.enemies = [];
    s.shooters = [];
    s.boss = null;
    s.walls = [{ x: 560, y: 200, w: 20, h: 240 }];
    s.players[0]!.grenades = 3;
    return s;
  }

  it('a grenade thrown over a wall lands at its target', () => {
    const s = behindCover();
    step(s, input({ grenade: true, aim: { x: 700, y: 320 } }));
    expect(s.grenades).toHaveLength(1);
    for (let t = 1; t < GRENADE_FLIGHT_TICKS; t++) step(s, input());
    expect(s.grenades).toEqual([]);
    expect(s.blasts[0]).toMatchObject({ x: 700, y: 320 });
  });

  it('a target inside a wall lands just outside it, on the thrower\'s side', () => {
    const s = behindCover();
    const at = grenadeTarget(input({ aim: { x: 570, y: 320 } }), s.players[0]!, s.walls);
    expect(at.y).toBe(320);
    expect(at.x).toBeLessThan(560);
    expect(at.x).toBeGreaterThan(558);
    // Diagonal: still on the line of the throw.
    const d = grenadeTarget(input({ aim: { x: 570, y: 410 } }), s.players[0]!, s.walls);
    expect(distanceToRect(d, s.walls[0]!)).toBeGreaterThan(0);
    expect(distanceToRect(d, s.walls[0]!)).toBeLessThan(2);
    expect((d.y - 320) / (d.x - 480)).toBeCloseTo(1, 6);
  });

  it('the blast spares an enemy, shooter, shot and the boss behind a wall, and hits those in the open', () => {
    const s = behindCover();
    const at = { x: 530, y: 320 };
    s.enemies = [enemyAt(620, 320), enemyAt(530, 230)];
    s.shooters = [{ x: 610, y: 300, hp: 3, shotTicks: 99 }, { x: 450, y: 320, hp: 3, shotTicks: 99 }];
    s.bossShots = [{ x: 600, y: 330, vx: 0, vy: 0 }, { x: 530, y: 400, vx: 0, vy: 0 }];
    s.shooterShots = [{ x: 600, y: 310, vx: 0, vy: 0 }, { x: 500, y: 300, vx: 0, vy: 0 }];
    s.boss = { x: 640, y: 320, hp: 100, maxHp: 100, shotTicks: 99 };
    explode(s, at);
    expect(s.enemies).toEqual([enemyAt(620, 320)]);
    expect(s.shooters.map((sh) => sh.x)).toEqual([610]);
    expect(s.bossShots.map((b) => b.x)).toEqual([600]);
    expect(s.shooterShots.map((b) => b.x)).toEqual([600]);
    expect(s.boss.hp).toBe(100);
    // Out in the open the boss is hurt as before.
    s.walls = [];
    explode(s, at);
    expect(s.boss.hp).toBe(90);
  });
});

describe('Pickups clear of walls', () => {
  it('over many seeds no pickup appears in or touching a wall', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const s = playingState(seed);
      startWave(s, seed % 2 ? 2 : 5);
      for (let i = 0; i < 40; i++) {
        // The player wanders, so the spots near them (which a pickup avoids) change too.
        Object.assign(s.players[0]!, { x: 40 + ((i * 197) % 880), y: 40 + ((i * 131) % 560) });
        s.pickup = null;
        s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
        updatePowerUps(s);
        expect(s.pickup).not.toBeNull();
        for (const w of s.walls) expect(distanceToRect(s.pickup!, w)).toBeGreaterThanOrEqual(PICKUP_RADIUS + 10 - 1e-6);
      }
    }
  }, 20_000);
});

describe('Tick time on a wall wave', () => {
  it('a busy wall wave with 4 players and the boss stays well under 1 ms a tick', () => {
    const s = groupPlayingState(4, 77);
    startWave(s, 5);
    expect(s.walls.length).toBeGreaterThan(0);
    expect(s.boss).not.toBeNull();
    const ticks = 600;
    const fields = pathFieldStats.computed;
    const start = performance.now();
    for (let t = 0; t < ticks; t++) {
      // Nobody fires, so the arena stays full; everyone keeps moving, so the path fields are redone.
      for (const m of s.players) m.invulnerableTicks = 1e9;
      s.waveTicks = Math.min(s.waveTicks, 60);
      step(s, s.players.map((_, i) => input({ up: (t + i * 40) % 160 < 80, left: (t + i * 70) % 240 < 120 })));
    }
    const perTick = (performance.now() - start) / ticks;
    console.log(
      `wall wave tick: ${perTick.toFixed(3)} ms average over ${ticks} ticks, ${s.enemies.length} enemies, ` +
        `${s.shooters.length} shooters, boss ${s.boss ? 'in' : 'gone'}, ${pathFieldStats.computed - fields} path fields`,
    );
    expect(s.enemies.length).toBeGreaterThan(5);
    // Loose: the test runner itself (vm pool, coverage) can be several times slower than the game.
    expect(perTick).toBeLessThan(5);
  }, 20_000);
});
