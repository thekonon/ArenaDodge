/** The Leave group button over the group shop, and its L key. */
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';
import { isTypingTarget } from '../input/keyboard';
import { viewer } from '../render/players';

/** Leaving is offered only in a group's shop, while your cannon layout and map popups are closed. */
export function canLeave(inGroup: boolean, view: Pick<GameState, 'phase' | 'players'> | null, you: number | undefined): boolean {
  if (!inGroup || !view || view.phase !== 'shop') return false;
  const me = viewer(view, you);
  return !me?.layoutOpen && !me?.mapMenuOpen;
}

export interface LeaveButton {
  setVisible(visible: boolean): void;
  /** The label: with its key, or without it in touch mode. */
  setLabel(label: string): void;
}

/** Builds the button in `stage`, sized with the game canvas like the lobby (1em = 16 arena units). */
export function createLeaveButton(stage: HTMLElement, canvas: HTMLCanvasElement, onLeave: () => void): LeaveButton {
  const button = Object.assign(document.createElement('button'), { id: 'leave-group', type: 'button', hidden: true });
  button.textContent = 'Leave group (L)';
  stage.append(button);

  const leave = () => {
    if (button.hidden) return;
    button.hidden = true;
    onLeave();
  };
  button.addEventListener('click', () => {
    button.blur();
    leave();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyL' && !e.repeat && !isTypingTarget(e.target)) leave();
  });

  const fit = () => {
    button.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    setVisible(visible) {
      button.hidden = !visible;
    },
    setLabel(label) {
      if (button.textContent !== label) button.textContent = label;
    },
  };
}
