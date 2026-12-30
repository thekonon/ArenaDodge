import { describe, expect, it } from 'vitest';
import { BOSS_BONUS_PER_WAVE, CLEARED_WAVE_SECONDS, LASER_SHOW_TICKS, TICKS_PER_SECOND, WAVE_DURATION_TICKS } from './constants';
import { fireLaser } from './laser';
import { startRun } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, playingState } from './testUtils';
import type { GameState } from './types';

/** A run with the arena emptied and the player holding a laser. */
function armed(): GameState {
  const s = playingState(3);
  s.enemies = [];
  s.shooters = [];
  s.players[0]!.lasers = 1;
  return s;
}
const me = (s: GameState) => s.players[0]!;

describe('Carrying a laser', () => {
  it('a new run starts without one', () => {
    const s = playingState(3);
    me(s).lasers = 1;
    s.laserBeams = [{ x: 1, y: 2, targets: [], ageTicks: 3 }];
    s.phase = 'shop';
    startRun(s);
    expect(me(s).lasers).toBe(0);
    expect(s.laserBeams).toEqual([]);
  });
});

describe('Firing the laser', () => {
  it('fires on the press and leaves the player without one', () => {
    const s = armed();
    s.enemies = [enemyAt(100, 100)];
    step(s, input({ laser: true }));
    expect(me(s).lasers).toBe(0);
    expect(s.enemies).toEqual([]);
    expect(s.laserBeams).toHaveLength(1);
  });

  it('does nothing without a laser', () => {
    const s = armed();
    me(s).lasers = 0;
    s.enemies = [enemyAt(100, 100)];
    step(s, input({ laser: true }));
    expect(s.enemies).toHaveLength(1);
    expect(s.laserBeams).toEqual([]);
  });

  it('a held key fires once: the press flag is true for one tick only', () => {
    const s = armed();
    s.enemies = [enemyAt(100, 100)];
    step(s, input({ laser: true }));
    me(s).lasers = 1; // a second laser picked up meanwhile is not fired by the same press
    s.enemies = [enemyAt(100, 100)];
    for (let t = 0; t < 30; t++) step(s, input());
    expect(me(s).lasers).toBe(1);
  });

  it('key 2 in the shop buys Movement Speed and keeps the laser', () => {
    const s = armed();
    s.phase = 'shop';
    s.shopTicks = 1000;
    s.progress.coins = 400;
    step(s, input({ buy2: true, laser: true }));
    expect(s.progress.speedLevel).toBe(1);
    expect(me(s).lasers).toBe(1);
    expect(s.laserBeams).toEqual([]);
  });

  it("one member's laser leaves the other's alone", () => {
    const s = groupPlayingState(2, 4);
    s.enemies = [];
    member(s, 0).lasers = 1;
    member(s, 1).lasers = 1;
    step(s, [input({ laser: true }), input()]);
    expect(member(s, 0).lasers).toBe(0);
    expect(member(s, 1).lasers).toBe(1);
  });
});

describe('Laser clears the arena', () => {
  it('removes every enemy and shooter, behind walls too, scoring their tiers and hits', () => {
    const s = armed();
    s.walls = [{ x: 600, y: 200, w: 20, h: 240 }];
    s.enemies = [enemyAt(40, 40, 1), enemyAt(900, 600, 4), enemyAt(700, 320, 3), enemyAt(300, 500, 2)];
    s.shooters = [{ x: 800, y: 100, hp: 3, shotTicks: 99 }, { x: 100, y: 600, hp: 2, shotTicks: 99 }];
    const hits = s.hits;
    fireLaser(s, input({ laser: true }), me(s));
    expect(s.enemies).toEqual([]);
    expect(s.shooters).toEqual([]);
    expect(s.hits - hits).toBe(1 + 4 + 3 + 2 + 3 + 2);
    expect(s.laserBeams[0]).toEqual({
      x: me(s).x,
      y: me(s).y,
      ageTicks: 0,
      targets: [
        { x: 40, y: 40 },
        { x: 900, y: 600 },
        { x: 700, y: 320 },
        { x: 300, y: 500 },
        { x: 800, y: 100 },
        { x: 100, y: 600 },
      ],
    });
  });

  it('makes every enemy shot vanish', () => {
    const s = armed();
    s.bossShots = [{ x: 10, y: 10, vx: 1, vy: 0 }];
    s.shooterShots = [{ x: 500, y: 500, vx: 0, vy: 1 }, { x: 20, y: 600, vx: 1, vy: 1 }];
    fireLaser(s, input({ laser: true }), me(s));
    expect(s.bossShots).toEqual([]);
    expect(s.shooterShots).toEqual([]);
  });

  it('never hurts players', () => {
    const s = groupPlayingState(3, 4);
    s.enemies = [];
    member(s, 0).lasers = 1;
    step(s, [input({ laser: true }), input(), input()]);
    expect(s.players.every((m) => m.inRun && !m.out)).toBe(true);
    expect(s.phase).toBe('playing');
  });

  it('beams fade out after 20 ticks', () => {
    const s = armed();
    step(s, input({ laser: true }));
    expect(s.laserBeams).toHaveLength(1);
    for (let t = 1; t < LASER_SHOW_TICKS - 1; t++) step(s, input());
    expect(s.laserBeams).toHaveLength(1);
    step(s, input());
    expect(s.laserBeams).toEqual([]);
  });
});

describe('Laser against the boss', () => {
  it('takes 30 health', () => {
    const s = armed();
    s.boss = { x: 700, y: 200, hp: 100, maxHp: 100, shotTicks: 99 };
    const hits = s.hits;
    fireLaser(s, input({ laser: true }), me(s));
    expect(s.boss!.hp).toBe(70);
    expect(s.hits - hits).toBe(30);
    expect(s.laserBeams[0]!.targets).toEqual([{ x: 700, y: 200 }]);
  });

  it('defeats a boss with 25 health left, scoring its bonus and shortening the wave', () => {
    const s = armed();
    s.wave = 5;
    s.waveTicks = 100;
    s.boss = { x: 700, y: 200, hp: 25, maxHp: 100, shotTicks: 99 };
    fireLaser(s, input({ laser: true }), me(s));
    expect(s.boss).toBeNull();
    expect(s.bossBonus).toBe(BOSS_BONUS_PER_WAVE * 5);
    expect(s.waveTicks).toBe(WAVE_DURATION_TICKS - CLEARED_WAVE_SECONDS * TICKS_PER_SECOND);
  });
});
