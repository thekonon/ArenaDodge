import { describe, expect, it } from 'vitest';
import { currentPlayerSpeed, movePlayer } from './player';
import { input, playingState } from './testUtils';
import type { GameState, InputState } from './types';

function hold(state: GameState, keys: Partial<InputState>, ticks: number): void {
  const i = input(keys);
  for (let t = 0; t < ticks; t++) movePlayer(state, i);
}

describe('Keyboard movement', () => {
  it('moving right for 1 s moves 240 units on x only', () => {
    const s = playingState();
    hold(s, { right: true }, 60);
    expect(s.players[0]!.x).toBeCloseTo(720, 6);
    expect(s.players[0]!.y).toBe(320);
  });

  it('Up arrow behaves like W (both map to up)', () => {
    const s = playingState();
    hold(s, { up: true }, 30);
    expect(s.players[0]!.y).toBeCloseTo(200, 6);
    expect(s.players[0]!.x).toBe(480);
  });

  it('opposing keys cancel', () => {
    const s = playingState();
    hold(s, { left: true, right: true }, 60);
    expect(s.players[0]!.x).toBe(480);
  });

  it('no keys held means no movement', () => {
    const s = playingState();
    hold(s, {}, 60);
    expect({ x: s.players[0]!.x, y: s.players[0]!.y }).toEqual({ x: 480, y: 320 });
  });
});

describe('Keyboard movement with Speed Boost', () => {
  it('moving right for 1 s while boosted moves 360 units', () => {
    const s = playingState();
    s.players[0]!.speedBoostTicks = 600;
    hold(s, { right: true }, 60);
    expect(s.players[0]!.x).toBeCloseTo(840, 6);
    expect(s.players[0]!.y).toBe(320);
  });
});

describe('Movement Speed upgrade', () => {
  it('base speed at level 3 is 312', () => {
    const s = playingState();
    s.progress.speedLevel = 3;
    expect(currentPlayerSpeed(s)).toBe(312);
  });

  it('moving right for 1 s at level 5 moves 360 units', () => {
    const s = playingState();
    s.progress.speedLevel = 5;
    hold(s, { right: true }, 60);
    expect(s.players[0]!.x).toBeCloseTo(840, 6);
  });

  it('level 5 and Speed Boost together move 540 units in 1 s', () => {
    const s = playingState();
    s.progress.speedLevel = 5;
    s.players[0]!.speedBoostTicks = 600;
    s.players[0]!.x = 14;
    hold(s, { right: true }, 60);
    expect(s.players[0]!.x).toBeCloseTo(554, 6);
  });
});

describe('Diagonal speed is normalized', () => {
  it('moving up-right for 1 s covers 240 units total', () => {
    const s = playingState();
    hold(s, { up: true, right: true }, 60);
    const dx = s.players[0]!.x - 480;
    const dy = 320 - s.players[0]!.y;
    expect(Math.hypot(dx, dy)).toBeCloseTo(240, 6);
    expect(dx).toBeCloseTo(169.7, 1);
    expect(dy).toBeCloseTo(169.7, 1);
  });
});

describe('Character stays inside the arena', () => {
  it('pushing against the left wall stops at x = 14', () => {
    const s = playingState();
    s.players[0]!.x = 14;
    hold(s, { left: true }, 30);
    expect(s.players[0]!.x).toBe(14);
  });

  it('never leaves the arena in any direction', () => {
    const s = playingState();
    hold(s, { down: true, right: true }, 600);
    expect(s.players[0]!.x).toBe(960 - 14);
    expect(s.players[0]!.y).toBe(640 - 14);
  });

  it('slides along the top wall', () => {
    const s = playingState();
    s.players[0]!.y = 14;
    hold(s, { up: true, right: true }, 30);
    expect(s.players[0]!.y).toBe(14);
    expect(s.players[0]!.x).toBeGreaterThan(480);
  });
});

describe('Character starts in the centre', () => {
  it('is at (480, 320) when a run starts', () => {
    const s = playingState();
    expect({ x: s.players[0]!.x, y: s.players[0]!.y }).toEqual({ x: 480, y: 320 });
  });
});
