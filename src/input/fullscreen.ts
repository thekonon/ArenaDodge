/**
 * Asks for fullscreen and a landscape lock, from inside a tap or click (browsers allow it only then).
 * Does nothing when already fullscreen, and quietly keeps playing in the page when the browser refuses
 * or has no fullscreen for pages (iPhone Safari: the home-screen manifest covers that).
 */
interface FullscreenDoc {
  fullscreenElement: Element | null;
  documentElement: { requestFullscreen?: (options?: FullscreenOptions) => Promise<void> };
}
interface LockableScreen {
  orientation?: { lock?: (orientation: string) => Promise<void> };
}

export function enterFullscreen(doc: FullscreenDoc = document, scr: LockableScreen = screen as unknown as LockableScreen): boolean {
  const request = doc.documentElement.requestFullscreen;
  if (doc.fullscreenElement || typeof request !== 'function') return false;
  request
    .call(doc.documentElement, { navigationUI: 'hide' })
    .then(() => scr.orientation?.lock?.('landscape'))
    .catch(() => {});
  return true;
}
