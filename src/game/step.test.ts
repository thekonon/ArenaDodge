import { describe, expect, it } from 'vitest';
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

describe('Game over and restart', () => {
  it('no game time passes on the game-over screen', () => {
    const state = playingState();
    state.phase = 'gameover';
    const ticks = state.runTicks;
    runTicks(state, {}, 60);
    expect(state.runTicks).toBe(ticks);
  });

  it('restart resets score, wave, enemies, pickup and shield', () => {
    const state = playingState();
    runTicks(state, {}, 30);
    state.phase = 'gameover';
    state.score = 999;
    state.wave = 5;
    state.player.shielded = true;
    state.pickup = { x: 100, y: 100, ageTicks: 0 };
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
    expect(state.bullets).toEqual([]);
    expect(state.kills).toBe(0);
    expect(state.fireCooldownTicks).toBe(0);
    expect(state.aimDir).toEqual({ x: 1, y: 0 });
    expect(state.enemies).not.toBe(oldEnemies);
    expect(state.enemies).toHaveLength(4);
  });
});
