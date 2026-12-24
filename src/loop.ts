import { DT } from './game/constants';

/** Longest real time one frame may contribute, so a stall can't cause a burst of catch-up steps. */
const MAX_FRAME_SECONDS = 0.25;

/**
 * Fixed-timestep loop: runs `update` once per 1/60 s of real time and `render` once per frame.
 * Pauses while the tab is hidden and resets its clock on return, so the game never jumps ahead.
 */
export function startLoop(update: () => void, render: () => void): void {
  let last: number | null = null;
  let accumulator = 0;
  let frameId = 0;

  const frame = (now: number) => {
    if (last === null) last = now;
    accumulator += Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
    last = now;
    while (accumulator >= DT) {
      update();
      accumulator -= DT;
    }
    render();
    frameId = requestAnimationFrame(frame);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frameId);
    } else {
      last = null;
      accumulator = 0;
      frameId = requestAnimationFrame(frame);
    }
  });

  frameId = requestAnimationFrame(frame);
}
