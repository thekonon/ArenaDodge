import { describe, expect, it } from 'vitest';
import { resolveEnemyCollisions } from './collisions';
import {
  ENEMY_MIN_SPAWN_DISTANCE,
  PIERCE_DAMAGE,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  SHOOTER_SHOT_HALF_WIDTH,
  SHOOTER_SHOT_SPEED,
  WAVE_DURATION_TICKS,
} from './constants';
import { shooterHitsForWave, shortenClearedWave, spawnWave } from './enemies';
import { distance } from './math';
import { updateShooters } from './shooters';
import { autoTarget, updateBullets } from './shooting';
import { enemyAt, groupPlayingState, playingState } from './testUtils';
import type { GameState } from './types';

function atWave(wave: number, state: GameState = playingState()): GameState {
  state.wave = wave;
  spawnWave(state);
  return state;
}

describe('shooters in a wave', () => {
  it('wave 3 in solo has 2 shooters and 6 close-combat enemies', () => {
    const s = atWave(3);
    expect(s.shooters).toHaveLength(2);
    expect(s.enemies).toHaveLength(6);
  });

  it('waves 1 and 2 have none', () => {
    expect(playingState().shooters).toHaveLength(0);
    expect(atWave(2).shooters).toHaveLength(0);
  });

  it('a group of 3 in wave 3: 16 enemies, 4 of them shooters', () => {
    const s = atWave(3, groupPlayingState(3));
    expect(s.shooters).toHaveLength(4);
    expect(s.enemies.length + s.shooters.length).toBe(16);
  });

  it.each([
    [3, 1],
    [6, 1],
    [7, 2],
    [10, 2],
    [11, 3],
    [15, 4],
    [30, 4],
  ])('wave %i shooters take %i hits', (wave, hits) => {
    expect(shooterHitsForWave(wave)).toBe(hits);
    for (const sh of atWave(wave).shooters) expect(sh.hp).toBe(hits);
  });

  it('spawn away from players, first shot within 1–3 s', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = atWave(9, playingState(seed));
      for (const sh of s.shooters) {
        expect(distance(sh, s.players[0]!)).toBeGreaterThanOrEqual(ENEMY_MIN_SPAWN_DISTANCE);
        expect(sh.shotTicks).toBeGreaterThanOrEqual(60);
        expect(sh.shotTicks).toBeLessThanOrEqual(180);
      }
    }
  });

  it('shots in flight survive a new wave; the old shooters are removed', () => {
    const s = atWave(3);
    s.shooterShots = [{ x: 100, y: 100, vx: 150, vy: 0 }];
    s.wave = 4;
    spawnWave(s);
    expect(s.shooterShots).toHaveLength(1);
    expect(s.shooters).toHaveLength(2);
  });

  it('a wave is not cleared while a shooter is left', () => {
    const s = atWave(3);
    s.enemies = [];
    s.shooters = s.shooters.slice(0, 1);
    shortenClearedWave(s);
    expect(s.waveTicks).toBe(0);
    s.shooters = [];
    shortenClearedWave(s);
    expect(s.waveTicks).toBe(WAVE_DURATION_TICKS - 3 * 60);
  });
});

