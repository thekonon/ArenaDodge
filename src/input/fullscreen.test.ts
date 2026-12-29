import { describe, expect, it, vi } from 'vitest';
import { enterFullscreen } from './fullscreen';

describe('enterFullscreen', () => {
  it('asks for fullscreen, then a landscape lock', async () => {
    const lock = vi.fn(() => Promise.resolve());
    const requestFullscreen = vi.fn(() => Promise.resolve());
    expect(enterFullscreen({ fullscreenElement: null, documentElement: { requestFullscreen } }, { orientation: { lock } })).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' });
    expect(lock).toHaveBeenCalledWith('landscape');
  });

  it('does nothing when already fullscreen or without the API', () => {
    const requestFullscreen = vi.fn(() => Promise.resolve());
    expect(enterFullscreen({ fullscreenElement: {} as Element, documentElement: { requestFullscreen } }, {})).toBe(false);
    expect(requestFullscreen).not.toHaveBeenCalled();
    expect(enterFullscreen({ fullscreenElement: null, documentElement: {} }, {})).toBe(false);
  });

  it('keeps playing when the browser refuses', async () => {
    const requestFullscreen = vi.fn(() => Promise.reject(new Error('denied')));
    expect(() => enterFullscreen({ fullscreenElement: null, documentElement: { requestFullscreen } }, {})).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
  });
});
