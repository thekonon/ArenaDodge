import { countOf, walkFactor } from '../adventure/carried';
import { updateDash } from '../adventure/frostPowers';
import { glideTowards, groundAt, holesIn, rememberSpeed, SNOW_FACTOR } from '../adventure/ground';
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
 * most full speed), otherwise along the held keys at full speed (diagonals normalised). In an adventure
 * the ground changes how they walk.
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
  const inAdventure = state.game === 'adventure';
  const stands = dx === 0 && dy === 0;
  if (inAdventure && updateDash(state, input, p, stands ? null : { x: dx, y: dy })) return;
  const ground = inAdventure ? groundAt(state, p) : null;
  // Only ice carries them on.
  if (stands && !(ground === 'ice' && p.glide)) {
    p.glide = null;
    return;
  }

  const length = stands ? 1 : Math.hypot(dx, dy);
  const speed = currentPlayerSpeed(state, p) * strength * (ground === 'snow' && countOf(p, 'snowshoes') === 0 ? SNOW_FACTOR : 1);
  const step = speed * DT;
  const glide = ground === 'ice' ? glideTowards(p.glide, { x: (dx / length) * speed, y: (dy / length) * speed }) : null;
  // Each axis is clamped on its own, so pushing into a wall still lets you slide along it.
  const area = areaAt(state, p);
  const from = { x: p.x, y: p.y };
  const inX = (x: number) => clamp(x, area.x + PLAYER_RADIUS, area.x + area.w - PLAYER_RADIUS);
  const inY = (y: number) => clamp(y, area.y + PLAYER_RADIUS, area.y + area.h - PLAYER_RADIUS);
  const to = glide ? { x: p.x + glide.x * DT, y: p.y + glide.y * DT } : { x: p.x + (dx / length) * step, y: p.y + (dy / length) * step };
  p.x = inX(to.x);
  p.y = inY(to.y);
  // Walls work the same way: only the part of the move into a wall is undone.
  const walls = inAdventure && state.cracks.length > 0 ? [...blockers(state), ...holesIn(state)] : blockers(state);
  pushOutOfWalls(walls, p, PLAYER_RADIUS);
  // Rooms may have gaps too narrow for a character: a push out of one side must not end in the other.
  if (inAdventure && (p.x !== inX(p.x) || p.y !== inY(p.y) || walls.some((w) => distanceToRect(p, w) < PLAYER_RADIUS - 1e-6))) {
    p.x = from.x;
    p.y = from.y;
  }
  if (!inAdventure) return;
  // What a wall took of the movement is gone, and being pushed out of one never makes anyone faster.
  const moved = { x: (p.x - from.x) / DT, y: (p.y - from.y) / DT };
  const wanted = glide ? Math.hypot(glide.x, glide.y) : speed;
  const share = Math.min(1, wanted / (Math.hypot(moved.x, moved.y) || 1));
  rememberSpeed(p, glide && p.x === to.x && p.y === to.y ? glide : { x: moved.x * share, y: moved.y * share });
}
