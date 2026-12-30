import { describe, expect, it } from 'vitest';
import { SCORE_PER_HIT, SHOP_INPUT_GUARD_TICKS, TURRET_HP, WAVE_DURATION_TICKS } from './constants';
import { advanceWave } from './enemies';
import { explode } from './grenades';
import { updateBullets } from './shooting';
import { updateShooters } from './shooters';
import { updateBoss } from './boss';
import { turretFits, updateTurrets } from './turrets';
import { endRun, heldTurrets } from './shop';
import { createInitialState, startRun } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, groupState, input, member, progressOf } from './testUtils';
import type { GameState, Progress, Turret } from './types';

/** Solo, in the shop after a run, with the given progress. */
function soloShop(progress: Partial<Progress>): GameState {
  const state = createInitialState(1, progressOf(progress), 'solo', 'classic');
  startRun(state);
  state.score = 0;
  endRun(state);
  return state;
}

describe('Buying turrets', () => {
  it('a player holding 1 turret with 400 coins presses 7: they hold 2 and have 100', () => {
    const state = soloShop({ coins: 400, turrets: 1 });
    const revision = state.progressRevision;
    step(state, input({ buy7: true }));
    expect(state.progress.turrets).toBe(2);
    expect(state.progress.coins).toBe(100);
    expect(state.progressRevision).toBeGreaterThan(revision);
  });

  it('a player holding 2 buys nothing more', () => {
    const state = soloShop({ coins: 1000, turrets: 2 });
    step(state, input({ buy7: true }));
    expect(state.progress.turrets).toBe(2);
    expect(state.progress.coins).toBe(1000);
  });

  it('too few coins buys nothing', () => {
    const state = soloShop({ coins: 299 });
    step(state, input({ buy7: true }));
    expect(state.progress.turrets).toBe(0);
    expect(state.progress.coins).toBe(299);
  });

  it('can be bought in the pause shop too', () => {
    const state = createInitialState(1, progressOf({ coins: 300 }), 'solo', 'classic');
    startRun(state);
    step(state, input({ pause: true }));
    expect(state.paused).toBe(true);
    step(state, input({ buy7: true }));
    expect(state.progress.turrets).toBe(1);
  });

  it('held turrets are kept for the next run', () => {
    const state = soloShop({ coins: 0, turrets: 2 });
    for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) step(state, input());
    step(state, input({ action: true }));
    expect(state.phase).toBe('playing');
    expect(state.progress.turrets).toBe(2);
  });

  it('a confirmed reset removes every held turret', () => {
    const state = soloShop({ coins: 50, turrets: 2 });
    step(state, input({ reset: true }));
    step(state, input({ reset: true }));
    expect(state.progress.turrets).toBe(0);
  });

  it('in a group each member holds their own, paid from the shared wallet', () => {
    const state = groupState(['Ana', 'Ben'], 1, progressOf({ coins: 1000 }));
    step(state, [input({ buy7: true }), input()]);
    step(state, [input({ buy7: true }), input({ buy7: true })]);
    expect(member(state, 0).turrets).toBe(2);
    expect(member(state, 1).turrets).toBe(1);
    expect(state.progress.coins).toBe(100);
    expect(state.progress.turrets).toBe(0);
    expect(heldTurrets(state, member(state, 1))).toBe(1);
  });

  it('in a group a member stops buying at 2 while the wallet still pays for others', () => {
    const state = groupState(['Ana', 'Ben'], 1, progressOf({ coins: 900 }));
    for (let i = 0; i < 3; i++) step(state, [input({ buy7: true }), input()]);
    expect(member(state, 0).turrets).toBe(2);
    expect(state.progress.coins).toBe(300);
    step(state, [input(), input({ buy7: true })]);
    expect(member(state, 1).turrets).toBe(1);
    expect(state.progress.coins).toBe(0);
  });
});

/** A solo run on the one-screen arena with no enemies, the player at (480, 320), holding `held` turrets. */
function soloRun(held = 1): GameState {
  const state = createInitialState(1, progressOf({ turrets: held }), 'solo', 'classic');
  startRun(state);
  state.enemies = [];
  state.walls = [];
  return state;
}

function turretAt(x: number, y: number, hp = TURRET_HP): Turret {
  return { x, y, hp, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 };
}

