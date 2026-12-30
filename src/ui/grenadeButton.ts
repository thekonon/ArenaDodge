/** The touch Grenade button: during a run, while you hold grenades; a tap throws one, like key 1. */
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';
import { createTapButton, type TapButton } from './tapButton';

export type GrenadeButton = TapButton;

export const grenadeLabel = (count: number): string => `Grenade ×${count}`;

/** How many grenades the button shows, or null when it is hidden: touch mode, a run, you in it, holding some. */
export function grenadeButtonCount(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): number | null {
  if (!touchOn || !state || state.phase !== 'playing' || state.paused || !me || !isActive(me) || me.grenades <= 0) return null;
  return me.grenades;
}

/** Builds the button in `stage`, sized with the game canvas like the lobby. */
export function createGrenadeButton(stage: HTMLElement, canvas: HTMLCanvasElement): GrenadeButton {
  return createTapButton(stage, canvas, 'grenade', grenadeLabel);
}
