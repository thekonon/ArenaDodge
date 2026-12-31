import { walkFactor } from '../adventure/carried';
import {
  DT,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  SPEED_BOOST_MULTIPLIER,
  SPEED_PER_LEVEL,
} from './constants';
import { areaAt } from './maps';
import { clamp } from './math';
import { blockers, distanceToRect, pushOutOfWalls } from './walls';
import { rankFactor } from './ranks';
import type { GameState, InputState, Member } from './types';

/**
 * Movement speed in units per second: 240 + 24 per Movement Speed level, ×1.5 while Speed Boost is
 * active, × the rank bonus. In an adventure 240, and faster only with the buffs found in it.
 */
export function currentPlayerSpeed(state: GameState, m: Member = state.players[0]!): number {
  if (state.game === 'adventure') return PLAYER_SPEED * walkFactor(m);
  const base = PLAYER_SPEED + SPEED_PER_LEVEL * state.progress.speedLevel;
  const boosted = m.speedBoostTicks > 0 ? base * SPEED_BOOST_MULTIPLIER : base;
  return m.rank > 0 ? boosted * rankFactor(m.rank) : boosted;
}

/**
 * Moves the character one tick: along the movement stick if it is pushed (speed × its strength, at
 * most full speed), otherwise along the held keys at full speed (diagonals normalised).
 */
export function movePlayer(state: GameState, input: InputState, p: Member = state.players[0]!): void {
  const stick = input.move;
  const stickLength = stick ? Math.hypot(stick.x, stick.y) : 0;
  let dx: number;
  let dy: number;
  let strength = 1;
  if (stick && stickLength > 0) {
    dx = stick.x;
    dy = stick.y;
    strength = Math.min(1, stickLength);
  } else {
    dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  }
  if (dx === 0 && dy === 0) return;

  const length = Math.hypot(dx, dy);
  const step = currentPlayerSpeed(state, p) * strength * DT;
  // Each axis is clamped on its own, so pushing into a wall still lets you slide along it.
  const area = areaAt(state, p);
  const from = { x: p.x, y: p.y };
  const inX = (x: number) => clamp(x, area.x + PLAYER_RADIUS, area.x + area.w - PLAYER_RADIUS);
  const inY = (y: number) => clamp(y, area.y + PLAYER_RADIUS, area.y + area.h - PLAYER_RADIUS);
  p.x = inX(p.x + (dx / length) * step);
  p.y = inY(p.y + (dy / length) * step);
  // Walls work the same way: only the part of the move into a wall is undone.
  const walls = blockers(state);
  pushOutOfWalls(walls, p, PLAYER_RADIUS);
  // Rooms may have gaps too narrow for a character: a push out of one side must not end in the other.
  if (state.game === 'adventure' && (p.x !== inX(p.x) || p.y !== inY(p.y) || walls.some((w) => distanceToRect(p, w) < PLAYER_RADIUS - 1e-6))) {
    p.x = from.x;
    p.y = from.y;
  }
}