describe('Placing a turret with the keyboard', () => {
  it('3 then a click on open floor places it there and uses one', () => {
    const state = soloRun(1);
    step(state, input({ turret: true }));
    expect(member(state, 0).placing).toBe('turret');
    step(state, input({ place: true, aim: { x: 300, y: 200 } }));
    expect(state.turrets).toEqual([turretAt(300, 200)]);
    expect(state.progress.turrets).toBe(0);
    expect(member(state, 0).placing).toBeNull();
  });

  it('the run goes on while placing', () => {
    const state = soloRun(1);
    step(state, input({ turret: true }));
    const ticks = state.runTicks;
    step(state, input());
    expect(state.runTicks).toBe(ticks + 1);
    expect(member(state, 0).placing).toBe('turret');
  });

  it.each([
    ['Esc', { close: true }],
    ['3 again', { turret: true }],
  ])('%s cancels without using one', (_label, keys) => {
    const state = soloRun(1);
    step(state, input({ turret: true }));
    step(state, input(keys));
    expect(member(state, 0).placing).toBeNull();
    step(state, input({ place: true, aim: { x: 300, y: 200 } }));
    expect(state.turrets).toEqual([]);
    expect(state.progress.turrets).toBe(1);
  });

  it('with no turret held, 3 shows no ghost', () => {
    const state = soloRun(0);
    step(state, input({ turret: true }));
    expect(member(state, 0).placing).toBeNull();
  });

  it('a click with the ghost over a wall places nothing and placing goes on', () => {
    const state = soloRun(1);
    state.walls = [{ x: 300, y: 300, w: 100, h: 20 }];
    step(state, input({ turret: true }));
    step(state, input({ place: true, aim: { x: 350, y: 315 } }));
    expect(state.turrets).toEqual([]);
    expect(state.progress.turrets).toBe(1);
    expect(member(state, 0).placing).toBe('turret');
  });

  it.each([
    ['off the map edge', { x: 8, y: 300 }, []],
    ['touching a wall', { x: 350, y: 285 }, [{ x: 300, y: 300, w: 100, h: 20 }]],
    ['on another turret', { x: 120, y: 100 }, []],
  ])('does not fit %s', (_label, p, walls) => {
    const state = soloRun(1);
    state.walls = walls;
    state.turrets = [turretAt(100, 100)];
    expect(turretFits(state, p)).toBe(false);
  });

  it('fits on open floor, a turret width from another', () => {
    const state = soloRun(1);
    state.turrets = [turretAt(100, 100)];
    expect(turretFits(state, { x: 132, y: 100 })).toBe(true);
  });

  it('pausing drops the ghost', () => {
    const state = soloRun(1);
    step(state, input({ turret: true }));
    step(state, input({ pause: true }));
    expect(member(state, 0).placing).toBeNull();
  });

  it('in a group a member places from their own turrets', () => {
    const state = groupPlayingState(2);
    state.enemies = [];
    member(state, 1).turrets = 1;
    step(state, [input({ turret: true }), input({ turret: true })]);
    expect(member(state, 0).placing).toBeNull();
    expect(member(state, 1).placing).toBe('turret');
    step(state, [input(), input({ place: true, aim: { x: 200, y: 200 } })]);
    expect(state.turrets).toEqual([{ ...turretAt(200, 200), owner: member(state, 1).slot }]);
    expect(member(state, 1).turrets).toBe(0);
  });
});

describe('Turret button (touch)', () => {
  it('places one 120 units ahead along the aim', () => {
    const state = soloRun(2);
    step(state, input({ turretTap: true, aimDir: { x: 1, y: 0 } }));
    expect(state.turrets).toHaveLength(1);
    expect(state.turrets[0]!.x).toBeCloseTo(600);
    expect(state.turrets[0]!.y).toBeCloseTo(320);
    expect(state.progress.turrets).toBe(1);
  });

  it('with a wall ahead, places it at the nearest point back along the aim that fits', () => {
    const state = soloRun(1);
    state.walls = [{ x: 590, y: 200, w: 20, h: 300 }];
    step(state, input({ turretTap: true, aimDir: { x: 1, y: 0 } }));
    expect(state.turrets).toHaveLength(1);
    expect(state.turrets[0]!.x).toBeCloseTo(570);
  });

  it('places nothing when nothing fits on the line', () => {
    const state = soloRun(1);
    state.walls = [{ x: 500, y: 200, w: 120, h: 300 }];
    step(state, input({ turretTap: true, aimDir: { x: 1, y: 0 } }));
    expect(state.turrets).toEqual([]);
    expect(state.progress.turrets).toBe(1);
  });

  it('places nothing with no turret held', () => {
    const state = soloRun(0);
    step(state, input({ turretTap: true, aimDir: { x: 1, y: 0 } }));
    expect(state.turrets).toEqual([]);
  });
});

