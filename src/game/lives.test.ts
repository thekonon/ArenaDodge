import { describe, expect, it } from 'vitest';
import { resolveEnemyCollisions } from './collisions';
import { damageBoss } from './boss';
import { SHOP_INPUT_GUARD_TICKS, WAVE_DURATION_TICKS } from './constants';
import { advanceWave } from './enemies';
import { explode } from './grenades';
import { livesHud } from './hud';
import { killsPerLife } from './lives';
import { fireLaser } from './laser';
import { updateBullets } from './shooting';
import { endRun, resetProgress, upgradeCost } from './shop';
import { step } from './step';
import { enemyAt, groupPlayingState, input, playingState, progressOf } from './testUtils';
import { updateTurrets } from './turrets';
import type { GameState, Member } from './types';

/** A run where the player holds `lives` and has no shield. */
function withLives(lives: number): GameState {
  const s = playingState();
  s.enemies = [];
  s.players[0]!.lives = lives;
  return s;
}
const me = (s: GameState) => s.players[0]!;
const onMe = (s: GameState) => ({ x: me(s).x + 5, y: me(s).y });

describe('Losing a life', () => {
  it('a spare life takes the hit and removes the enemy, whatever its tier', () => {
    const s = withLives(3);
    const other = enemyAt(50, 50);
    s.enemies = [{ ...onMe(s), tier: 4 }, other];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(me(s).lives).toBe(2);
    expect(me(s).out).toBe(false);
    expect(s.enemies).toEqual([other]);
  });

  it('removes a shooter, a boss shot or a shooter shot that hit; the boss stays', () => {
    const shooter = withLives(2);
    shooter.shooters = [{ ...onMe(shooter), hp: 2, shotTicks: 30 } as never];
    resolveEnemyCollisions(shooter);
    expect([shooter.shooters.length, me(shooter).lives]).toEqual([0, 1]);

    const bossShot = withLives(2);
    bossShot.bossShots = [{ ...onMe(bossShot), vx: 0, vy: 0 } as never];
    resolveEnemyCollisions(bossShot);
    expect([bossShot.bossShots.length, me(bossShot).lives]).toEqual([0, 1]);

    const shot = withLives(2);
    shot.shooterShots = [{ x: me(shot).x, y: me(shot).y, vx: 300, vy: 0 }];
    resolveEnemyCollisions(shot);
    expect([shot.shooterShots.length, me(shot).lives]).toEqual([0, 1]);

    const boss = withLives(2);
    boss.boss = { ...onMe(boss), hp: 40, maxHp: 50 } as never;
    resolveEnemyCollisions(boss);
    expect(boss.boss).toMatchObject({ hp: 40 });
    expect(me(boss).lives).toBe(1);
    expect(boss.phase).toBe('playing');
  });

  it('gives 2 seconds of safety, then the next hit costs another life', () => {
    const s = withLives(3);
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    for (let t = 0; t < 119; t++) {
      s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
      resolveEnemyCollisions(s);
    }
    expect(me(s).lives).toBe(2);
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    expect(me(s).lives).toBe(1);
  });

  it('the shield goes before a life', () => {
    const s = withLives(2);
    me(s).shielded = true;
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    expect(me(s)).toMatchObject({ shielded: false, lives: 2 });
  });

  it('on the last life a hit puts the player out', () => {
    const s = withLives(1);
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
  });
});

