import { describe, expect, it } from 'vitest';
import { TICKS_PER_SECOND } from './constants';
import { autoTarget, withAutoFire } from './shooting';
import { step } from './step';
import { enemyAt, groupPlayingState, input, playingState, runTicks } from './testUtils';
import type { GameState } from './types';

/** A run with only the given enemies, player in the centre (480, 320). */
function withEnemies(...enemies: ReturnType<typeof enemyAt>[]): GameState {
  const s = playingState();
  s.enemies = enemies;
  return s;
}

describe('auto-fire', () => {
  it('aims at the nearest enemy and fires 6 bullets in 1 s', () => {
    const s = withEnemies(enemyAt(580, 320, 4), enemyAt(480, 20, 4));
    runTicks(s, { autoFire: true }, 1);
    expect(s.players[0]!.aimDir.x).toBeCloseTo(1, 6);
    expect(s.players[0]!.aimDir.y).toBeCloseTo(0, 6);
    runTicks(s, { autoFire: true }, TICKS_PER_SECOND - 1);
    expect(s.players[0]!.shotsFired).toBe(6);
  });

  it('counts the boss as a target when it is nearest', () => {
    const s = withEnemies(enemyAt(480, 20));
    s.boss = { x: 380, y: 320, hp: 50, maxHp: 50, shotTicks: 120 };
    expect(autoTarget(s, s.players[0]!)).toBe(s.boss);
    runTicks(s, { autoFire: true }, 1);
    expect(s.players[0]!.aimDir.x).toBeCloseTo(-1, 6);
  });

  it('holds fire and keeps the aim with nothing to shoot', () => {
    const s = withEnemies();
    const before = { ...s.players[0]!.aimDir };
    expect(withAutoFire(s, input({ autoFire: true }), s.players[0]!).fire).toBe(false);
    runTicks(s, { autoFire: true }, 1);
    expect(s.players[0]!.shotsFired).toBe(0);
    expect(s.players[0]!.aimDir).toEqual(before);
  });

  it('a pushed aim stick wins over auto-aim', () => {
    const s = withEnemies(enemyAt(700, 320, 4));
    runTicks(s, { autoFire: true, aimDir: { x: 0, y: -1 }, fire: true }, 1);
    expect(s.players[0]!.aimDir).toEqual({ x: 0, y: -1 });
    expect(s.bullets[0]!.vy).toBeLessThan(0);
    // Released: auto-aim takes over again.
    runTicks(s, { autoFire: true }, 1);
    expect(s.players[0]!.aimDir.x).toBeCloseTo(1, 6);
  });

  it('fires 12 bullets in 1 s with Rapid Fire', () => {
    const s = withEnemies(enemyAt(480, 20, 4), enemyAt(20, 320, 4));
    s.players[0]!.rapidFireTicks = 10 * TICKS_PER_SECOND;
    runTicks(s, { autoFire: true }, TICKS_PER_SECOND);
    expect(s.players[0]!.shotsFired).toBe(12);
  });

  it('in a group only the member with auto-fire on fires', () => {
    const s = groupPlayingState(2);
    s.enemies = [enemyAt(900, 40, 4)];
    for (let t = 0; t < 30; t++) step(s, [input({ autoFire: true }), input()]);
    expect(s.players[0]!.shotsFired).toBeGreaterThan(0);
    expect(s.players[1]!.shotsFired).toBe(0);
  });

  it('does nothing when off', () => {
    const s = withEnemies(enemyAt(700, 320, 4));
    runTicks(s, {}, 30);
    expect(s.players[0]!.shotsFired).toBe(0);
  });
});
