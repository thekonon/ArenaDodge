import { beforeEach, describe, expect, it } from 'vitest';
import { BOSS_SHOT_SPREAD_DEG, PLAYER_RADIUS } from './constants';
import { moveEnemies } from './enemies';
import { movePlayer } from './player';
import { updateBullets } from './shooting';
import { updateShooters } from './shooters';
import { updateBoss } from './boss';
import { enemyAt, input, member, playingState } from './testUtils';
import type { BuiltWall, GameState, Turret } from './types';
import { blockers, clearPathFieldCache, distanceToRect } from './walls';

function turretAt(x: number, y: number, hp = 20): Turret {
  return { x, y, hp, owner: 1, cooldownTicks: 60, bossTouchTicks: 0 };
}

function wallAt(x: number, y: number, w = 160, h = 20, hp = 10): BuiltWall {
  return { x, y, w, h, hp, owner: 1 };
}

/** A run on the one-screen arena with nothing in it but the player at (x, y). */
function emptyRun(x = 480, y = 320): GameState {
  const state = playingState(1);
  state.enemies = [];
  state.shooters = [];
  state.walls = [];
  Object.assign(member(state, 0), { x, y });
  return state;
}

beforeEach(() => clearPathFieldCache());

describe('blockers', () => {
  it('is the walls array itself while nobody built a wall', () => {
    const state = emptyRun();
    expect(blockers(state)).toBe(state.walls);
  });

  it('adds the built walls, and keeps one list until either array is replaced', () => {
    const state = emptyRun();
    state.builtWalls = [wallAt(100, 100)];
    const list = blockers(state);
    expect(list).toHaveLength(1);
    expect(blockers(state)).toBe(list);
    state.builtWalls = [...state.builtWalls, wallAt(400, 100)];
    expect(blockers(state)).not.toBe(list);
    expect(blockers(state)).toHaveLength(2);
  });
});

describe('Built walls block like walls', () => {
  it('stops a player walking into one', () => {
    const state = emptyRun(480, 340);
    state.builtWalls = [wallAt(400, 300)];
    for (let i = 0; i < 30; i++) movePlayer(state, input({ up: true }), member(state, 0));
    expect(distanceToRect(member(state, 0), state.builtWalls[0]!)).toBeGreaterThanOrEqual(PLAYER_RADIUS - 1e-6);
    expect(member(state, 0).y).toBeGreaterThan(320);
  });

  it('an enemy walks around a wall between it and the only player', () => {
    const state = emptyRun(480, 500);
    const wall = wallAt(400, 300);
    state.builtWalls = [wall];
    state.enemies = [enemyAt(480, 120)];
    let wentAround = false;
    for (let i = 0; i < 600 && Math.hypot(state.enemies[0]!.x - 480, state.enemies[0]!.y - 500) > 30; i++) {
      moveEnemies(state);
      const e = state.enemies[0]!;
      expect(distanceToRect(e, wall)).toBeGreaterThanOrEqual(12 - 1e-6);
      if (e.x < 400 || e.x > 560) wentAround = true;
    }
    expect(wentAround).toBe(true);
    expect(Math.hypot(state.enemies[0]!.x - 480, state.enemies[0]!.y - 500)).toBeLessThanOrEqual(30);
  });

  it("players' bullets pass through a built wall", () => {
    const state = emptyRun(480, 500);
    state.builtWalls = [wallAt(400, 300)];
    state.enemies = [enemyAt(480, 200)];
    state.bullets = [{ x: 480, y: 400, vx: 0, vy: -600, damage: 1 }];
    for (let i = 0; i < 30; i++) updateBullets(state);
    expect(state.enemies).toHaveLength(0);
    expect(state.hits).toBe(1);
  });
});

describe('Turrets attract enemies', () => {
  it('an enemy walks toward a turret 150 away rather than the player 600 away', () => {
    const state = emptyRun(100, 320);
    state.enemies = [enemyAt(700, 320)];
    state.turrets = [turretAt(850, 320)];
    moveEnemies(state);
    expect(state.enemies[0]!.x).toBeGreaterThan(700);
  });

  it('a shooter aims its shots at a turret that is nearer than the player', () => {
    const state = emptyRun(100, 600);
    state.shooters = [{ x: 700, y: 300, hp: 1, shotTicks: 1 }];
    state.turrets = [turretAt(700, 450)];
    updateShooters(state);
    const shot = state.shooterShots[0]!;
    expect(shot.vx).toBeCloseTo(0, 6);
    expect(shot.vy).toBeGreaterThan(0);
  });

  it('the boss aims its volleys at a turret that is nearer than the player', () => {
    const state = emptyRun(100, 600);
    state.boss = { x: 700, y: 200, hp: 50, maxHp: 50, shotTicks: 1 };
    state.turrets = [turretAt(700, 450)];
    updateBoss(state);
    expect(state.bossShots.length).toBeGreaterThan(0);
    for (const s of state.bossShots) {
      const offDeg = Math.abs((Math.atan2(s.vy, s.vx) * 180) / Math.PI - 90);
      expect(offDeg).toBeLessThanOrEqual(BOSS_SHOT_SPREAD_DEG + 1e-9);
    }
  });

  it('an enemy walks round a wall to a turret behind it', () => {
    const state = emptyRun(40, 620);
    state.turrets = [turretAt(480, 500)];
    const wall = wallAt(400, 300);
    state.builtWalls = [wall];
    state.enemies = [enemyAt(480, 120)];
    for (let i = 0; i < 600; i++) moveEnemies(state);
    const e = state.enemies[0]!;
    expect(Math.hypot(e.x - 480, e.y - 500)).toBeLessThan(5);
  });
});
