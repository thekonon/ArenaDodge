import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_WALL_HP, SHOP_INPUT_GUARD_TICKS } from './constants';
import { buyWall, wallFits, wallGhost } from './builtWalls';
import { moveEnemies } from './enemies';
import { removeMember } from './group';
import { inputAim } from './maps';
import { endRun } from './shop';
import { updateShooters } from './shooters';
import { updateBoss } from './boss';
import { createInitialState, startRun } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, progressOf } from './testUtils';
import type { BuiltWall, GameState } from './types';
import { clearPathFieldCache, splitsAreas } from './walls';

/** A solo run on the one-screen arena, paused into the shop (past its start guard), with `coins`. */
function pausedRun(coins = 500): GameState {
  const state = createInitialState(1, progressOf({ coins }), 'solo', 'classic');
  startRun(state);
  state.enemies = [];
  state.walls = [];
  state.score = 0;
  step(state, input({ pause: true }));
  for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) step(state, input());
  return state;
}

function builtAt(x: number, y: number, owner = 1, hp = BUILT_WALL_HP): BuiltWall {
  return { x, y, w: 160, h: 20, hp, owner };
}

beforeEach(() => clearPathFieldCache());

describe('Buying a wall places it at once', () => {
  it('buy, click on open floor: the wall stands, 200 paid, back in the pause shop', () => {
    const state = pausedRun(500);
    step(state, input({ buy8: true }));
    expect(member(state, 0).placing).toBe('wall');
    expect(state.progress.coins).toBe(300);
    step(state, input({ place: true, aim: { x: 480, y: 150 } }));
    expect(state.builtWalls).toEqual([{ x: 400, y: 140, w: 160, h: 20, hp: BUILT_WALL_HP, owner: 1 }]);
    expect(member(state, 0).placing).toBeNull();
    expect(state.paused).toBe(true);
    expect(state.progress.coins).toBe(300);
  });

  it('R turns the ghost from 160 × 20 to 20 × 160', () => {
    const state = pausedRun();
    step(state, input({ buy8: true }));
    expect(wallGhost(member(state, 0), { x: 300, y: 300 })).toMatchObject({ w: 160, h: 20 });
    step(state, input({ rotate: true }));
    expect(wallGhost(member(state, 0), { x: 300, y: 300 })).toMatchObject({ w: 20, h: 160 });
  });

  it('Esc places nothing and refunds the 200 coins', () => {
    const state = pausedRun(500);
    step(state, input({ buy8: true }));
    step(state, input({ close: true }));
    expect(member(state, 0).placing).toBeNull();
    expect(state.builtWalls).toEqual([]);
    expect(state.progress.coins).toBe(500);
  });

  it('too few coins buys nothing', () => {
    const state = pausedRun(199);
    step(state, input({ buy8: true }));
    expect(member(state, 0).placing).toBeNull();
    expect(state.progress.coins).toBe(199);
  });

  it('Space and P do not resume while placing', () => {
    const state = pausedRun();
    step(state, input({ buy8: true }));
    step(state, input({ action: true }));
    step(state, input({ pause: true }));
    expect(state.paused).toBe(true);
    expect(member(state, 0).placing).toBe('wall');
  });

  it('other shop keys do nothing while placing', () => {
    const state = pausedRun(1000);
    step(state, input({ buy8: true }));
    step(state, input({ buy2: true, buy7: true, layout: true }));
    expect(state.progress.coins).toBe(800);
    expect(member(state, 0).layoutOpen).toBe(false);
  });

  it('the cursor aims at the map point while placing a wall over the paused run', () => {
    const state = createInitialState(1, progressOf({ coins: 500 }), 'solo', 'divide');
    startRun(state);
    step(state, input({ pause: true }));
    const m = member(state, 0);
    expect(inputAim(state, m, { x: 10, y: 10 })).toEqual({ x: 10, y: 10 });
    m.placing = 'wall';
    expect(inputAim(state, m, { x: 10, y: 10 })).toEqual({ x: 10 + 480, y: 10 + 1120 });
  });
});

