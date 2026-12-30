import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_PROGRESS, startRun } from './state';

describe('state', () => {
  it('starts on the start screen', () => {
    expect(createInitialState(1).phase).toBe('start');
  });

  it('startRun gives a fresh run', () => {
    const state = createInitialState(1, undefined, undefined, 'classic');
    startRun(state);
    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.wave).toBe(1);
    expect({ x: state.players[0]!.x, y: state.players[0]!.y }).toEqual({ x: 480, y: 320 });
    expect(state.pickup).toBeNull();
    expect(state.players[0]!.shielded).toBe(false);
    expect(state.enemies).toHaveLength(4);
  });

  it('a new run clears turrets and built walls, but held turrets stay held', () => {
    const state = createInitialState(1, undefined, undefined, 'classic');
    startRun(state);
    state.turrets = [{ x: 100, y: 100, hp: 12, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    state.builtWalls = [{ x: 200, y: 200, w: 160, h: 20, hp: 5, owner: 1 }];
    state.progress.turrets = 2;
    state.players[0]!.placing = 'turret';
    startRun(state);
    expect(state.turrets).toEqual([]);
    expect(state.builtWalls).toEqual([]);
    expect(state.progress.turrets).toBe(2);
    expect(state.players[0]!.placing).toBeNull();
  });
});

describe('lives at the start of a run', () => {
  it('every player starts with 1 life plus one per Extra Life level, and fresh refill counters', () => {
    for (const lifeLevel of [0, 2]) {
      const s = createInitialState(1, { ...DEFAULT_PROGRESS, cannons: [], lifeLevel });
      Object.assign(s.players[0]!, { lives: 0, killsTowardLife: 50, wavesTowardLife: 3 });
      startRun(s);
      expect(s.players[0]).toMatchObject({ lives: 1 + lifeLevel, killsTowardLife: 0, wavesTowardLife: 0 });
    }
  });
});
