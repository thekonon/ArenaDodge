import { describe, expect, it } from 'vitest';
import { BOOST_DURATION_TICKS, PICKUP_LIFETIME_TICKS, PICKUP_SPAWN_INTERVAL_TICKS } from './constants';
import { distance } from './math';
import { updateBoosts, updatePowerUps } from './powerups';
import { playingState } from './testUtils';
import type { Pickup } from './types';

describe('Shield pickup appears', () => {
  it('appears after 10 s, at least 150 units from the player', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = playingState(seed);
      for (let t = 0; t < PICKUP_SPAWN_INTERVAL_TICKS - 1; t++) updatePowerUps(s);
      expect(s.pickup).toBeNull();
      updatePowerUps(s);
      expect(s.pickup).not.toBeNull();
      expect(distance(s.pickup!, s.players[0]!)).toBeGreaterThanOrEqual(150);
    }
  });

  it('never offers a Shield while the player is shielded, but still offers both boosts', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const s = playingState(seed);
      s.players[0]!.shielded = true;
      for (let t = 0; t < PICKUP_SPAWN_INTERVAL_TICKS; t++) updatePowerUps(s);
      expect(s.pickup).not.toBeNull();
      seen.add(s.pickup!.kind);
    }
    expect([...seen].sort()).toEqual(['rapidFire', 'speed']);
  });

  it('gives each kind roughly equal chances', () => {
    const counts: Record<string, number> = { shield: 0, rapidFire: 0, speed: 0 };
    const runs = 3000;
    for (let seed = 1; seed <= runs; seed++) {
      const s = playingState(seed);
      for (let t = 0; t < PICKUP_SPAWN_INTERVAL_TICKS; t++) updatePowerUps(s);
      counts[s.pickup!.kind]!++;
    }
    for (const kind of Object.keys(counts)) {
      expect(counts[kind]! / runs).toBeGreaterThan(0.28);
      expect(counts[kind]! / runs).toBeLessThan(0.39);
    }
  });

  it('only one at a time', () => {
    const s = playingState();
    const existing: Pickup = { x: 50, y: 50, ageTicks: 0, kind: 'shield' };
    s.pickup = existing;
    s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
    updatePowerUps(s);
    expect(s.pickup).toBe(existing);
  });

  it('expires after 7 s', () => {
    const s = playingState();
    s.pickup = { x: 50, y: 50, ageTicks: 0, kind: 'shield' };
    for (let t = 0; t < PICKUP_LIFETIME_TICKS - 1; t++) updatePowerUps(s);
    expect(s.pickup).not.toBeNull();
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
  });
});

describe('Collecting a pickup', () => {
  it('touching the pickup removes it and shields the player', () => {
    const s = playingState();
    s.pickup = { x: s.players[0]!.x + 20, y: s.players[0]!.y, ageTicks: 0, kind: 'shield' };
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
    expect(s.players[0]!.shielded).toBe(true);
  });
});

describe('Collecting boosts', () => {
  it('Rapid Fire becomes active with 10 s remaining', () => {
    const s = playingState();
    s.pickup = { x: s.players[0]!.x, y: s.players[0]!.y, ageTicks: 0, kind: 'rapidFire' };
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
    expect(s.players[0]!.rapidFireTicks).toBe(BOOST_DURATION_TICKS);
    expect(s.players[0]!.shielded).toBe(false);
  });

  it('Speed Boost becomes active with 10 s remaining', () => {
    const s = playingState();
    s.pickup = { x: s.players[0]!.x, y: s.players[0]!.y, ageTicks: 0, kind: 'speed' };
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
    expect(s.players[0]!.speedBoostTicks).toBe(BOOST_DURATION_TICKS);
  });
});

describe('Boost duration and refresh', () => {
  it('a boost runs out after 10 s', () => {
    const s = playingState();
    s.players[0]!.speedBoostTicks = BOOST_DURATION_TICKS;
    for (let t = 0; t < BOOST_DURATION_TICKS - 1; t++) updateBoosts(s);
    expect(s.players[0]!.speedBoostTicks).toBeGreaterThan(0);
    updateBoosts(s);
    expect(s.players[0]!.speedBoostTicks).toBe(0);
    updateBoosts(s);
    expect(s.players[0]!.speedBoostTicks).toBe(0);
  });

  it('collecting the same boost again resets it to 10 s, without stacking', () => {
    const s = playingState();
    s.players[0]!.rapidFireTicks = 4 * 60;
    s.pickup = { x: s.players[0]!.x, y: s.players[0]!.y, ageTicks: 0, kind: 'rapidFire' };
    updatePowerUps(s);
    expect(s.players[0]!.rapidFireTicks).toBe(BOOST_DURATION_TICKS);
  });

  it('Shield, Rapid Fire and Speed Boost can all be active at once', () => {
    const s = playingState();
    s.players[0]!.shielded = true;
    s.pickup = { x: s.players[0]!.x, y: s.players[0]!.y, ageTicks: 0, kind: 'rapidFire' };
    updatePowerUps(s);
    s.pickup = { x: s.players[0]!.x, y: s.players[0]!.y, ageTicks: 0, kind: 'speed' };
    updatePowerUps(s);
    expect(s.players[0]!.shielded).toBe(true);
    expect(s.players[0]!.rapidFireTicks).toBeGreaterThan(0);
    expect(s.players[0]!.speedBoostTicks).toBeGreaterThan(0);
  });
});