describe('Where a wall can stand', () => {
  it('not on a player: nothing is placed and placing goes on', () => {
    const state = pausedRun();
    step(state, input({ buy8: true }));
    step(state, input({ place: true, aim: { x: 480, y: 320 } }));
    expect(state.builtWalls).toEqual([]);
    expect(member(state, 0).placing).toBe('wall');
  });

  it('not on an enemy', () => {
    const state = pausedRun();
    state.enemies = [enemyAt(200, 100)];
    expect(wallFits(state, wallGhost(member(state, 0), { x: 200, y: 110 }))).toBe(false);
    expect(wallFits(state, wallGhost(member(state, 0), { x: 200, y: 200 }))).toBe(true);
  });

  it('not in or touching a wall, and not over a turret', () => {
    const state = pausedRun();
    state.walls = [{ x: 100, y: 100, w: 20, h: 200 }];
    state.turrets = [{ x: 700, y: 100, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    expect(wallFits(state, { x: 120, y: 200, w: 160, h: 20 })).toBe(false);
    expect(wallFits(state, { x: 40, y: 200, w: 160, h: 20 })).toBe(false);
    expect(wallFits(state, { x: 140, y: 200, w: 160, h: 20 })).toBe(true);
    expect(wallFits(state, { x: 620, y: 100, w: 160, h: 20 })).toBe(false);
  });

  it('inside the map only', () => {
    const state = pausedRun();
    expect(wallFits(state, { x: -20, y: 100, w: 160, h: 20 })).toBe(false);
    expect(wallFits(state, { x: 820, y: 100, w: 160, h: 20 })).toBe(false);
    expect(wallFits(state, { x: 800, y: 0, w: 160, h: 20 })).toBe(true);
  });

  it('may not close the last gap into a room', () => {
    const state = pausedRun();
    // A wall down the arena at x = 600 with one 200-unit gap; a standing wall in it leaves 20 a side.
    state.walls = [
      { x: 600, y: 0, w: 20, h: 280 },
      { x: 600, y: 480, w: 20, h: 160 },
    ];
    expect(wallFits(state, { x: 600, y: 300, w: 20, h: 160 })).toBe(false);
    step(state, input({ buy8: true }));
    step(state, input({ rotate: true }));
    step(state, input({ place: true, aim: { x: 610, y: 380 } }));
    expect(state.builtWalls).toEqual([]);
    expect(member(state, 0).placing).toBe('wall');
  });

  it('may not close a gap only the boss is blocked by', () => {
    const state = pausedRun();
    // The gap is 280–520; the wall leaves 20 above and 60 below: enough for an enemy, not the boss.
    state.walls = [
      { x: 600, y: 0, w: 20, h: 280 },
      { x: 600, y: 520, w: 20, h: 120 },
    ];
    expect(wallFits(state, { x: 600, y: 300, w: 20, h: 160 })).toBe(false);
    // Narrowing it but leaving room for the boss is fine.
    state.walls = [
      { x: 600, y: 0, w: 20, h: 200 },
      { x: 600, y: 560, w: 20, h: 80 },
    ];
    expect(wallFits(state, { x: 600, y: 300, w: 20, h: 160 })).toBe(true);
  });

  it('the split check gives the same answers from its cache', () => {
    const state = pausedRun();
    state.walls = [
      { x: 600, y: 0, w: 20, h: 280 },
      { x: 600, y: 480, w: 20, h: 160 },
    ];
    const walls = [{ x: 600, y: 300, w: 20, h: 160 }, { x: 100, y: 100, w: 160, h: 20 }];
    const first = walls.map((w) => splitsAreas(state, w));
    expect(first).toEqual([true, false]);
    expect(walls.map((w) => splitsAreas(state, w))).toEqual(first);
    state.walls = [...state.walls];
    expect(walls.map((w) => splitsAreas(state, w))).toEqual(first);
  });
});

describe('Two walls each', () => {
  it('with 2 of theirs standing, 8 buys nothing', () => {
    const state = pausedRun(1000);
    state.builtWalls = [builtAt(100, 100), builtAt(100, 500)];
    step(state, input({ buy8: true }));
    expect(member(state, 0).placing).toBeNull();
    expect(state.progress.coins).toBe(1000);
  });

  it('once one is destroyed they can buy and place another', () => {
    const state = pausedRun(1000);
    state.builtWalls = [builtAt(100, 100), builtAt(100, 500, 1, 1)];
    step(state, input({ action: true }));
    expect(state.paused).toBe(false);
    // A shooter shot finishes the second wall.
    state.shooterShots = [{ x: 180, y: 490, vx: 0, vy: 150 }];
    for (let i = 0; i < 10; i++) updateShooters(state);
    expect(state.builtWalls).toHaveLength(1);
    step(state, input({ pause: true }));
    for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) step(state, input());
    step(state, input({ buy8: true }));
    expect(member(state, 0).placing).toBe('wall');
  });

  it('are sold only in the pause shop, not in the shop after a run', () => {
    const state = createInitialState(1, progressOf({ coins: 1000 }), 'solo', 'classic');
    startRun(state);
    state.score = 0;
    endRun(state);
    step(state, input({ buy8: true }));
    expect(member(state, 0).placing).toBeNull();
    expect(state.progress.coins).toBe(1000);
  });

  it("another player's walls don't count toward your 2", () => {
    const state = groupPlayingState(2);
    state.enemies = [];
    state.walls = [];
    state.progress.coins = 1000;
    state.builtWalls = [builtAt(100, 100, member(state, 0).slot), builtAt(100, 500, member(state, 0).slot)];
    step(state, [input({ pause: true }), input()]);
    expect(buyWall(state, member(state, 0))).toBe(false);
    expect(buyWall(state, member(state, 1))).toBe(true);
  });
});

describe('Placing in a group', () => {
  it('a member placing a wall is not ready, so the group does not resume', () => {
    const state = groupPlayingState(2);
    state.enemies = [];
    state.walls = [];
    state.progress.coins = 1000;
    step(state, [input({ pause: true }), input()]);
    for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) step(state, [input(), input()]);
    step(state, [input({ action: true }), input({ buy8: true })]);
    step(state, [input(), input({ action: true })]);
    expect(member(state, 0).ready).toBe(true);
    expect(member(state, 1).ready).toBe(false);
    expect(state.paused).toBe(true);
    step(state, [input(), input({ place: true, aim: { x: 200, y: 100 } })]);
    expect(state.builtWalls).toHaveLength(1);
    step(state, [input(), input({ action: true })]);
    expect(state.paused).toBe(false);
  });

  it('a member who leaves while placing gets the wall refunded to the wallet', () => {
    const state = groupPlayingState(2);
    state.progress.coins = 500;
    step(state, [input({ pause: true }), input()]);
    buyWall(state, member(state, 1));
    expect(state.progress.coins).toBe(300);
    removeMember(state, member(state, 1).slot);
    expect(state.progress.coins).toBe(500);
  });
});

