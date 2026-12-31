/** The touch auto-fire toggle on the start screen, in the shop, and with an adventure's menu or end. */
import { SCREEN_WIDTH } from '../game/constants';

export interface AutoFireButton {
  /** `belowHearts` moves it down, clear of an adventure's hearts at the top right. */
  setVisible(visible: boolean, belowHearts?: boolean): void;
  readonly on: boolean;
}

export const autoFireLabel = (on: boolean): string => (on ? 'Auto-fire: on' : 'Auto-fire: off');

/** Builds the button in `stage`, sized with the game canvas like the lobby (1em = 16 arena units). */
export function createAutoFireButton(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  initial: boolean,
  onChange: (on: boolean) => void,
): AutoFireButton {
  let on = initial;
  const button = Object.assign(document.createElement('button'), { id: 'auto-fire', type: 'button', hidden: true });
  const show = () => {
    button.textContent = autoFireLabel(on);
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
  };
  show();
  stage.append(button);
  button.addEventListener('click', () => {
    button.blur();
    on = !on;
    show();
    onChange(on);
  });

  const fit = () => {
    button.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    setVisible(visible, belowHearts = false) {
      button.hidden = !visible;
      button.classList.toggle('below-hearts', belowHearts);
    },
    get on() {
      return on;
    },
  };
}
