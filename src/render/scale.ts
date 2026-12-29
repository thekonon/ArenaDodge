/** The game's drawing size in pixels: one pixel per 2×2 arena units. */
export const VIEW_WIDTH = 480;
export const VIEW_HEIGHT = 320;

/**
 * How much the 480×320 canvas is enlarged to fit a window: the largest whole number that fits,
 * so every game pixel is an even block, or the exact fit when even 1× does not fit. With `exact`
 * (touch mode) always the exact fit, so a phone screen is filled.
 */
export function fitZoom(windowWidth: number, windowHeight: number, exact = false): number {
  const fit = Math.min(windowWidth / VIEW_WIDTH, windowHeight / VIEW_HEIGHT);
  return fit >= 1 && !exact ? Math.floor(fit) : fit;
}
