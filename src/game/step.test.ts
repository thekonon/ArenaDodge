import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { createInitialState } from './state';
import { step } from './step';
import { isWaveWarning, secondsUntilNextWave } from './hud';
import { enemyAt, input, playingState, progressOf, runTicks } from './testUtils';

describe('Start screen', () => {
  it('no game time passes until the action key is pressed', () => {
    const state = createInitialState(1, undefined, undefined, 'classic');
    runTicks(state, { right: true }, 120);
    expect(state.phase).toBe('start');
    expect(state.runTicks).toBe(0);
    expect(state.players[0]!.x).toBe(480);
  });

  it('pressing Space starts a run with the player centred, wave 1, score 0', () => {
    const state = createInitialState(1, undefined, undefined, 'classic');
    step(state, input({ action: true }));
    expect(state.phase).toBe('playing');
    expect(state.wave).toBe(1);
    expect(state.score).toBe(0);
    expect({ x: state.players[0]!.x, y: state.players[0]!.y }).toEqual({ x: 480, y: 320 });
  });
});

describe('Starting the next run from the shop', () => {
  it('no game time passes in the shop', () => {
    const state = playingState();
    state.phase = 'shop';
    const ticks = state.runTicks;
    runTicks(state, {}, 60);
    expect(state.runTicks).toBe(ticks);
  });

  it('restart resets the run but keeps the wallet and upgrade levels', () => {
    const state = playingState();
    runTicks(state, {}, 30);
    state.phase = 'shop';
    state.shopTicks = SHOP_INPUT_GUARD_TICKS; // past the 0.5 s start delay
    state.progress = progressOf({ coins: 420, speedLevel: 2, fireLevel: 1 });
    state.score = 999;
    state.wave = 5;
    state.players[0]!.shielded = true;
    state.players[0]!.rapidFireTicks = 300;
    state.players[0]!.speedBoostTicks = 200;
    state.pickup = { x: 100, y: 100, ageTicks: 0, kind: 'shield' };
    state.bullets = [{ x: 500, y: 300, vx: 600, vy: 0, damage: 1 }];
    state.hits = 4;
    state.players[0]!.fireCooldownTicks = 7;
    state.players[0]!.aimDir = { x: 0, y: -1 };
    const oldEnemies = state.enemies;

    step(state, input({ action: true }));

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.wave).toBe(1);
    expect(state.runTicks).toBe(0);
    expect(state.pickup).toBeNull();
    expect(state.players[0]!.shielded).toBe(false);
    expect(state.players[0]!.rapidFireTicks).toBe(0);
    expect(state.players[0]!.speedBoostTicks).toBe(0);
    expect(state.bullets).toEqual([]);
    expect(state.hits).toBe(0);
    expect(state.players[0]!.fireCooldownTicks).toBe(0);
    expect(state.players[0]!.aimDir).toEqual({ x: 1, y: 0 });
    expect(state.enemies).not.toBe(oldEnemies);
    expect(state.enemies).toHaveLength(4);
    expect(state.progress).toEqual(progressOf({ coins: 420, speedLevel: 2, fireLevel: 1 }));
  });
});

describe('Boosts through the game loop', () => {
  it('a collected Speed Boost lasts 599 boosted ticks, then normal speed on tick 600', () => {
    const state = playingState();
    state.enemies = [];
    state.pickup = { x: state.players[0]!.x, y: state.players[0]!.y, ageTicks: 0, kind: 'speed' };
    step(state, input()); // collected this tick, without moving
    expect(state.players[0]!.speedBoostTicks).toBe(600);
    state.players[0]!.x = 100;
    state.players[0]!.invulnerableTicks = 1_000_000;
    state.pickupTimerTicks = -1_000_000; // no new pickup can spawn and reset the boost
    for (let t = 1; t < 600; t++) {
      state.walls = []; // the run reaches wave 2, whose walls would stand in the way
      const before = state.players[0]!.x;
      step(state, input({ right: true }));
      if (state.players[0]!.x >= 960 - 14) state.players[0]!.x = 100;
      else expect(state.players[0]!.x - before).toBeCloseTo(6, 6);
    }
    const before = state.players[0]!.x;
    step(state, input({ right: true }));
    expect(state.players[0]!.speedBoostTicks).toBe(0);
    expect(state.players[0]!.x - before).toBeCloseTo(4, 6);
  });
});

describe('Clearing a wave early through the game loop', () => {
  /** Wave 2, 5 s in, with a single red enemy right of the player and the gun ready to fire at it. */
  function wave2WithOneEnemy() {
    const s = playingState();
    s.players[0]!.invulnerableTicks = 1_000_000;
    s.wave = 2;
    s.waveTicks = 5 * 60;
    s.enemies = [enemyAt(s.players[0]!.x + 40, s.players[0]!.y)];
    return s;
  }

  it('shooting the last enemy shows 3 s in amber at once, and wave 3 starts 180 ticks later', () => {
    const s = wave2WithOneEnemy();
    const aim = { x: 960, y: s.players[0]!.y };
    let ticks = 0;
    while (s.enemies.length > 0 && ticks < 60) {
      step(s, input({ fire: true, aim }));
      ticks++;
    }
    expect(s.enemies).toHaveLength(0);
    expect(s.wave).toBe(2);
    expect(secondsUntilNextWave(s)).toBe(3);
    expect(isWaveWarning(s)).toBe(true);
    const scoreBefore = s.score;
    runTicks(s, {}, 179);
    expect(s.wave).toBe(2);
    runTicks(s, {}, 1);
    expect(s.wave).toBe(3);
    expect(s.score - scoreBefore).toBe(100 + 30); // 100 for the wave, 30 for 3 s survived
  });

  it('a shield absorbing the last enemy with 10 s left drops the time to 3 s', () => {
    const s = playingState();
    s.players[0]!.shielded = true;
    s.waveTicks = 5 * 60;
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y)];
    step(s, input());
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.enemies).toHaveLength(0);
    expect(secondsUntilNextWave(s)).toBe(3);
  });

  it('dying on the clearing tick goes to the shop without touching the wave timer', () => {
    const s = playingState();
    s.waveTicks = 5 * 60;
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y)];
    step(s, input());
    expect(s.phase).toBe('shop');
    expect(s.waveTicks).toBe(5 * 60 + 1);
  });
});
