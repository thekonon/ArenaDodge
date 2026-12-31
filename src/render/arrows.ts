import { sameRoom } from '../adventure/adventure';
import { bossNear } from '../adventure/enemies';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import { cameraOf, inView, viewFocus, viewOf } from '../game/maps';
import { activePlayers } from '../game/members';
import type { GameState, Vec } from '../game/types';
import { slotColor, viewer } from './players';

/** How far inside the screen edge an off-screen arrow sits, in arena units. */
export const ARROW_INSET = 14;
/** The boss's arrow colour: the boss violet. */
export const BOSS_ARROW_COLOR = '#8f4dff';

/** An arrow at a screen position, pointing along `angle` (radians, 0 = right, y down). */
export interface Arrow {
  x: number;
  y: number;
  angle: number;
  color: string;
}

/**
 * Arrows toward each active teammate and the boss outside the view of the player in slot `you`:
 * each sits ARROW_INSET inside the screen edge, where the line from the screen centre to the target
 * crosses that inset edge, and points at the target. In an adventure only for what is in the same
 * room: teammates, dead ones too, and the boss once it is awake. None on a one-screen map (all is in view).
 */
export function offscreenArrows(state: GameState, you?: number): Arrow[] {
  const me = viewer(state, you);
  if (!me) return [];
  const focus = viewFocus(state, me);
  const view = viewOf(state, me);
  const camera = cameraOf(state, me);
  const adventure = state.game === 'adventure';
  const targets: { at: Vec; color: string }[] = (adventure ? state.players : activePlayers(state))
    .filter((m) => m !== focus && sameRoom(state, m, focus))
    .map((m) => ({ at: m, color: slotColor(m.slot) }));
  const boss = bossNear(state, focus);
  if (boss && (!adventure || boss.awake)) targets.push({ at: boss, color: BOSS_ARROW_COLOR });
  const cx = SCREEN_WIDTH / 2;
  const cy = SCREEN_HEIGHT / 2;
  const hx = cx - ARROW_INSET;
  const hy = cy - ARROW_INSET;
  const arrows: Arrow[] = [];
  for (const { at, color } of targets) {
    if (inView(view, at)) continue;
    const dx = at.x - camera.x - cx;
    const dy = at.y - camera.y - cy;
    const k = Math.min(dx === 0 ? Infinity : hx / Math.abs(dx), dy === 0 ? Infinity : hy / Math.abs(dy));
    arrows.push({ x: cx + dx * k, y: cy + dy * k, angle: Math.atan2(dy, dx), color });
  }
  return arrows;
}