describe('Lives earned back', () => {
  /** A run with Extra Life at `level`, the player holding `lives`. */
  function run(level: number, lives: number, players = 1): GameState {
    const s = players === 1 ? playingState() : groupPlayingState(players);
    s.progress.lifeLevel = level;
    s.enemies = [];
    s.shooters = [];
    for (const m of s.players) m.lives = lives;
    return s;
  }
  /** Shoots one red enemy down with a bullet from the player in `slot`. */
  function shootDown(s: GameState, slot: number, tier: 1 | 2 | 3 | 4 = 1, damage = 1): void {
    s.enemies.push({ x: 500, y: 500, tier });
    s.bullets.push({ x: 480, y: 500, vx: 1200, vy: 0, damage, owner: slot });
    updateBullets(s);
  }

  it('the 100th kill gives a life, and the next comes at 200', () => {
    const s = run(2, 1);
    for (let i = 0; i < 99; i++) shootDown(s, 1);
    expect(me(s)).toMatchObject({ lives: 1, killsTowardLife: 99 });
    shootDown(s, 1);
    expect(me(s)).toMatchObject({ lives: 2, killsTowardLife: 0 });
  });

  it('dropping a tier is not a kill', () => {
    const s = run(2, 1);
    shootDown(s, 1, 4);
    expect(s.enemies).toHaveLength(1);
    expect(me(s).killsTowardLife).toBe(0);
  });

  it('a refill at full lives is not kept', () => {
    const s = run(2, 3);
    me(s).killsTowardLife = 99;
    shootDown(s, 1);
    expect(me(s)).toMatchObject({ lives: 3, killsTowardLife: 0 });
  });

  it('turret bullets and turret contact count for its owner; grenade, laser and boss kills for the player', () => {
    const s = run(1, 1, 2);
    const [ana, bo] = s.players as [Member, Member];
    s.turrets = [{ x: 500, y: 500, hp: 20, owner: bo.slot, cooldownTicks: 0, bossTouchTicks: 0 }];
    s.enemies = [{ x: 505, y: 500, tier: 2 }];
    updateTurrets(s);
    expect([ana.killsTowardLife, bo.killsTowardLife]).toEqual([0, 1]);
    s.turrets = [];

    explode(s, { x: 300, y: 300 }, ana.slot);
    s.enemies = [{ x: 300, y: 310, tier: 3 }];
    s.shooters = [{ x: 310, y: 300, hp: 2, shotTicks: 30 } as never];
    explode(s, { x: 300, y: 300 }, ana.slot);
    expect(ana.killsTowardLife).toBe(2);

    s.enemies = [{ x: 900, y: 900, tier: 1 }, { x: 950, y: 900, tier: 4 }];
    ana.lasers = 1;
    fireLaser(s, input({ laser: true }), ana);
    expect(ana.killsTowardLife).toBe(4);

    s.boss = { x: 1, y: 1, hp: 3, maxHp: 50 } as never;
    damageBoss(s, 2, bo.slot);
    expect(bo.killsTowardLife).toBe(1);
    damageBoss(s, 5, bo.slot);
    expect(s.boss).toBeNull();
    expect(bo.killsTowardLife).toBe(2);
  });

  it("an enemy removed by a shield or a lost life is nobody's kill", () => {
    const s = run(2, 3);
    me(s).shielded = true;
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    me(s).invulnerableTicks = 0;
    s.enemies = [enemyAt(onMe(s).x, onMe(s).y)];
    resolveEnemyCollisions(s);
    expect(me(s)).toMatchObject({ lives: 2, killsTowardLife: 0 });
  });

  it("in a group each player counts their own kills", () => {
    const s = run(1, 1, 2);
    const [ana, bo] = s.players as [Member, Member];
    for (let i = 0; i < 60; i++) shootDown(s, ana.slot);
    for (let i = 0; i < 40; i++) shootDown(s, bo.slot);
    expect([ana.lives, bo.lives, ana.killsTowardLife, bo.killsTowardLife]).toEqual([1, 1, 60, 40]);
  });

  it('a life on reaching wave 6 and wave 11, for players still in the run only', () => {
    const s = run(3, 1, 2);
    const [ana, bo] = s.players as [Member, Member];
    bo.out = true;
    const nextWave = () => {
      s.boss = null;
      s.waveTicks = WAVE_DURATION_TICKS - 1;
      advanceWave(s);
    };
    for (let w = 2; w <= 5; w++) nextWave();
    expect(s.wave).toBe(5);
    expect(ana.lives).toBe(1);
    nextWave();
    expect(s.wave).toBe(6);
    expect([ana.lives, bo.lives]).toEqual([2, 1]);
    for (let w = 7; w <= 11; w++) nextWave();
    expect(ana.lives).toBe(3);
  });

  it('both counters work together', () => {
    const s = run(3, 1);
    me(s).wavesTowardLife = 4;
    me(s).killsTowardLife = 99;
    shootDown(s, 1);
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    advanceWave(s);
    expect(me(s).lives).toBe(3);
  });
});

