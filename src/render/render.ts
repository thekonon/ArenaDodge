import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BULLET_RADIUS,
  ENEMY_RADIUS,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
} from '../game/constants';
import { isWaveWarning, secondsUntilNextWave } from '../game/hud';
import type { GameState } from '../game/types';

const COLORS = {
  arena: '#141824',
  grid: '#1c2232',
  border: '#3a4560',
  player: '#5ad1ff',
  shield: '#7cff9b',
  enemy: '#ff5a6a',
  pickup: '#7cff9b',
  bullet: '#ffe66d',
  aim: 'rgba(90, 209, 255, 0.45)',
  warning: '#ffb347',
  text: '#e8ecf4',
  dim: '#8a94a8',
  overlay: 'rgba(8, 10, 16, 0.72)',
};
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export interface Renderer {
  draw(state: GameState): void;
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const maybeCtx = canvas.getContext('2d');
  if (!maybeCtx) throw new Error('Canvas 2D not supported');
  const ctx: CanvasRenderingContext2D = maybeCtx;
  let scale = 1;

  /** Fit the fixed 960×640 arena to the window, keeping the aspect ratio, sharp on high-DPI screens. */
  const resize = () => {
    const fit = Math.min(window.innerWidth / ARENA_WIDTH, window.innerHeight / ARENA_HEIGHT) * 0.96;
    const cssWidth = Math.floor(ARENA_WIDTH * fit);
    const cssHeight = Math.floor(ARENA_HEIGHT * fit);
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    scale = (cssWidth / ARENA_WIDTH) * dpr;
  };
  window.addEventListener('resize', resize);
  resize();

  const circle = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };

  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') => {
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  };

  const drawArena = () => {
    ctx.fillStyle = COLORS.arena;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < ARENA_WIDTH; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
    }
    for (let y = 40; y < ARENA_HEIGHT; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_WIDTH, y);
    }
    ctx.stroke();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, ARENA_WIDTH - 4, ARENA_HEIGHT - 4);
  };

  const drawWorld = (state: GameState) => {
    const { pickup, player } = state;

    if (pickup) {
      const pulse = 1 + 0.15 * Math.sin(pickup.ageTicks / 6);
      ctx.save();
      ctx.translate(pickup.x, pickup.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = COLORS.pickup;
      const s = PICKUP_RADIUS * pulse * 1.4;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
      ctx.strokeStyle = COLORS.pickup;
      ctx.lineWidth = 2;
      circle(pickup.x, pickup.y, PICKUP_RADIUS * 1.6 * pulse);
      ctx.stroke();
    }

    ctx.fillStyle = COLORS.bullet;
    for (const b of state.bullets) {
      circle(b.x, b.y, BULLET_RADIUS);
      ctx.fill();
    }

    ctx.fillStyle = COLORS.enemy;
    for (const e of state.enemies) {
      circle(e.x, e.y, ENEMY_RADIUS);
      ctx.fill();
    }

    // Aim line: shows where shots will go even when the cursor is far away.
    ctx.strokeStyle = COLORS.aim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x + state.aimDir.x * (PLAYER_RADIUS + 4), player.y + state.aimDir.y * (PLAYER_RADIUS + 4));
    ctx.lineTo(player.x + state.aimDir.x * (PLAYER_RADIUS + 34), player.y + state.aimDir.y * (PLAYER_RADIUS + 34));
    ctx.stroke();

    const flicker = player.invulnerableTicks > 0 && Math.floor(player.invulnerableTicks / 4) % 2 === 0;
    ctx.globalAlpha = flicker ? 0.35 : 1;
    ctx.fillStyle = COLORS.player;
    circle(player.x, player.y, PLAYER_RADIUS);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (player.shielded) {
      ctx.strokeStyle = COLORS.shield;
      ctx.lineWidth = 3;
      circle(player.x, player.y, PLAYER_RADIUS + 6);
      ctx.stroke();
    }
  };

  const drawHud = (state: GameState) => {
    text(`Score ${state.score}`, 20, 24, 20, COLORS.text, 'left');
    text(`Wave ${state.wave}`, ARENA_WIDTH / 2, 24, 20, COLORS.text);
    text(
      `Next wave in ${secondsUntilNextWave(state)}s`,
      ARENA_WIDTH / 2,
      48,
      16,
      isWaveWarning(state) ? COLORS.warning : COLORS.dim,
    );
    text(
      state.player.shielded ? 'Shield ●' : 'Shield ○',
      ARENA_WIDTH - 20,
      24,
      20,
      state.player.shielded ? COLORS.shield : COLORS.dim,
      'right',
    );
  };

  const drawOverlay = (lines: [string, number, string][]) => {
    ctx.fillStyle = COLORS.overlay;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    let y = ARENA_HEIGHT / 2 - 80;
    for (const [s, size, color] of lines) {
      text(s, ARENA_WIDTH / 2, y, size, color);
      y += size * 1.6;
    }
  };

  return {
    draw(state) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawArena();
      if (state.phase === 'start') {
        drawOverlay([
          ['ARENA DODGE', 56, COLORS.text],
          ['Dodge the waves. Grab shields.', 20, COLORS.dim],
          ['Press Space to start', 24, COLORS.player],
          ['Move: WASD or arrow keys  ·  Aim: mouse  ·  Shoot: hold Space', 16, COLORS.dim],
        ]);
        return;
      }
      drawWorld(state);
      if (state.phase === 'playing') {
        drawHud(state);
      } else {
        drawOverlay([
          ['GAME OVER', 56, COLORS.enemy],
          [`Score ${state.score}  ·  Wave ${state.wave}`, 26, COLORS.text],
          ['Press Space to restart', 24, COLORS.player],
        ]);
      }
    },
  };
}