describe('Built walls take enemy shots', () => {
  it('10 shooter shots destroy a wall, and then an enemy walks through where it stood', () => {
    const state = pausedRun();
    state.paused = false;
    Object.assign(member(state, 0), { x: 480, y: 500 });
    const wall = builtAt(400, 300);
    state.builtWalls = [wall];
    for (let i = 0; i < 10; i++) {
      state.shooterShots = [{ x: 480, y: 280, vx: 0, vy: 150 }];
      for (let t = 0; t < 20; t++) updateShooters(state);
      expect(state.shooterShots).toEqual([]);
      if (i < 9) expect(wall.hp).toBe(BUILT_WALL_HP - 1 - i);
    }
    expect(state.builtWalls).toEqual([]);
    state.enemies = [enemyAt(480, 200)];
    moveEnemies(state);
    expect(state.enemies[0]!.x).toBeCloseTo(480);
    expect(state.enemies[0]!.y).toBeGreaterThan(200);
  });

  it('a boss shot that hits a wall is removed and takes 1 HP', () => {
    const state = pausedRun();
    state.paused = false;
    state.builtWalls = [builtAt(400, 300)];
    state.bossShots = [{ x: 480, y: 280, vx: 0, vy: 200 }];
    for (let t = 0; t < 20; t++) updateBoss(state);
    expect(state.bossShots).toEqual([]);
    expect(state.builtWalls[0]!.hp).toBe(BUILT_WALL_HP - 1);
  });

  it('a new run has no built walls standing', () => {
    const state = pausedRun();
    state.builtWalls = [builtAt(400, 300)];
    startRun(state);
    expect(state.builtWalls).toEqual([]);
  });
});