describe('Extra Life upgrade', () => {
  function shop(coins: number, lifeLevel = 0): GameState {
    const s = playingState();
    s.progress = { ...s.progress, coins, lifeLevel };
    endRun(s);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    return s;
  }

  it('costs 400, 800 and 1,200, and stops at level 3', () => {
    expect([0, 1, 2, 3].map((lifeLevel) => upgradeCost(progressOf({ lifeLevel }), 'life'))).toEqual([400, 800, 1200, null]);
  });

  it('key 8 buys it; without the coins or at MAX nothing changes', () => {
    const s = shop(500);
    step(s, [input({ buy8: true })]);
    expect([s.progress.lifeLevel, s.progress.coins]).toEqual([1, 100]);
    step(s, [input({ buy8: true })]);
    expect([s.progress.lifeLevel, s.progress.coins]).toEqual([1, 100]);
    const max = shop(5000, 3);
    step(max, [input({ buy8: true })]);
    expect([max.progress.lifeLevel, max.progress.coins]).toEqual([3, 5000]);
  });

  it('the next run starts with the new lives, and a reset clears the level', () => {
    const s = shop(400);
    step(s, [input({ buy8: true })]);
    step(s, [input({ action: true })]);
    expect(me(s).lives).toBe(2);
    resetProgress(s);
    expect(s.progress.lifeLevel).toBe(0);
  });

  it('bought while paused, the new life is added at once', () => {
    const s = playingState();
    s.enemies = [];
    s.progress = { ...s.progress, coins: 2000, lifeLevel: 1 };
    me(s).lives = 1;
    step(s, [input({ pause: true })]);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, [input({ buy8: true })]);
    step(s, [input({ pause: true })]);
    expect(s.paused).toBe(false);
    expect([s.progress.lifeLevel, me(s).lives]).toEqual([2, 2]);
  });

  it('key 8 during a run buys nothing', () => {
    const s = playingState();
    s.progress.coins = 5000;
    step(s, [input({ buy8: true })]);
    expect(s.progress.lifeLevel).toBe(0);
  });
});

describe('Kills per life by wave', () => {
  function atWave(wave: number, counted: number, lives = 1): GameState {
    const s = playingState();
    s.progress.lifeLevel = 2;
    s.enemies = [];
    s.wave = wave;
    Object.assign(me(s), { lives, killsTowardLife: counted });
    return s;
  }
  const kill = (s: GameState) => {
    s.enemies.push({ x: 500, y: 500, tier: 1 });
    s.bullets.push({ x: 480, y: 500, vx: 1200, vy: 0, damage: 1, owner: 1 });
    updateBullets(s);
  };

  it('is 100 up to wave 19, 200 in waves 20–30 and 400 from wave 31', () => {
    expect([1, 19, 20, 30, 31, 60].map(killsPerLife)).toEqual([100, 100, 200, 200, 400, 400]);
  });

  it('the 200th kill in wave 24 gives a life and starts the count again', () => {
    const s = atWave(24, 198);
    kill(s);
    expect(me(s)).toMatchObject({ lives: 1, killsTowardLife: 199 });
    kill(s);
    expect(me(s)).toMatchObject({ lives: 2, killsTowardLife: 0 });
  });

  it('kills counted carry over when the number goes up', () => {
    const s = atWave(19, 60);
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    advanceWave(s);
    expect(s.wave).toBe(20);
    expect(me(s).killsTowardLife).toBe(60);
    expect(livesHud(s, me(s))!.next).toMatch(/^next ♥: 140 kills/);
  });

  it('the 200th kill in wave 33 gives no life yet', () => {
    const s = atWave(33, 199);
    kill(s);
    expect(me(s)).toMatchObject({ lives: 1, killsTowardLife: 200 });
    expect(livesHud(s, me(s))!.next).toMatch(/^next ♥: 200 kills/);
  });
});
