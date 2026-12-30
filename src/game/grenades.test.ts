import { describe, expect, it } from 'vitest';
import { SCREEN_WIDTH, BLAST_SHOW_TICKS, GRENADE_FLIGHT_TICKS } from './constants';
import { explode, grenadeTarget } from './grenades';
import { step } from './step';
import { enemyAt, groupPlayingState, input, member, playingState } from './testUtils';
import type { GameState, InputState } from './types';

/** A run with the arena emptied, so only what a test puts there matters. */
function quietRun(): GameState {
  const s = playingState();
  s.enemies = [];
  return s;
}
const me = (s: GameState) => s.players[0]!;
const ticks = (s: GameState, n: number, keys: Partial<InputState> = {}) => {
  for (let t = 0; t < n; t++) step(s, input(keys));
};

describe('Throwing a grenade', () => {
  it('throws at the cursor and explodes there 0.5 s later', () => {
    const s = quietRun();
    me(s).grenades = 1;
    const { x, y } = me(s);
    step(s, input({ grenade: true, aim: { x: x + 200, y } }));
    expect(me(s).grenades).toBe(0);
    expect(s.grenades).toHaveLength(1);
    ticks(s, GRENADE_FLIGHT_TICKS - 2);
    expect(s.blasts).toHaveLength(0);
    ticks(s, 1);
    expect(s.grenades).toHaveLength(0);
    expect(s.blasts).toEqual([{ x: x + 200, y, ageTicks: 0 }]);
  });

  it('lands at most 300 units away, toward the cursor', () => {
    const m = me(quietRun());
    const at = grenadeTarget(input({ aim: { x: m.x, y: m.y - 500 } }), m);
    expect(at.x).toBeCloseTo(m.x);
    expect(at.y).toBeCloseTo(m.y - 300);
  });

  it('without a cursor, or with the aim stick or auto-fire, lands 200 units along the aim', () => {
    const m = me(quietRun());
    m.aimDir = { x: 0, y: 1 };
    for (const keys of [{}, { aimDir: { x: 0, y: 1 } }, { autoFire: true, aim: { x: 0, y: 0 } }]) {
      const at = grenadeTarget(input(keys), m);
      expect(at.x).toBeCloseTo(m.x);
      expect(at.y).toBeCloseTo(m.y + 200);
    }
  });

  it('never lands outside the arena', () => {
    const m = me(quietRun());
    m.x = SCREEN_WIDTH - 20;
    expect(grenadeTarget(input({ aim: { x: SCREEN_WIDTH + 400, y: m.y } }), m).x).toBe(SCREEN_WIDTH);
  });

  it('throws nothing with no grenades', () => {
    const s = quietRun();
    step(s, input({ grenade: true, aim: { x: 100, y: 100 } }));
    expect(s.grenades).toHaveLength(0);
    expect(me(s).grenades).toBe(0);
  });

  it('throws one per press', () => {
    const s = quietRun();
    me(s).grenades = 3;
    step(s, input({ grenade: true }));
    ticks(s, 10);
    expect(me(s).grenades).toBe(2);
    expect(s.grenades).toHaveLength(1);
  });

  it('key 1 in the shop buys Movement Speed and throws nothing', () => {
    const s = playingState();
    s.phase = 'shop';
    s.shopTicks = 1000;
    s.progress.coins = 400;
    me(s).grenades = 1;
    step(s, input({ buy1: true, grenade: true }));
    expect(s.progress.speedLevel).toBe(1);
    expect(me(s).grenades).toBe(1);
    expect(s.grenades).toHaveLength(0);
  });

  it("a caught thrower's grenade still explodes", () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    member(s, 0).grenades = 1;
    step(s, [input({ grenade: true }), input()]);
    member(s, 0).out = true;
    for (let t = 0; t < GRENADE_FLIGHT_TICKS; t++) step(s, [input(), input()]);
    expect(s.blasts).toHaveLength(1);
  });

  it('blasts disappear after 20 ticks', () => {
    const s = quietRun();
    explode(s, { x: 100, y: 100 });
    ticks(s, BLAST_SHOW_TICKS - 1);
    expect(s.blasts).toHaveLength(1);
    ticks(s, 1);
    expect(s.blasts).toHaveLength(0);
  });
});

describe('Grenade blast', () => {
  it('kills a strong enemy outright, scoring as for its tier', () => {
    const s = quietRun();
    s.enemies = [enemyAt(150, 100, 3)];
    explode(s, { x: 100, y: 100 });
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(3);
  });

  it('leaves enemies out of reach alone', () => {
    const s = quietRun();
    s.enemies = [enemyAt(300, 100, 2)];
    explode(s, { x: 100, y: 100 });
    expect(s.enemies).toEqual([enemyAt(300, 100, 2)]);
    expect(s.hits).toBe(0);
  });

  it('kills shooters for their remaining health and clears shots in reach', () => {
    const s = quietRun();
    s.shooters = [{ x: 100, y: 150, hp: 2, shotTicks: 60 }];
    s.shooterShots = [{ x: 160, y: 100, vx: 1, vy: 0 }, { x: 400, y: 100, vx: 1, vy: 0 }];
    s.bossShots = [{ x: 100, y: 40, vx: 0, vy: 1 }];
    explode(s, { x: 100, y: 100 });
    expect(s.shooters).toHaveLength(0);
    expect(s.hits).toBe(2);
    expect(s.shooterShots).toEqual([{ x: 400, y: 100, vx: 1, vy: 0 }]);
    expect(s.bossShots).toHaveLength(0);
  });

  it('never hurts players', () => {
    const s = quietRun();
    const before = { ...me(s) };
    explode(s, { x: me(s).x + 10, y: me(s).y });
    ticks(s, 1);
    expect(s.phase).toBe('playing');
    expect(me(s).out).toBe(before.out);
  });
});

describe('Blast against the boss', () => {
  it('takes 10 health and scores 10 hits', () => {
    const s = quietRun();
    s.boss = { x: 100, y: 100, hp: 50, maxHp: 50, shotTicks: 120 };
    explode(s, { x: 100 + 40 + 110, y: 100 });
    expect(s.boss.hp).toBe(40);
    expect(s.hits).toBe(10);
  });

  it('never takes the last health point', () => {
    const s = quietRun();
    s.boss = { x: 100, y: 100, hp: 6, maxHp: 50, shotTicks: 120 };
    explode(s, { x: 100, y: 100 });
    expect(s.boss).toMatchObject({ hp: 1 });
    expect(s.hits).toBe(5);
    explode(s, { x: 100, y: 100 });
    expect(s.boss).toMatchObject({ hp: 1 });
    expect(s.hits).toBe(5);
  });
});
