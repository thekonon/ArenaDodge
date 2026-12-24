import { ARENA_HEIGHT, ARENA_WIDTH } from '../game/constants';
import type { Vec } from '../game/types';

export interface Mouse {
  /** Last cursor position over the game in arena units, or null if it has never been over it. */
  aim(): Vec | null;
  dispose(): void;
}

/** Tracks the cursor over the canvas, converting page pixels to arena units. */
export function createMouse(canvas: HTMLCanvasElement): Mouse {
  let last: Vec | null = null;

  const onMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    // Only positions over the game count, so leaving the canvas keeps the last aim.
    if (px < 0 || py < 0 || px > rect.width || py > rect.height) return;
    last = { x: (px / rect.width) * ARENA_WIDTH, y: (py / rect.height) * ARENA_HEIGHT };
  };

  window.addEventListener('pointermove', onMove);
  canvas.style.cursor = 'crosshair';

  return {
    aim: () => last,
    dispose() {
      window.removeEventListener('pointermove', onMove);
    },
  };
}
