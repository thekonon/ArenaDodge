import { describe, expect, it } from 'vitest';
import { currentFireInterval, fire, updateAim, updateBullets } from './shooting';
import { enemyAt, input, playingState } from './testUtils';
import type { GameState, InputState } from './types';

function fireFor(s: GameState, keys: Partial<InputState>, ticks: number): number {
  const before = s.bullets.length;
  const i = input(keys);
  for (let t = 0; t < ticks; t++) fire(s, i);
  return s.bullets.length - before;
}

function bulletsTick(s: GameState, ticks: number): void {
  for (let t = 0; t < ticks; t++) updateBullets(s);
}

describe('Aiming with the mouse', () => {
  it('aim follows the cursor (straight up)', () => {
    const s = playingState();
    updateAim(s, input({ aim: { x: 480, y: 100 } }));
    expect(s.players[0]!.aimDir.x).toBeCloseTo(0, 9);
    expect(s.players[0]!.aimDir.y).toBeCloseTo(-1, 9);
  });

  it('keeps the last aim when the cursor leaves the game (aim stays at last point)', () => {
    const s = playingState();
    updateAim(s, input({ aim: { x: 480, y: 100 } }));
    // The mouse module keeps reporting the last point over the game; the player moves, aim re-targets it.
    s.players[0]!.x = 380;
    updateAim(s, input({ aim: { x: 480, y: 100 } }));
    expect(s.players[0]!.aimDir.x).toBeGreaterThan(0);
    expect(s.players[0]!.aimDir.y).toBeLessThan(0);
  });

  it('points right before the cursor has been over the game', () => {
    const s = playingState();
    updateAim(s, input({ aim: null }));
    expect(s.players[0]!.aimDir).toEqual({ x: 1, y: 0 });
  });

  it('keeps the previous direction when the cursor is on the centre', () => {
    const s = playingState();
    updateAim(s, input({ aim: { x: 480, y: 100 } }));
    const before = { ...s.players[0]!.aimDir };
    updateAim(s, input({ aim: { x: 480, y: 320 } }));
    expect(s.players[0]!.aimDir).toEqual(before);
  });
});

describe('Holding Space fires', () => {
  it('fires exactly 6 bullets in 1 second', () => {
    expect(fireFor(playingState(), { fire: true }, 60)).toBe(6);
  });

  it('fires exactly 12 bullets in 1 second with Rapid Fire', () => {
    const s = playingState();
    s.players[0]!.rapidFireTicks = 600;
    expect(fireFor(s, { fire: true }, 60)).toBe(12);
  });

  it('Attack Speed level 2 fires every 8 ticks', () => {
    const s = playingState();
    s.progress.fireLevel = 2;
    expect(currentFireInterval(s)).toBe(8);
  });

  it('fires exactly 12 bullets in 1 second at Attack Speed level 5', () => {
    const s = playingState();
    s.progress.fireLevel = 5;
    expect(fireFor(s, { fire: true }, 60)).toBe(12);
  });

  it('level 5 with Rapid Fire has an interval of 3 and fires 20 in 1 second', () => {
    const s = playingState();
    s.progress.fireLevel = 5;
    s.players[0]!.rapidFireTicks = 600;
    expect(currentFireInterval(s)).toBe(3);
    expect(fireFor(s, { fire: true }, 60)).toBe(20);
  });

  it('fires on the first tick Space is held', () => {
    expect(fireFor(playingState(), { fire: true }, 1)).toBe(1);
  });

  it('tapping cannot beat the fire rate', () => {
    const s = playingState();
    expect(fireFor(s, { fire: true }, 1)).toBe(1); // tick 1: shot
    fireFor(s, {}, 2); // ticks 2–3: released
    expect(fireFor(s, { fire: true }, 7)).toBe(0); // ticks 4–10: pressed again, still cooling down
    expect(fireFor(s, { fire: true }, 1)).toBe(1); // tick 11: 10 ticks after the shot
  });

  it('does not fire when Space is not held', () => {
    expect(fireFor(playingState(), {}, 60)).toBe(0);
  });

  it('Enter (action) does not fire', () => {
    expect(fireFor(playingState(), { action: true }, 60)).toBe(0);
  });
});

describe('Bullet movement', () => {
  it('travels straight: right from (480, 320) reaches (780, 320) after 0.5 s', () => {
    const s = playingState();
    s.enemies = [];
    fire(s, input({ fire: true }));
    bulletsTick(s, 30);
    expect(s.bullets[0]!.x).toBeCloseTo(780, 6);
    expect(s.bullets[0]!.y).toBe(320);
  });

  it('later aim does not steer earlier bullets', () => {
    const s = playingState();
    s.enemies = [];
    fire(s, input({ fire: true }));
    updateAim(s, input({ aim: { x: 480, y: 0 } }));
    bulletsTick(s, 10);
    expect(s.bullets[0]!.y).toBe(320);
    expect(s.bullets[0]!.x).toBeGreaterThan(480);
  });

  it('is removed once fully outside the arena', () => {
    const s = playingState();
    s.enemies = [];
    s.bullets = [{ x: 950, y: 320, vx: 600, vy: 0, damage: 1 }];
    updateBullets(s); // 960, still touching
    expect(s.bullets).toHaveLength(1);
    updateBullets(s); // 970 > 964
    expect(s.bullets).toHaveLength(0);
  });
});

describe('Bullets destroy enemies', () => {
  it('removes the bullet and the enemy it hits, and counts a hit', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320), enemyAt(100, 100)];
    s.bullets = [{ x: 590, y: 320, vx: 600, vy: 0, damage: 1 }];
    updateBullets(s);
    expect(s.bullets).toHaveLength(0);
    expect(s.enemies).toEqual([enemyAt(100, 100)]);
    expect(s.hits).toBe(1);
  });

  it('one bullet destroys at most one enemy', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320), enemyAt(602, 320)];
    s.bullets = [{ x: 595, y: 320, vx: 600, vy: 0, damage: 1 }];
    updateBullets(s);
    expect(s.enemies).toHaveLength(1);
    expect(s.bullets).toHaveLength(0);
    expect(s.hits).toBe(1);
  });

  it('passes over pickups without collecting them', () => {
    const s = playingState();
    s.enemies = [];
    s.pickup = { x: 520, y: 320, ageTicks: 0, kind: 'shield' };
    s.bullets = [{ x: 500, y: 320, vx: 600, vy: 0, damage: 1 }];
    bulletsTick(s, 10);
    expect(s.pickup).toEqual({ x: 520, y: 320, ageTicks: 0, kind: 'shield' });
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.bullets).toHaveLength(1);
  });

  it('a fast bullet grazing an enemy between ticks still hits it', () => {
    const s = playingState();
    // Enemy sits midway between two tick positions (x=600 → x=610), 15.5 units off the line:
    // neither endpoint overlaps (≈16.3 > 16), but the path passes within 15.5.
    s.enemies = [enemyAt(605, 335.5)];
    s.bullets = [{ x: 600, y: 320, vx: 600, vy: 0, damage: 1 }];
    expect(Math.hypot(605 - 600, 15.5)).toBeGreaterThan(16);
    expect(Math.hypot(605 - 610, 15.5)).toBeGreaterThan(16);
    updateBullets(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(1);
  });
});
