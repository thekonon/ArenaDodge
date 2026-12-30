import { describe, expect, it } from 'vitest';
import { damageBoss, updateBoss } from './boss';
import { resolveEnemyCollisions } from './collisions';
import { advanceWave, shortenClearedWave, spawnWave } from './enemies';
import { isWaveWarning, secondsUntilNextWave } from './hud';
import { distance } from './math';
import { updateScore } from './scoring';
import { fire, updateBullets } from './shooting';
import { createInitialState, startRun } from './state';
import { enemyAt, input, playingState, progressOf } from './testUtils';
import type { Boss, BossShot, GameState } from './types';

function bossAt(x: number, y: number, hp = 50): Boss {
  return { x, y, hp, maxHp: 50, shotTicks: 120 };
}

/** A run in wave 5 with only the given boss in the arena (no enemies, no shots), player in the centre. */
function bossState(boss: Boss = bossAt(800, 320)): GameState {
  const s = playingState();
  s.wave = 5;
  s.enemies = [];
  s.boss = boss;
  return s;
}

/** Runs updateBoss for `ticks` ticks and returns every shot fired in that time. */
function shotsFiredOver(s: GameState, ticks: number): BossShot[] {
  const fired: BossShot[] = [];
  for (let t = 0; t < ticks; t++) {
    const before = new Set(s.bossShots);
    updateBoss(s);
    fired.push(...s.bossShots.filter((shot) => !before.has(shot)));
  }
  return fired;
}

/** Puts a bullet with `damage` right on the boss and resolves it. */
function hitBoss(s: GameState, damage = 1): void {
  s.bullets.push({ x: s.boss!.x - 5, y: s.boss!.y, vx: 600, vy: 0, damage });
  updateBullets(s);
}

describe('A new run', () => {
  it('startRun clears the boss, its shots and the bonus from the last run', () => {
    const s = bossState();
    s.bossShots = [{ x: 1, y: 1, vx: 0, vy: 0 }];
    s.bossBonus = 250;
    startRun(s);
    expect(s.boss).toBeNull();
    expect(s.bossShots).toEqual([]);
    expect(s.bossBonus).toBe(0);
  });
});

describe('Boss waves', () => {
  const atWave = (wave: number, seed = 1) => {
    const s = playingState(seed);
    s.wave = wave;
    spawnWave(s);
    return s;
  };

  it('wave 5: 12 usual enemies (3 of them shooters) and a boss with 50/50 health', () => {
    const s = atWave(5);
    expect(s.enemies).toHaveLength(9);
    expect(s.shooters).toHaveLength(3);
    expect(s.boss).toMatchObject({ hp: 50, maxHp: 50 });
  });

  it('wave 10: a boss with 100 health', () => {
    expect(atWave(10).boss).toMatchObject({ hp: 100, maxHp: 100 });
  });

  it('waves 4 and 6 have no boss', () => {
    expect(atWave(4).boss).toBeNull();
    expect(atWave(6).boss).toBeNull();
  });

  it('the boss spawns on the edge, at least 200 units from the player', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = createInitialState(seed, undefined, undefined, 'classic');
      startRun(s);
      s.players[0]!.x = 14;
      s.wave = 5;
      spawnWave(s);
      const b = s.boss!;
      expect(distance(b, s.players[0]!)).toBeGreaterThanOrEqual(200);
      const onEdge =
        Math.abs(b.x - 40) < 1e-9 || Math.abs(b.y - 40) < 1e-9 ||
        Math.abs(b.x - 920) < 1e-9 || Math.abs(b.y - 600) < 1e-9;
      expect(onEdge).toBe(true);
    }
  });

  it('the boss takes its RNG draws last: wave 5 close-combat enemies match the first 9 of wave 6 for the same seed', () => {
    for (let seed = 1; seed <= 20; seed++) {
      expect(atWave(5, seed).enemies).toEqual(atWave(6, seed).enemies.slice(0, 9));
    }
  });

});

describe('Boss movement', () => {
  it('a boss 300 units right of a still player is 255 units away 1 s later', () => {
    const s = bossState(bossAt(780, 320));
    for (let t = 0; t < 60; t++) updateBoss(s);
    expect(distance(s.boss!, s.players[0]!)).toBeCloseTo(255, 6);
    expect(s.boss!.y).toBeCloseTo(320, 9);
  });
});

describe('Boss shots', () => {
  it('no shots before 2 s, exactly 3 at 2 s, 9 after 6 s', () => {
    const s = bossState();
    expect(shotsFiredOver(s, 119)).toHaveLength(0);
    expect(shotsFiredOver(s, 1)).toHaveLength(3);
    expect(shotsFiredOver(s, 240)).toHaveLength(6);
  });

  it('with the player directly right, every shot flies within 20° of right at 200 units/s', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = bossState(bossAt(200, 320));
      s.rng = seed;
      for (const shot of shotsFiredOver(s, 120)) {
        expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(200, 9);
        expect(Math.abs((Math.atan2(shot.vy, shot.vx) * 180) / Math.PI)).toBeLessThanOrEqual(20);
      }
    }
  });

  it('a shot leaving the arena is removed', () => {
    const s = bossState();
    s.boss = null;
    s.bossShots = [{ x: 960, y: 300, vx: 200, vy: 0 }];
    updateBoss(s);
    expect(s.bossShots).toHaveLength(1); // at 963.3, still within its radius (5) of the edge
    updateBoss(s); // 966.7: fully outside
    expect(s.bossShots).toHaveLength(0);
  });

  it('shots keep flying after the boss is gone', () => {
    const s = bossState();
    s.bossShots = [{ x: 500, y: 100, vx: 0, vy: 200 }];
    s.boss = null;
    updateBoss(s);
    expect(s.bossShots[0]!.y).toBeCloseTo(100 + 200 / 60, 9);
  });
});

