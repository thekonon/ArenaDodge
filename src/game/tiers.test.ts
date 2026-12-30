import { describe, expect, it } from 'vitest';
import { SCREEN_HEIGHT, SCREEN_WIDTH, SHOOTER_RADIUS, WAVE_DURATION_TICKS } from './constants';
import { resolveEnemyCollisions } from './collisions';
import { advanceWave, enemyRadius, maxTierForWave, moveEnemies, pickTier, spawnWave } from './enemies';
import { updateScore } from './scoring';
import { updateBullets } from './shooting';
import { createInitialState } from './state';
import { enemyAt, playingState } from './testUtils';
import type { EnemyTier } from './types';

/** Wave-2 enemy positions for seed 7, recorded on master before tiers existed. */
const WAVE2_SEED7_BEFORE_TIERS = [
  [881.4338864758611, 628],
  [948, 334.7393197119236],
  [948, 523.1860913410783],
  [756.7277770861983, 12],
  [782.4773253425956, 628],
  [234.63223296403885, 628],
];

function shoot(s: ReturnType<typeof playingState>, y = 320): void {
  s.bullets = [{ x: 590, y, vx: 600, vy: 0, damage: 1 }];
  updateBullets(s);
}

describe('Enemy tiers', () => {
  it('radius is 12, 14, 16, 18 for tiers 1 to 4', () => {
    expect(([1, 2, 3, 4] as EnemyTier[]).map(enemyRadius)).toEqual([12, 14, 16, 18]);
  });
});

describe('Tier unlocks', () => {
  it.each([
    [1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3], [7, 4], [12, 4],
  ])('wave %i allows up to tier %i', (wave, tier) => {
    expect(maxTierForWave(wave)).toBe(tier);
  });
});

describe('Weighted tier pick', () => {
  it('makes no RNG draw when only tier 1 is possible', () => {
    const s = createInitialState(42);
    const before = s.rng;
    expect(pickTier(s, 1)).toBe(1);
    expect(s.rng).toBe(before);
  });

  it.each([
    [2 as EnemyTier, [2 / 3, 1 / 3]],
    [4 as EnemyTier, [0.4, 0.3, 0.2, 0.1]],
  ])('with max tier %i the shares match the weights within 2%%', (maxTier, expected) => {
    const s = createInitialState(123);
    const counts = new Array<number>(maxTier).fill(0);
    const draws = 10_000;
    for (let i = 0; i < draws; i++) counts[pickTier(s, maxTier) - 1]!++;
    counts.forEach((c, i) => expect(Math.abs(c / draws - expected[i]!)).toBeLessThan(0.02));
  });
});

describe('Wave spawning with tiers', () => {
  it('wave 2 is all red, at exactly the positions it had before tiers existed', () => {
    const s = playingState(7);
    for (let t = 0; t < WAVE_DURATION_TICKS; t++) advanceWave(s);
    expect(s.wave).toBe(2);
    expect(s.enemies.map((e) => e.tier)).toEqual(new Array(6).fill(1));
    expect(s.enemies.map((e) => [e.x, e.y])).toEqual(WAVE2_SEED7_BEFORE_TIERS);
  });

  it('wave 3 has only tiers 1 and 2, and some of each over a few seeds', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 10; seed++) {
      const s = playingState(seed);
      s.wave = 3;
      spawnWave(s);
      // 8 enemies: 6 close-combat ones with tiers, and 2 shooters.
      expect(s.enemies).toHaveLength(6);
      expect(s.shooters).toHaveLength(2);
      for (const e of s.enemies) seen.add(e.tier);
    }
    expect([...seen].sort()).toEqual([1, 2]);
  });

  it('wave 7 enemies stay fully inside the arena', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = playingState(seed);
      s.wave = 7;
      spawnWave(s);
      expect(s.enemies.length + s.shooters.length).toBe(16);
      const all = [...s.enemies.map((e) => ({ ...e, r: enemyRadius(e.tier) })), ...s.shooters.map((sh) => ({ ...sh, r: SHOOTER_RADIUS }))];
      for (const e of all) {
        const r = e.r;
        expect(e.x).toBeGreaterThanOrEqual(r - 1e-9);
        expect(e.y).toBeGreaterThanOrEqual(r - 1e-9);
        expect(e.x).toBeLessThanOrEqual(SCREEN_WIDTH - r + 1e-9);
        expect(e.y).toBeLessThanOrEqual(SCREEN_HEIGHT - r + 1e-9);
      }
    }
  });

  it('strong enemies are not slower', () => {
    const s = playingState();
    s.enemies = [enemyAt(780, 100, 1), enemyAt(780, 540, 4)];
    s.players[0]!.x = 480;
    s.players[0]!.y = 320;
    const before = s.enemies.map((e) => ({ ...e }));
    moveEnemies(s);
    const moved = s.enemies.map((e, i) => Math.hypot(e.x - before[i]!.x, e.y - before[i]!.y));
    expect(moved[0]).toBeCloseTo(moved[1]!, 9);
  });
});

describe('Bullets knock enemies down a tier', () => {
  it('a tier-2 enemy becomes tier 1 and stays where it is', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 2)];
    shoot(s);
    expect(s.bullets).toHaveLength(0);
    expect(s.enemies).toEqual([enemyAt(600, 320, 1)]);
    expect(s.hits).toBe(1);
  });

  it('a tier-4 enemy takes four hits: 3, 2, 1, then removed', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 4)];
    const tiers: number[] = [];
    for (let i = 0; i < 4; i++) {
      shoot(s);
      tiers.push(s.enemies[0]?.tier ?? 0);
    }
    expect(tiers).toEqual([3, 2, 1, 0]);
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(4);
  });

  it('one bullet over two strong enemies hits only one', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 2), enemyAt(602, 320, 2)];
    shoot(s);
    expect(s.enemies.map((e) => e.tier).sort()).toEqual([1, 2]);
    expect(s.hits).toBe(1);
  });

  it('a bullet that just misses a red enemy hits a white one at the same spot', () => {
    const red = playingState();
    red.enemies = [enemyAt(600, 338, 1)]; // 18 away: more than 4 + 12
    shoot(red);
    expect(red.hits).toBe(0);

    const white = playingState();
    white.enemies = [enemyAt(600, 338, 4)]; // less than 4 + 18
    shoot(white);
    expect(white.hits).toBe(1);
    expect(white.enemies[0]!.tier).toBe(3);
  });
});

describe('Scoring per hit', () => {
  it('two hits on a yellow enemy add 30', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 2)];
    shoot(s);
    shoot(s);
    updateScore(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.score).toBe(30);
  });
});

describe('Contact uses the tier radius', () => {
  it('a white enemy 28 units away touches the player; a red one does not', () => {
    const red = playingState();
    red.enemies = [enemyAt(red.players[0]!.x + 28, red.players[0]!.y, 1)]; // 14 + 12 = 26 < 28
    resolveEnemyCollisions(red);
    expect(red.phase).toBe('playing');

    const white = playingState();
    white.enemies = [enemyAt(white.players[0]!.x + 28, white.players[0]!.y, 4)]; // 14 + 18 = 32 > 28
    resolveEnemyCollisions(white);
    expect(white.phase).toBe('shop');
  });

  it('a shield removes a white enemy outright and scores nothing', () => {
    const s = playingState();
    s.players[0]!.shielded = true;
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y, 4)];
    resolveEnemyCollisions(s);
    updateScore(s);
    expect(s.phase).toBe('playing');
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(0);
    expect(s.score).toBe(0);
  });
});
