/** The touch Laser button: during a run, while you hold a laser; a tap fires it, like key 2. */
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';
import { createTapButton, type TapButton } from './tapButton';

export type LaserButton = TapButton;

export const laserLabel = (): string => 'Laser';

/** How many lasers the button shows (1), or null when it is hidden: touch mode, a run, you in it, holding one. */
export function laserButtonCount(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): number | null {
  if (!touchOn || !state || state.phase !== 'playing' || state.paused || !me || !isActive(me) || me.lasers <= 0) return null;
  return me.lasers;
}

/** Builds the button in `stage`, above the Grenade button, sized with the game canvas like the lobby. */
export function createLaserButton(stage: HTMLElement, canvas: HTMLCanvasElement): LaserButton {
  return createTapButton(stage, canvas, 'laser', laserLabel);
}
