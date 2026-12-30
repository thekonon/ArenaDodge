/** The touch Rotate and Cancel buttons, shown while you place a wall over the paused run. */
import type { GameState, Member } from '../game/types';
import { createTapButton, type TapButton } from './tapButton';

/** 1 when the wall buttons are shown (touch mode, the run paused, you placing a wall), otherwise null. */
export function wallButtonsShown(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): 1 | null {
  return touchOn && state?.phase === 'playing' && state.paused && me?.placing === 'wall' ? 1 : null;
}

/** Builds both buttons in `stage`, at the bottom centre, sized with the game canvas like the lobby. */
export function createWallButtons(stage: HTMLElement, canvas: HTMLCanvasElement): { rotate: TapButton; cancel: TapButton } {
  return {
    rotate: createTapButton(stage, canvas, 'rotate-wall', () => 'Rotate'),
    cancel: createTapButton(stage, canvas, 'cancel-wall', () => 'Cancel'),
  };
}
