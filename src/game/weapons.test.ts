import { describe, expect, it } from 'vitest';
import { updateScore } from './scoring';
import { cannonDir, fire, isPiercingShot, updateBullets } from './shooting';
import { startRun } from './state';
import { enemyAt, input, playingState, progressOf } from './testUtils';
import type { Bullet, GameState } from './types';

/** Holds Space until `shots` main-gun shots have been fired; returns every bullet fired. */
function fireShots(s: GameState, shots: number): Bullet[] {
  const fired: Bullet[] = [];
  const held = input({ fire: true });
  while (s.players[0]!.shotsFired < shots) {
    const before = s.bullets.length;
    fire(s, held);
    fired.push(...s.bullets.slice(before));
  }
  return fired;
}

/** Main-gun bullets fly along the aim (right, by default); others are Side Gun bullets. */
const isMain = (b: Bullet) => b.vy === 0 && b.vx > 0;

describe('Piercing upgrade: which shots pierce', () => {
  it('level 1: shots 5 and 10 of 10', () => {
    const s = playingState();
    s.progress = progressOf({ pierceLevel: 1 });
    const piercing = fireShots(s, 10).map((b, i) => (b.damage === 2 ? i + 1 : 0)).filter(Boolean);
    expect(piercing).toEqual([5, 10]);
  });

  it('level 2: shots 3 and 6 of 6', () => {
    expect([1, 2, 3, 4, 5, 6].filter((n) => isPiercingShot(2, n))).toEqual([3, 6]);
  });

  it('level 3: every shot; level 0: none', () => {
    expect([1, 2, 3, 4].every((n) => isPiercingShot(3, n))).toBe(true);
    expect([1, 2, 3, 4, 5].some((n) => isPiercingShot(0, n))).toBe(false);
  });

  it('the shot counter starts again with each run', () => {
    const s = playingState();
    fireShots(s, 7);
    startRun(s);
    expect(s.players[0]!.shotsFired).toBe(0);
  });
});

describe('Cannons fire', () => {
  it('cannonDir turns (1, 0) by 90° to (0, 1), clockwise on screen', () => {
    const d = cannonDir({ x: 1, y: 0 }, 90);
    expect(d.x).toBeCloseTo(0, 12);
    expect(d.y).toBeCloseTo(1, 12);
  });

  it('cannon 1 at 180°, aiming right: the 5th shot also fires a bullet to the left', () => {
    const s = playingState();
    s.progress = progressOf({ cannons: [180] });
    s.players[0]!.aimDir = { x: 1, y: 0 };
    const fired = fireShots(s, 5);
    expect(fired).toHaveLength(6);
    const side = fired.filter((b) => !isMain(b));
    expect(side).toHaveLength(1);
    expect(side[0]!.vx).toBeLessThan(0);
    expect(side[0]!.vy).toBeCloseTo(0, 9);
    expect(fired.indexOf(side[0]!)).toBe(5); // fired together with main shot 5
  });

  it('3 cannons at 90°, 180°, 270° fire right, back and left of the aim together', () => {
    const s = playingState();
    s.progress = progressOf({ cannons: [90, 180, 270] });
    s.players[0]!.aimDir = { x: 1, y: 0 }; // aiming right: right of the aim is down on screen
    const volley = fireShots(s, 5).slice(5);
    expect(volley).toHaveLength(3);
    const dirs = volley.map((b) => [Math.round(b.vx / 600) + 0, Math.round(b.vy / 600) + 0]); // + 0 turns -0 into 0
    expect(dirs).toEqual([[0, 1], [-1, 0], [0, -1]]);
  });

  it('2 cannons over 10 main shots: exactly 4 cannon bullets, never piercing', () => {
    const s = playingState();
    s.progress = progressOf({ cannons: [90, 270], pierceLevel: 3 });
    const fired = fireShots(s, 10);
    const side = fired.filter((b) => !isMain(b));
    expect(side).toHaveLength(4);
    expect(side.every((b) => b.damage === 1)).toBe(true);
    expect(fired.filter(isMain).every((b) => b.damage === 2)).toBe(true);
  });

  it('Cannon Speed level 2: a cannon fires with shots 3 and 6 of 6', () => {
    const s = playingState();
    s.progress = progressOf({ cannons: [180], cannonSpeedLevel: 2 });
    const fired = fireShots(s, 6);
    const withCannon = fired.map((b, i) => (isMain(b) ? 0 : fired.slice(0, i).filter(isMain).length)).filter(Boolean);
    expect(withCannon).toEqual([3, 6]);
  });

  it('Cannon Speed levels 0–4 fire the cannons every 5th, 4th, 3rd, 2nd and every shot', () => {
    const counts = [0, 1, 2, 3, 4].map((cannonSpeedLevel) => {
      const s = playingState();
      s.progress = progressOf({ cannons: [180], cannonSpeedLevel });
      return fireShots(s, 60).filter((b) => !isMain(b)).length;
    });
    expect(counts).toEqual([12, 15, 20, 30, 60]);
  });

  it('cannons on every shot: 2 cannons at level 4 over 3 shots fire 6 cannon bullets, never piercing', () => {
    const s = playingState();
    s.progress = progressOf({ cannons: [90, 270], cannonSpeedLevel: 4, pierceLevel: 3 });
    const side = fireShots(s, 3).filter((b) => !isMain(b));
    expect(side).toHaveLength(6);
    expect(side.every((b) => b.damage === 1)).toBe(true);
  });

  it('fires nothing extra with no cannons', () => {
    const s = playingState();
    expect(fireShots(s, 10)).toHaveLength(10);
  });
});

