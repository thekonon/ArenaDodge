import {
  CANNON_ANGLE_STEP,
  LAYOUT_CENTER,
  LAYOUT_PICK_RADIUS,
  LAYOUT_RING_RADIUS,
} from './constants';
import type { GameState, InputState, Member, Vec } from './types';

/** Where a cannon's dot sits on the popup ring. The aim points up, angles go clockwise. */
export function cannonDotPosition(angleDeg: number): Vec {
  const a = (angleDeg * Math.PI) / 180;
  return { x: LAYOUT_CENTER.x + LAYOUT_RING_RADIUS * Math.sin(a), y: LAYOUT_CENTER.y - LAYOUT_RING_RADIUS * Math.cos(a) };
}

/** Angle of a point around the ring centre, clockwise from straight up, in [0, 360). */
export function angleAt(p: Vec): number {
  const deg = (Math.atan2(p.x - LAYOUT_CENTER.x, -(p.y - LAYOUT_CENTER.y)) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/** Rounds to the nearest 15°, never 0 (the main gun): just right of it is 15, just left is 345. */
export function snapCannonAngle(angleDeg: number): number {
  const snapped = (Math.round(angleDeg / CANNON_ANGLE_STEP) * CANNON_ANGLE_STEP) % 360;
  if (snapped !== 0) return snapped;
  return angleDeg < 180 ? CANNON_ANGLE_STEP : 360 - CANNON_ANGLE_STEP;
}

/** Index of the cannon dot under the cursor (nearest within the pick radius; lowest index on a tie), or null. */
export function cannonAt(cannons: readonly number[], p: Vec): number | null {
  let best: number | null = null;
  let bestDist = LAYOUT_PICK_RADIUS;
  cannons.forEach((angle, i) => {
    const dot = cannonDotPosition(angle);
    const d = Math.hypot(p.x - dot.x, p.y - dot.y);
    if (d <= bestDist && (best === null || d < bestDist)) {
      best = i;
      bestDist = d;
    }
  });
  return best;
}

/** Opens the player's popup if at least one cannon is owned. */
export function openLayout(state: GameState, m: Member = state.players[0]!): void {
  if (state.progress.cannons.length > 0) m.layoutOpen = true;
}

/** Closes the player's popup, ending any drag (and saving it if it moved anything). */
export function closeLayout(state: GameState, m: Member = state.players[0]!): void {
  endDrag(state, m);
  m.layoutOpen = false;
}

function endDrag(state: GameState, m: Member): void {
  if (m.dragCannon !== null && m.dragChanged) state.progressRevision++;
  m.dragCannon = null;
  m.dragChanged = false;
}

/**
 * Pointer handling while the popup is open: a press on a dot picks that cannon, holding drags it to
 * the cursor's snapped angle every tick, and releasing drops it (one save per drag that changed it).
 */
export function updateLayoutPointer(state: GameState, input: InputState, m: Member = state.players[0]!): void {
  const pressed = input.pointerDown && !m.pointerWasDown;
  if (pressed && input.aim) {
    m.dragCannon = cannonAt(state.progress.cannons, input.aim);
    m.dragChanged = false;
  }
  // The layout is shared: another member may have bought or moved cannons, so the index is checked.
  if (input.pointerDown && m.dragCannon !== null && m.dragCannon < state.progress.cannons.length && input.aim) {
    const angle = snapCannonAngle(angleAt(input.aim));
    const i = m.dragCannon;
    if (state.progress.cannons[i] !== angle) {
      state.progress.cannons = state.progress.cannons.map((a, j) => (j === i ? angle : a));
      m.dragChanged = true;
    }
  }
  if (!input.pointerDown) endDrag(state, m);
}
