import { describe, expect, it } from 'vitest';
import { PICKUP_LIFETIME_TICKS, PICKUP_SPAWN_INTERVAL_TICKS } from './constants';
import { distance } from './math';
import { updatePowerUps } from './powerups';
import { playingState } from './testUtils';

describe('Shield pickup appears', () => {
  it('appears after 10 s, at least 150 units from the player', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = playingState(seed);
      for (let t = 0; t < PICKUP_SPAWN_INTERVAL_TICKS - 1; t++) updatePowerUps(s);
      expect(s.pickup).toBeNull();
      updatePowerUps(s);
      expect(s.pickup).not.toBeNull();
      expect(distance(s.pickup!, s.player)).toBeGreaterThanOrEqual(150);
    }
  });

  it('does not appear while the player is shielded', () => {
    const s = playingState();
    s.player.shielded = true;
    for (let t = 0; t < PICKUP_SPAWN_INTERVAL_TICKS; t++) updatePowerUps(s);
    expect(s.pickup).toBeNull();
  });

  it('only one at a time', () => {
    const s = playingState();
    const existing = { x: 50, y: 50, ageTicks: 0 };
    s.pickup = existing;
    s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
    updatePowerUps(s);
    expect(s.pickup).toBe(existing);
  });

  it('expires after 7 s', () => {
    const s = playingState();
    s.pickup = { x: 50, y: 50, ageTicks: 0 };
    for (let t = 0; t < PICKUP_LIFETIME_TICKS - 1; t++) updatePowerUps(s);
    expect(s.pickup).not.toBeNull();
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
  });
});

describe('Collecting a pickup', () => {
  it('touching the pickup removes it and shields the player', () => {
    const s = playingState();
    s.pickup = { x: s.player.x + 20, y: s.player.y, ageTicks: 0 };
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
    expect(s.player.shielded).toBe(true);
  });
});
