import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import type { Vec } from '../game/types';

export interface Mouse {
  /** Last cursor position over the game in arena units, or null if it has never been over it. */
  aim(): Vec | null;
  /** Whether the primary button is held (pressed on the game, not yet released anywhere). */
  isDown(): boolean;
  dispose(): void;
}

/** Tracks the cursor over the canvas, converting page pixels to arena units. */
export function createMouse(canvas: HTMLCanvasElement): Mouse {
  let last: Vec | null = null;
  let down = false;

  // Fingers belong to the touch controls (sticks and taps), never to the mouse aim or drag.
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    // Only positions over the game count, so leaving the canvas keeps the last aim.
    if (px < 0 || py < 0 || px > rect.width || py > rect.height) return;
    last = { x: (px / rect.width) * SCREEN_WIDTH, y: (py / rect.height) * SCREEN_HEIGHT };
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    onMove(e); // a click without a prior move still knows where it is
    down = true;
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || (e.type === 'pointerup' && e.button !== 0)) return;
    down = false;
  };

  window.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  // Released anywhere, even outside the game, ends a drag.
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  canvas.style.cursor = 'crosshair';

  return {
    aim: () => last,
    isDown: () => down,
    dispose() {
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    },
  };
}
