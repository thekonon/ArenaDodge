import { cameraOf } from '../game/maps';
import type { GameState, Vec } from '../game/types';
import { viewer } from './players';
import { UNITS_PER_PIXEL } from './sprites';

/**
 * The camera the screen is drawn with, for the player in slot `you`: the game's camera rounded to
 * whole game pixels, so the pixel art stays crisp and the UI canvas lines up with the world exactly.
 */
export function screenCamera(state: GameState, you?: number): Vec {
  const me = viewer(state, you);
  if (!me) return { x: 0, y: 0 };
  const c = cameraOf(state, me);
  return { x: Math.round(c.x / UNITS_PER_PIXEL) * UNITS_PER_PIXEL, y: Math.round(c.y / UNITS_PER_PIXEL) * UNITS_PER_PIXEL };
}
