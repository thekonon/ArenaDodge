/** The frozen kingdom's power-ups: Dash, and what Ricochet and Frost rounds add to a player's bullets. */
import { DT, PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { areaAt } from '../game/maps';
import { clamp } from '../game/math';
import type { Bullet, GameState, InputState, Member, Vec } from '../game/types';
import { blockers, distanceToRect, pushOutOfWalls } from '../game/walls';
import { countOf } from './carried';
import { holesIn } from './ground';

/** 200 units in 0.2 seconds. */
export const DASH_TICKS = TICKS_PER_SECOND / 5;
const DASH_SPEED = 1000;
export const DASH_EVERY_TICKS = 4 * TICKS_PER_SECOND;
/** Moves per tick: each shorter than a player's radius, so that nobody gets through a wall. */
const PARTS = 2;
/** A hit counts this down by one before it looks at it. */
const SAFE_TICKS = 2;

/** One tick of the member's dash. Returns whether they are in one: then they don't walk. */
export function updateDash(state: GameState, input: InputState, m: Member, steered: Vec | null): boolean {
  if (m.dashWait > 0) m.dashWait--;
  if (!m.dash && input.dash && m.dashWait <= 0 && countOf(m, 'dash') > 0) {
    const dir = steered ?? m.aimDir;
    const length = Math.hypot(dir.x, dir.y) || 1;
    m.dash = { x: dir.x / length, y: dir.y / length, ticks: DASH_TICKS };
    m.dashWait = DASH_EVERY_TICKS;
  }
  const { dash } = m;
  if (!dash) return false;
  const area = areaAt(state, m);
  const walls = [...blockers(state), ...holesIn(state)];
  const inX = (x: number) => clamp(x, area.x + PLAYER_RADIUS, area.x + area.w - PLAYER_RADIUS);
  const inY = (y: number) => clamp(y, area.y + PLAYER_RADIUS, area.y + area.h - PLAYER_RADIUS);
  for (let i = 0; i < PARTS; i++) {
    const from = { x: m.x, y: m.y };
    m.x = inX(m.x + (dash.x * DASH_SPEED * DT) / PARTS);
    m.y = inY(m.y + (dash.y * DASH_SPEED * DT) / PARTS);
    pushOutOfWalls(walls, m, PLAYER_RADIUS);
    // As when walking: a push out of one wall must not end in another.
    if (m.x !== inX(m.x) || m.y !== inY(m.y) || walls.some((w) => distanceToRect(m, w) < PLAYER_RADIUS - 1e-6)) Object.assign(m, from);
  }
  m.invulnerableTicks = Math.max(m.invulnerableTicks, SAFE_TICKS);
  // Also on ice nothing carries them on.
  m.glide = null;
  m.dash = dash.ticks > 1 ? { ...dash, ticks: dash.ticks - 1 } : null;
  return true;
}

/** What the member's powers add to each of their bullets. */
export const bulletPowers = (m: Member): Pick<Bullet, 'bounces' | 'frost'> => ({
  ...(countOf(m, 'ricochet') > 0 ? { bounces: 1 } : {}),
  ...(countOf(m, 'frost-rounds') > 0 ? { frost: true } : {}),
});
