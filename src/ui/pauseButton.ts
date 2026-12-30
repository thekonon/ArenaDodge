/** The touch Pause button: during a run (solo or group, not while paused); a tap works like P. */
import type { GameState } from '../game/types';
import { createTapButton, type TapButton } from './tapButton';

export type PauseButton = TapButton;

/** 1 when the button is shown (touch mode, a run going on and not paused), otherwise null (hidden). */
export function pauseButtonShown(touchOn: boolean, state: Pick<GameState, 'phase' | 'paused'> | undefined): 1 | null {
  return touchOn && state?.phase === 'playing' && !state.paused ? 1 : null;
}

/** Builds the button in `stage`, near the top of the screen, sized with the game canvas like the lobby. */
export function createPauseButton(stage: HTMLElement, canvas: HTMLCanvasElement): PauseButton {
  return createTapButton(stage, canvas, 'pause', () => 'Pause');
}