describe('shooter movement and shots', () => {
  /** Wave 3, player in the centre (480, 320), only the given shooters. */
  function withShooters(...shooters: { x: number; y: number; shotTicks?: number; hp?: number }[]): GameState {
    const s = atWave(3);
    s.enemies = [];
    s.shooters = shooters.map((sh) => ({ hp: 1, shotTicks: 10_000, ...sh }));
    return s;
  }

  it('walks at 72 units per second in wave 3, toward the player', () => {
    const s = withShooters({ x: 880, y: 320 });
    for (let t = 0; t < 60; t++) updateShooters(s);
    expect(s.shooters[0]!.x).toBeCloseTo(808, 6);
    expect(s.shooters[0]!.y).toBeCloseTo(320, 6);
  });

  it('fires straight at the player below at 150 units per second, then every 3 s', () => {
    const s = withShooters({ x: 480, y: 100, shotTicks: 1 });
    updateShooters(s);
    expect(s.shooterShots).toHaveLength(1);
    const shot = s.shooterShots[0]!;
    expect(shot.vx).toBeCloseTo(0, 9);
    expect(shot.vy).toBeCloseTo(150, 9);
    expect(s.shooters[0]!.shotTicks).toBe(180);
  });

  it('has fired 2 or 3 shots after 7 s alive', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = atWave(3, playingState(seed));
      s.enemies = [];
      s.shooters = s.shooters.slice(0, 1);
      let fired = 0;
      for (let t = 0; t < 7 * 60; t++) {
        updateShooters(s);
        if (s.shooters[0]!.shotTicks === 180) fired++;
      }
      expect(fired).toBeGreaterThanOrEqual(2);
      expect(fired).toBeLessThanOrEqual(3);
    }
  });

  it('shots leave once past the arena edge', () => {
    const s = withShooters();
    s.shooterShots = [{ x: 950, y: 320, vx: 150, vy: 0 }];
    for (let t = 0; t < 5; t++) updateShooters(s);
    expect(s.shooterShots).toHaveLength(1);
    for (let t = 0; t < 10; t++) updateShooters(s);
    expect(s.shooterShots).toHaveLength(0);
  });

  it('a shot keeps flying after its shooter is gone', () => {
    const s = withShooters();
    s.shooterShots = [{ x: 100, y: 100, vx: 0, vy: 150 }];
    for (let t = 0; t < 60; t++) updateShooters(s);
    expect(s.shooterShots[0]!.y).toBeCloseTo(250, 6);
  });

  it('a shot is slower than the player', () => {
    expect(SHOOTER_SHOT_SPEED).toBeLessThan(PLAYER_SPEED);
  });
});

describe('hitting shooters and being hit', () => {
  /** Wave N, player in the centre, no close-combat enemies, the given shooters (not firing). */
  function scene(wave: number, ...shooters: { x: number; y: number; hp: number }[]): GameState {
    const s = atWave(wave);
    s.enemies = [];
    s.shooters = shooters.map((sh) => ({ shotTicks: 10_000, ...sh }));
    return s;
  }
  const bulletAt = (x: number, y: number, damage = 1) => ({ x, y, vx: 900, vy: 0, damage });

  it('a wave-7 shooter survives one hit and dies to the second; each hit scores', () => {
    const s = scene(7, { x: 700, y: 320, hp: shooterHitsForWave(7) });
    s.bullets = [bulletAt(680, 320)];
    updateBullets(s);
    expect(s.shooters[0]!.hp).toBe(1);
    expect(s.hits).toBe(1);
    s.bullets = [bulletAt(680, 320)];
    updateBullets(s);
    expect(s.shooters).toHaveLength(0);
    expect(s.hits).toBe(2);
  });

  it('a piercing bullet does 2 hits', () => {
    const s = scene(11, { x: 700, y: 320, hp: 3 });
    s.bullets = [bulletAt(680, 320, PIERCE_DAMAGE)];
    updateBullets(s);
    expect(s.shooters[0]!.hp).toBe(1);
    expect(s.hits).toBe(2);
  });

  it('a shot touching an unshielded player ends a solo run', () => {
    const s = scene(3);
    s.shooterShots = [{ x: 470, y: 320, vx: 150, vy: 0 }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });

  it('a shield takes the shot: the shot is removed and the player stays in', () => {
    const s = scene(3);
    s.players[0]!.shielded = true;
    s.shooterShots = [{ x: 470, y: 320, vx: 150, vy: 0 }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.shooterShots).toHaveLength(0);
  });

  it('a near miss beyond the half width does nothing', () => {
    const s = scene(3);
    const gap = PLAYER_RADIUS + SHOOTER_SHOT_HALF_WIDTH + 0.01;
    s.shooterShots = [{ x: 488, y: 320 - gap, vx: 150, vy: 0 }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    s.shooterShots = [{ x: 488, y: 320 - gap + 0.02, vx: 150, vy: 0 }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });

  it('touching a shooter puts the player out; with a shield it removes the shooter', () => {
    const shielded = scene(3, { x: 490, y: 320, hp: 1 });
    shielded.players[0]!.shielded = true;
    resolveEnemyCollisions(shielded);
    expect(shielded.phase).toBe('playing');
    expect(shielded.shooters).toHaveLength(0);
    const bare = scene(3, { x: 490, y: 320, hp: 1 });
    resolveEnemyCollisions(bare);
    expect(bare.phase).toBe('shop');
  });

  it('auto-fire aims at a shooter that is nearer than any enemy', () => {
    const s = scene(3, { x: 480, y: 200, hp: 1 });
    s.enemies = [enemyAt(800, 320)];
    expect(autoTarget(s, s.players[0]!)).toBe(s.shooters[0]);
  });
});
