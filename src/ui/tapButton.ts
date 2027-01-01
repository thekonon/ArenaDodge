/** A touch button shown during a run while you hold something to use, such as grenades or the laser. */
import { SCREEN_WIDTH } from '../game/constants';

export interface TapButton {
  /** Shows the button for this many held (or with this text), or hides it (null). */
  show(count: number | string | null): void;
  /** True once after each tap: the next tick's input uses one. */
  takeTap(): boolean;
}

/**
 * Builds the button `#id` in `stage`, sized with the game canvas like the lobby (1em = 16 arena
 * units), labelled by `label(count)`.
 */
export function createTapButton(stage: HTMLElement, canvas: HTMLCanvasElement, id: string, label: (count: number) => string): TapButton {
  let tapped = false;
  let shown: number | string | null = null;
  const button = Object.assign(document.createElement('button'), { id, type: 'button', hidden: true });
  stage.append(button);
  // What opened under the finger must not get the click that a browser sends when it lifts: in the shop that would buy something.
  button.addEventListener('touchend', (e) => e.preventDefault());
  // On press, not on click: using it should not wait for the finger to lift.
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tapped = true;
  });

  const fit = () => {
    button.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    show(count) {
      if (count === shown) return;
      shown = count;
      button.hidden = count === null;
      if (count !== null) button.textContent = typeof count === 'string' ? count : label(count);
    },
    takeTap() {
      const t = tapped;
      tapped = false;
      return t;
    },
  };
}
