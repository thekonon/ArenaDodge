/** Draws the touch sticks faintly on a full-window canvas, so they also show in the bars beside the arena. */
import type { StickView } from '../input/touch';

export interface TouchOverlay {
  draw(sticks: { move: StickView | null; aim: StickView | null } | null): void;
}

export function createTouchOverlay(canvas: HTMLCanvasElement): TouchOverlay {
  const ctx = canvas.getContext('2d');
  let drawn = false;
  const fit = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    drawn = true; // force a clear on the next frame
  };
  window.addEventListener('resize', fit);
  fit();

  const stick = (s: StickView) => {
    if (!ctx) return;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.base.x, s.base.y, s.reach, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(s.knob.x, s.knob.y, s.reach * 0.4, 0, Math.PI * 2);
    ctx.fill();
  };

  return {
    draw(sticks) {
      if (!ctx) return;
      const any = sticks && (sticks.move || sticks.aim);
      if (!any && !drawn) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (sticks?.move) stick(sticks.move);
      if (sticks?.aim) stick(sticks.aim);
      drawn = !!any;
    },
  };
}
