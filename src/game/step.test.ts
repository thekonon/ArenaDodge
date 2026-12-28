import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { createInitialState } from './state';
import { step } from './step';
import { input, playingState, runTicks } from './testUtils';

describe('Start screen', () => {
  it('no game time passes until the action key is pressed', () => {
    const state = createInitialState(1);
    runTicks(state, { right: true }, 120);
    expect(state.phase).toBe('start');
    expect(state.runTicks).toBe(0);
    expect(state.player.x).toBe(480);
  });

  it('pressing Space starts a run with the player centred, wave 1, score 0', () => {
    const state = createInitialState(1);
    step(state, input({ action: true }));
    expect(state.phase).toBe('playing');
    expect(state.wave).toBe(1);
    expect(state.score).toBe(0);
    expect({ x: state.player.x, y: state.player.y }).toEqual({ x: 480, y: 320 });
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
    state.progress = { coins: 420, speedLevel: 2, fireLevel: 1 };
    state.score = 999;
    state.wave = 5;
    state.player.shielded = true;
    state.player.rapidFireTicks = 300;
    state.player.speedBoostTicks = 200;
    state.pickup = { x: 100, y: 100, ageTicks: 0, kind: 'shield' };
    state.bullets = [{ x: 500, y: 300, vx: 600, vy: 0 }];
    state.kills = 4;
    state.fireCooldownTicks = 7;
    state.aimDir = { x: 0, y: -1 };
    const oldEnemies = state.enemies;

    step(state, input({ action: true }));

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.wave).toBe(1);
    expect(state.runTicks).toBe(0);
    expect(state.pickup).toBeNull();
    expect(state.player.shielded).toBe(false);
    expect(state.player.rapidFireTicks).toBe(0);
    expect(state.player.speedBoostTicks).toBe(0);
    expect(state.bullets).toEqual([]);
    expect(state.kills).toBe(0);
    expect(state.fireCooldownTicks).toBe(0);
    expect(state.aimDir).toEqual({ x: 1, y: 0 });
    expect(state.enemies).not.toBe(oldEnemies);
    expect(state.enemies).toHaveLength(4);
    expect(state.progress).toEqual({ coins: 420, speedLevel: 2, fireLevel: 1 });
  });
});

describe('Boosts through the game loop', () => {
  it('a collected Speed Boost lasts 599 boosted ticks, then normal speed on tick 600', () => {
    const state = playingState();
    state.enemies = [];
    state.pickup = { x: state.player.x, y: state.player.y, ageTicks: 0, kind: 'speed' };
    step(state, input()); // collected this tick, without moving
    expect(state.player.speedBoostTicks).toBe(600);
    state.player.x = 100;
    state.player.invulnerableTicks = 1_000_000;
    state.pickupTimerTicks = -1_000_000; // no new pickup can spawn and reset the boost
    for (let t = 1; t < 600; t++) {
      const before = state.player.x;
      step(state, input({ right: true }));
      if (state.player.x >= 960 - 14) state.player.x = 100;
      else expect(state.player.x - before).toBeCloseTo(6, 6);
    }
    const before = state.player.x;
    step(state, input({ right: true }));
    expect(state.player.speedBoostTicks).toBe(0);
    expect(state.player.x - before).toBeCloseTo(4, 6);
  });
});