describe('Boss waves wait for the boss', () => {
  it('wave 5 with a living boss is still wave 5 after 40 s', () => {
    const s = bossState();
    for (let t = 0; t < 40 * 60; t++) advanceWave(s);
    expect(s.wave).toBe(5);
  });

  it('removing every usual enemy while the boss lives leaves the time unchanged', () => {
    const s = bossState();
    s.waveTicks = 100;
    shortenClearedWave(s);
    expect(s.waveTicks).toBe(100);
  });

  it('after the kill: 3 s in the warning colour, then wave 6 with the leftover enemies removed', () => {
    const s = bossState(bossAt(800, 320, 1));
    const leftover = [enemyAt(100, 100), enemyAt(100, 500), enemyAt(860, 100), enemyAt(860, 540)];
    s.enemies = [...leftover];
    hitBoss(s);
    expect(s.boss).toBeNull();
    expect(secondsUntilNextWave(s)).toBe(3);
    expect(isWaveWarning(s)).toBe(true);
    for (let t = 0; t < 179; t++) advanceWave(s);
    expect(s.wave).toBe(5);
    advanceWave(s);
    expect(s.wave).toBe(6);
    expect(s.enemies.some((e) => leftover.includes(e))).toBe(false);
  });
});

describe('Shooting the boss', () => {
  it('a normal bullet takes 1 health and scores 15', () => {
    const s = bossState();
    updateScore(s);
    const before = s.score;
    hitBoss(s);
    updateScore(s);
    expect(s.boss!.hp).toBe(49);
    expect(s.bullets).toHaveLength(0);
    expect(s.score - before).toBe(15);
  });

  it('a piercing bullet takes 2', () => {
    const s = bossState();
    hitBoss(s, 2);
    expect(s.boss!.hp).toBe(48);
    expect(s.bullets).toHaveLength(0);
  });

  it('a piercing bullet on a boss with 1 health kills it and flies on to remove a red behind it', () => {
    const s = bossState(bossAt(500, 320, 1));
    s.enemies = [enemyAt(545, 320)];
    s.bullets = [{ x: 450, y: 320, vx: 600, vy: 0, damage: 2 }];
    for (let t = 0; t < 10 && s.bullets.length > 0; t++) updateBullets(s);
    expect(s.boss).toBeNull();
    expect(s.enemies).toHaveLength(0);
  });

  it('a red enemy in front of the boss takes the hit instead', () => {
    const s = bossState(bossAt(600, 320));
    s.enemies = [enemyAt(555, 320)];
    s.bullets = [{ x: 530, y: 320, vx: 600, vy: 0, damage: 1 }];
    updateBullets(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.boss!.hp).toBe(50);
  });

  it('killing the wave-5 boss with 50 normal hits raises the score by exactly 900 (750 for hits, 150 bonus)', () => {
    const s = bossState();
    updateScore(s);
    const before = s.score;
    for (let i = 0; i < 50; i++) hitBoss(s);
    updateScore(s);
    expect(s.boss).toBeNull();
    expect(s.score - before).toBe(900);
  });

  it('a cannon bullet takes 1', () => {
    const s = bossState(bossAt(380, 320));
    s.progress = progressOf({ cannons: [180], cannonSpeedLevel: 4 });
    s.players[0]!.aimDir = { x: 1, y: 0 };
    fire(s, input({ fire: true }));
    for (let t = 0; t < 20; t++) updateBullets(s);
    expect(s.boss!.hp).toBe(49);
  });

  it('damageBoss does nothing without a boss', () => {
    const s = bossState();
    s.boss = null;
    expect(damageBoss(s, 2)).toBe(0);
    expect(s.hits).toBe(0);
  });
});

describe('Touching the boss or its shots', () => {
  const shotOnPlayer = (s: GameState): BossShot => ({ x: s.players[0]!.x + 10, y: s.players[0]!.y, vx: 0, vy: 0 });

  it('a shot touching an unshielded player ends the run', () => {
    const s = bossState();
    s.bossShots = [shotOnPlayer(s)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });

  it('touching the boss ends the run', () => {
    const s = bossState(bossAt(530, 320));
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });

  it('a shield stops a shot: the shot is removed and the run goes on', () => {
    const s = bossState();
    s.players[0]!.shielded = true;
    s.bossShots = [shotOnPlayer(s)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.bossShots).toHaveLength(0);
  });

  it('a shield against the boss: used up, the boss keeps its health and place', () => {
    const s = bossState(bossAt(530, 320));
    s.players[0]!.shielded = true;
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.boss).toEqual(bossAt(530, 320));
  });

  it('still on the boss 0.5 s after the shield broke is safe; after 1 s it ends the run', () => {
    const s = bossState(bossAt(530, 320));
    s.players[0]!.shielded = true;
    resolveEnemyCollisions(s);
    for (let t = 0; t < 30; t++) resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    for (let t = 0; t < 30; t++) resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });

  it('a shot and the boss on the same tick break the shield only once', () => {
    const s = bossState(bossAt(530, 320));
    s.players[0]!.shielded = true;
    s.bossShots = [shotOnPlayer(s)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.bossShots).toHaveLength(1); // covered by the safety window, not used up
  });

  it('a shot missing by a pixel changes nothing', () => {
    const s = bossState();
    s.bossShots = [{ x: s.players[0]!.x + 14 + 5 + 1, y: s.players[0]!.y, vx: 0, vy: 0 }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.bossShots).toHaveLength(1);
  });
});
