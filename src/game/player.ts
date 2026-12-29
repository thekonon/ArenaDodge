import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  DT,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  SPEED_BOOST_MULTIPLIER,
  SPEED_PER_LEVEL,
} from './constants';
import { clamp } from './math';
import type { GameState, InputState, Member } from './types';

/** Movement speed in units per second: 240 + 24 per Movement Speed level, ×1.5 while Speed Boost is active. */
export function currentPlayerSpeed(state: GameState, m: Member = state.players[0]!): number {
  const base = PLAYER_SPEED + SPEED_PER_LEVEL * state.progress.speedLevel;
  return m.speedBoostTicks > 0 ? base * SPEED_BOOST_MULTIPLIER : base;
}

export function movePlayer(state: GameState, input: InputState, p: Member = state.players[0]!): void {
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0) return;

  const length = Math.hypot(dx, dy);
  const step = currentPlayerSpeed(state, p) * DT;
  // Each axis is clamped on its own, so pushing into a wall still lets you slide along it.
  p.x = clamp(p.x + (dx / length) * step, PLAYER_RADIUS, ARENA_WIDTH - PLAYER_RADIUS);
  p.y = clamp(p.y + (dy / length) * step, PLAYER_RADIUS, ARENA_HEIGHT - PLAYER_RADIUS);
}
