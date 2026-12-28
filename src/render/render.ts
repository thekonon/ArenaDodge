import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BULLET_RADIUS,
  SHOP_INPUT_GUARD_TICKS,
  UPGRADE_MAX_LEVEL,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
} from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { activeBoosts, isWaveWarning, secondsUntilNextWave } from '../game/hud';
import { fireRateAtLevel, speedAtLevel, upgradeCost } from '../game/shop';
import type { EnemyTier, GameState, Pickup, PickupKind } from '../game/types';

const COLORS = {
  arena: '#141824',
  grid: '#1c2232',
  border: '#3a4560',
  player: '#5ad1ff',
  shield: '#7cff9b',
  enemy: '#ff5a6a',
  rapidFire: '#ff9f43',
  speed: '#c38bff',
  bullet: '#ffe66d',
  aim: 'rgba(90, 209, 255, 0.45)',
  warning: '#ffb347',
  text: '#e8ecf4',
  dim: '#8a94a8',
  overlay: 'rgba(8, 10, 16, 0.72)',
};
/** Yellow is deeper than the bullets and green darker than the Shield pickup, so they don't get confused. */
const ENEMY_COLORS: Record<EnemyTier, string> = {
  1: '#ff5a6a',
  2: '#ffc93c',
  3: '#2fbf71',
  4: '#f2f4f8',
};
const PICKUP_COLORS: Record<PickupKind, string> = {
  shield: '#7cff9b',
  rapidFire: '#ff9f43',
  speed: '#c38bff',
};
const BOOST_LABELS = { rapidFire: 'Rapid Fire', speed: 'Speed' } as const;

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

  /** Each kind keeps the pulsing ring, with its own colour and shape. */
  const drawPickup = (pickup: Pickup) => {
    const pulse = 1 + 0.15 * Math.sin(pickup.ageTicks / 6);
    const color = PICKUP_COLORS[pickup.kind];
    const r = PICKUP_RADIUS * pulse;
    ctx.save();
    ctx.translate(pickup.x, pickup.y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (pickup.kind === 'shield') {
      ctx.rotate(Math.PI / 4);
      const s = r * 1.4;
      ctx.fillRect(-s / 2, -s / 2, s, s);
    } else if (pickup.kind === 'rapidFire') {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, r * 0.7);
      ctx.lineTo(-r * 0.9, r * 0.7);
      ctx.closePath();
      ctx.fill();
    } else {
      circle(0, 0, r * 0.8);
      ctx.fill();
      ctx.strokeStyle = COLORS.arena;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.45);
      ctx.lineTo(r * 0.15, 0);
      ctx.lineTo(-r * 0.35, r * 0.45);
      ctx.moveTo(r * 0.05, -r * 0.45);
      ctx.lineTo(r * 0.55, 0);
      ctx.lineTo(r * 0.05, r * 0.45);
      ctx.stroke();
      ctx.strokeStyle = color;
    }
    ctx.lineWidth = 2;
    circle(0, 0, PICKUP_RADIUS * 1.6 * pulse);
    ctx.stroke();
    ctx.restore();
  };

  const drawWorld = (state: GameState) => {
    const { pickup, player } = state;

    if (pickup) drawPickup(pickup);

    ctx.fillStyle = COLORS.bullet;
    for (const b of state.bullets) {
      circle(b.x, b.y, BULLET_RADIUS);
      ctx.fill();
    }

    // Highest tier first, so a small enemy overlapping a big one stays visible.
    const byTier = [...state.enemies].sort((a, b) => b.tier - a.tier);
    for (const e of byTier) {
      ctx.fillStyle = ENEMY_COLORS[e.tier];
      circle(e.x, e.y, enemyRadius(e.tier));
      ctx.fill();
    }

    // Aim line: shows where shots will go even when the cursor is far away.
    ctx.strokeStyle = COLORS.aim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x + state.aimDir.x * (PLAYER_RADIUS + 4), player.y + state.aimDir.y * (PLAYER_RADIUS + 4));
    ctx.lineTo(player.x + state.aimDir.x * (PLAYER_RADIUS + 34), player.y + state.aimDir.y * (PLAYER_RADIUS + 34));
    ctx.stroke();

    if (player.speedBoostTicks > 0) {
      ctx.strokeStyle = COLORS.speed;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      circle(player.x, player.y, PLAYER_RADIUS + 11);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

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
    let y = 48;
    for (const boost of activeBoosts(state)) {
      text(`${BOOST_LABELS[boost.kind]} ${boost.seconds}s`, ARENA_WIDTH - 20, y, 16, PICKUP_COLORS[boost.kind], 'right');
      y += 22;
    }
  };

  const drawShop = (state: GameState) => {
    const { progress } = state;
    ctx.fillStyle = COLORS.overlay;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    const cx = ARENA_WIDTH / 2;

    text('RUN OVER', cx, 118, 48, COLORS.enemy);
    text(`Score ${state.score}  ·  Wave ${state.wave}`, cx, 178, 24, COLORS.text);
    text(`+${state.lastRunCoins} coins  ·  Wallet ${progress.coins.toLocaleString('en-US')} coins`, cx, 214, 20, COLORS.warning);

    const rows: [string, string, number, (lv: number) => string][] = [
      ['1', 'Movement Speed', progress.speedLevel, (lv) => `${speedAtLevel(lv)}`],
      ['2', 'Attack Speed', progress.fireLevel, (lv) => `${fireRateAtLevel(lv).toFixed(1)}/s`],
    ];
    let y = 290;
    for (const [key, name, level, effect] of rows) {
      const cost = upgradeCost(level);
      const maxed = cost === null;
      const affordable = !maxed && progress.coins >= cost;
      text(`[${key}]`, 150, y, 22, COLORS.player, 'left');
      text(name, 210, y, 22, COLORS.text, 'left');
      text(`Lv ${level}/${UPGRADE_MAX_LEVEL}`, 470, y, 20, COLORS.dim, 'left');
      text(maxed ? effect(level) : `${effect(level)} -> ${effect(level + 1)}`, 570, y, 20, COLORS.text, 'left');
      text(maxed ? 'MAX' : `${cost} coins`, 810, y, 20, maxed ? COLORS.shield : affordable ? COLORS.warning : COLORS.dim, 'right');
      y += 52;
    }

    const ready = state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
    text('Press Space to start next run', cx, 470, 24, ready ? COLORS.player : COLORS.dim);
    text(
      state.resetArmed ? 'Press R again to confirm reset' : 'R: reset progress',
      cx,
      520,
      16,
      state.resetArmed ? COLORS.enemy : COLORS.dim,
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
        drawShop(state);
      }
    },
  };
}
