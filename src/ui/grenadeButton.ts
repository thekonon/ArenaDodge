/** The touch Grenade button: during a run, while you hold grenades; a tap throws one, like key 1. */
import { ARENA_WIDTH } from '../game/constants';
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';

export interface GrenadeButton {
  /** Shows the button for this many grenades, or hides it (null). */
  show(count: number | null): void;
  /** True once after each tap: the next tick's input throws a grenade. */
  takeTap(): boolean;
}

export const grenadeLabel = (count: number): string => `Grenade ×${count}`;

/** How many grenades the button shows, or null when it is hidden: touch mode, a run, you in it, holding some. */
export function grenadeButtonCount(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): number | null {
  if (!touchOn || !state || state.phase !== 'playing' || !me || !isActive(me) || me.grenades <= 0) return null;
  return me.grenades;
}

/** Builds the button in `stage`, sized with the game canvas like the lobby (1em = 16 arena units). */
export function createGrenadeButton(stage: HTMLElement, canvas: HTMLCanvasElement): GrenadeButton {
  let tapped = false;
  let shown: number | null = null;
  const button = Object.assign(document.createElement('button'), { id: 'grenade', type: 'button', hidden: true });
  stage.append(button);
  // On press, not on click: a throw should not wait for the finger to lift.
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tapped = true;
  });

  const fit = () => {
    button.style.fontSize = `${(canvas.clientWidth / ARENA_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    show(count) {
      if (count === shown) return;
      shown = count;
      button.hidden = count === null;
      if (count !== null) button.textContent = grenadeLabel(count);
    },
    takeTap() {
      const t = tapped;
      tapped = false;
      return t;
    },
  };
}