describe('Piercing bullets', () => {
  /** One piercing bullet at x=590 flying right at 600 u/s (10 units per tick). */
  function piercingShot(s: GameState): void {
    s.bullets = [{ x: 590, y: 320, vx: 600, vy: 0, damage: 2 }];
  }

  it('removes a yellow enemy and is used up', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 2)];
    piercingShot(s);
    updateBullets(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.bullets).toHaveLength(0);
    expect(s.hits).toBe(2);
  });

  it('turns a green enemy into tier 1 and scores 30', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320, 3)];
    piercingShot(s);
    updateBullets(s);
    updateScore(s);
    expect(s.enemies).toEqual([enemyAt(600, 320, 1)]);
    expect(s.bullets).toHaveLength(0);
    expect(s.score).toBe(30);
  });

  it('pops two reds one behind the other on the same tick', () => {
    const s = playingState();
    s.enemies = [enemyAt(602, 320), enemyAt(598, 320)];
    piercingShot(s);
    updateBullets(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.bullets).toHaveLength(0);
    expect(s.hits).toBe(2);
  });

  it('pops a red, flies on, and pops a second red on a later tick', () => {
    const s = playingState();
    s.enemies = [enemyAt(600, 320), enemyAt(700, 320)];
    piercingShot(s);
    updateBullets(s);
    expect(s.enemies).toEqual([enemyAt(700, 320)]);
    expect(s.bullets).toHaveLength(1);
    expect(s.bullets[0]!.damage).toBe(1);
    for (let t = 0; t < 12 && s.bullets.length > 0; t++) updateBullets(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.bullets).toHaveLength(0);
  });

  it('red then yellow: the red is removed and the yellow drops to tier 1', () => {
    const s = playingState();
    s.enemies = [enemyAt(640, 320, 2), enemyAt(600, 320, 1)]; // yellow listed first, red is nearer
    piercingShot(s);
    for (let t = 0; t < 10 && s.bullets.length > 0; t++) updateBullets(s);
    expect(s.enemies).toEqual([enemyAt(640, 320, 1)]);
    expect(s.hits).toBe(2);
  });

  it('a normal bullet hits the nearer of two overlapping enemies', () => {
    const s = playingState();
    s.enemies = [enemyAt(604, 320, 2), enemyAt(598, 320, 2)];
    s.bullets = [{ x: 590, y: 320, vx: 600, vy: 0, damage: 1 }];
    updateBullets(s);
    expect(s.enemies.map((e) => [e.x, e.tier])).toEqual([[604, 2], [598, 1]]);
  });
});
