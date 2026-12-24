import { describe, expect, it } from 'vitest';
import { createInitialState, startRun } from './state';

describe('state', () => {
  it('starts on the start screen', () => {
    expect(createInitialState(1).phase).toBe('start');
  });

  it('startRun gives a fresh run', () => {
    const state = createInitialState(1);
    startRun(state);
    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.wave).toBe(1);
    expect({ x: state.player.x, y: state.player.y }).toEqual({ x: 480, y: 320 });
    expect(state.pickup).toBeNull();
    expect(state.player.shielded).toBe(false);
    expect(state.enemies).toHaveLength(4);
  });
});
