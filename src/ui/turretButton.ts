/** The touch Turret button: during a run, while you hold turrets; a tap places one ahead along your aim. */
import { isActive } from '../game/members';
import { heldTurrets } from '../game/shop';
import type { GameState, Member } from '../game/types';
import { createTapButton, type TapButton } from './tapButton';

export type TurretButton = TapButton;

export const turretLabel = (count: number): string => `Turret ×${count}`;

/** How many turrets the button shows, or null when it is hidden: touch mode, a run (not paused), you in it, holding some. */
export function turretButtonCount(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): number | null {
  if (!touchOn || !state || state.phase !== 'playing' || state.paused || !me || !isActive(me)) return null;
  const held = heldTurrets(state, me);
  return held > 0 ? held : null;
}

/** Builds the button in `stage`, above the Laser button, sized with the game canvas like the lobby. */
export function createTurretButton(stage: HTMLElement, canvas: HTMLCanvasElement): TurretButton {
  return createTapButton(stage, canvas, 'turret', turretLabel);
}