describe('Turrets shoot', () => {
  /** Ticks the turrets with an enemy kept at p, counting the bullets fired. */
  function shotsAt(state: GameState, p: { x: number; y: number }, ticks: number): number {
    let shots = 0;
    for (let i = 0; i < ticks; i++) {
      state.enemies = [enemyAt(p.x, p.y)];
      updateTurrets(state);
      shots += state.bullets.length;
      state.bullets = [];
    }
    return shots;
  }

  it('fires about once a second at an enemy 200 away', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    expect(shotsAt(state, { x: 500, y: 320 }, 180)).toBe(3);
  });

  it('does not fire at an enemy 500 away', () => {
    const state = soloRun();
    state.turrets = [turretAt(100, 320)];
    expect(shotsAt(state, { x: 600, y: 320 }, 180)).toBe(0);
  });

  it('does not fire through a wall', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.walls = [{ x: 390, y: 200, w: 20, h: 300 }];
    expect(shotsAt(state, { x: 500, y: 320 }, 180)).toBe(0);
  });

  it('fires through a built wall, as players do', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.builtWalls = [{ x: 390, y: 240, w: 20, h: 160, hp: 10, owner: 1 }];
    expect(shotsAt(state, { x: 500, y: 320 }, 60)).toBe(1);
  });

  it('aims at the nearest of enemies, shooters and the boss', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.enemies = [enemyAt(600, 320)];
    state.shooters = [{ x: 300, y: 150, hp: 1, shotTicks: 999 }];
    updateTurrets(state);
    expect(state.bullets[0]!.vx).toBeCloseTo(0);
    expect(state.bullets[0]!.vy).toBeLessThan(0);
  });

  it('its hits add to the score', () => {
    const state = soloRun();
    Object.assign(member(state, 0), { x: 900, y: 600 });
    state.turrets = [turretAt(300, 320)];
    state.enemies = [enemyAt(450, 320)];
    for (let i = 0; i < 30 && state.enemies.length > 0; i++) {
      state.enemies[0]!.x = 450;
      step(state, input());
    }
    expect(state.enemies).toEqual([]);
    expect(state.hits).toBe(1);
    expect(state.score).toBeGreaterThanOrEqual(SCORE_PER_HIT);
  });
});

describe('Turrets take damage', () => {
  it('20 enemies walking into it are each destroyed, and it is gone after the 20th', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    for (let i = 1; i <= 20; i++) {
      state.enemies = [enemyAt(310, 320)];
      updateTurrets(state);
      expect(state.enemies).toEqual([]);
      if (i < 20) expect(state.turrets[0]!.hp).toBe(TURRET_HP - i);
    }
    expect(state.turrets).toEqual([]);
  });

  it('the boss touching it takes 1 HP every 0.5 s', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.boss = { x: 330, y: 320, hp: 50, maxHp: 50, shotTicks: 999 };
    for (let i = 0; i < 60; i++) updateTurrets(state);
    expect(state.turrets[0]!.hp).toBe(TURRET_HP - 2);
    expect(state.boss).not.toBeNull();
  });

  it('a shooter shot that hits it is removed and takes 1 HP', () => {
    const state = soloRun();
    Object.assign(member(state, 0), { x: 900, y: 600 });
    state.turrets = [turretAt(300, 320)];
    state.shooterShots = [{ x: 300, y: 290, vx: 0, vy: 150 }];
    for (let i = 0; i < 10; i++) updateShooters(state);
    expect(state.shooterShots).toEqual([]);
    expect(state.turrets[0]!.hp).toBe(TURRET_HP - 1);
  });

  it('a boss shot that hits it is removed and takes 1 HP', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.bossShots = [{ x: 300, y: 290, vx: 0, vy: 200 }];
    for (let i = 0; i < 10; i++) updateBoss(state);
    expect(state.bossShots).toEqual([]);
    expect(state.turrets[0]!.hp).toBe(TURRET_HP - 1);
  });

  it("players' bullets and grenades never hurt it", () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320)];
    state.bullets = [{ x: 200, y: 320, vx: 600, vy: 0, damage: 2 }];
    for (let i = 0; i < 20; i++) updateBullets(state);
    explode(state, { x: 300, y: 320 });
    expect(state.turrets).toEqual([turretAt(300, 320)]);
  });
});

describe('Turrets last until destroyed', () => {
  it('a turret at 12 HP stands in the next wave with 12 HP', () => {
    const state = soloRun();
    state.turrets = [turretAt(300, 320, 12)];
    state.waveTicks = WAVE_DURATION_TICKS - 1;
    expect(advanceWave(state)).toBe(true);
    expect(state.turrets).toEqual([turretAt(300, 320, 12)]);
  });
});
