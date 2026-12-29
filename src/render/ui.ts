import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CANNON_EVERY_SHOTS_BY_LEVEL,
  CANNON_MAX,
  CANNON_SPEED_MAX_LEVEL,
  LAYOUT_CENTER,
  LAYOUT_DOT_RADIUS,
  LAYOUT_RING_RADIUS,
  PIERCE_EVERY_SHOTS,
  PIERCE_MAX_LEVEL,
  PLAYER_RADIUS,
  SHOP_INPUT_GUARD_TICKS,
  UPGRADE_MAX_LEVEL,
} from '../game/constants';
import { activeBoosts, bossHealth, isWaveWarning, secondsUntilNextWave } from '../game/hud';
import { cannonDotPosition } from '../game/layout';
import { fireRateAtLevel, speedAtLevel, upgradeCost, type Upgrade } from '../game/shop';
import type { GameState, PickupKind } from '../game/types';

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
  sideAim: 'rgba(90, 209, 255, 0.2)',
  piercing: '#ff6bd6',
  warning: '#ffb347',
  text: '#e8ecf4',
  dim: '#8a94a8',
  overlay: 'rgba(8, 10, 16, 0.72)',
  /** Deeper violet than the Speed Boost, so the two don't get confused. */
  boss: '#8f4dff',
  bossShot: '#ff8c1a',
  bossBarBack: 'rgba(143, 77, 255, 0.25)',
};
const PICKUP_COLORS: Record<PickupKind, string> = {
  shield: '#7cff9b',
  rapidFire: '#ff9f43',
  speed: '#c38bff',
};
const BOOST_LABELS = { rapidFire: 'Rapid Fire', speed: 'Speed' } as const;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * The HUD, start screen, shop and cannon layout popup, drawn with Canvas 2D on a transparent canvas over
 * the pixelated game, at the window's full resolution. This is the original UI code, unchanged, so text
 * stays sharp and every screen looks as before.
 */
export interface Ui {
  /** Matches the UI canvas to the game canvas's CSS size, sharp on high-DPI screens. */
  resize(cssWidth: number, cssHeight: number): void;
  draw(state: GameState): void;
}

export function createUi(canvas: HTMLCanvasElement): Ui {
  const maybeCtx = canvas.getContext('2d');
  if (!maybeCtx) throw new Error('Canvas 2D not supported');
  const ctx: CanvasRenderingContext2D = maybeCtx;
  let scale = 1;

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

  /** A health bar: a faint full-width back with the filled share in boss violet. */
  const drawBar = (x: number, y: number, w: number, h: number, share: number) => {
    ctx.fillStyle = COLORS.bossBarBack;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COLORS.boss;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, share)), h);
  };

  const drawHud = (state: GameState) => {
    text(`Score ${state.score}`, 20, 24, 20, COLORS.text, 'left');
    text(`Wave ${state.wave}`, ARENA_WIDTH / 2, 24, 20, COLORS.text);
    const boss = bossHealth(state);
    if (boss) {
      // While a boss is alive the wave timer stands still, so its health bar takes the countdown's place.
      drawBar(ARENA_WIDTH / 2 - 120, 42, 240, 16, boss.hp / boss.max);
      text(`BOSS ${boss.hp}/${boss.max}`, ARENA_WIDTH / 2, 50, 13, COLORS.text);
    } else {
      text(
        `Next wave in ${secondsUntilNextWave(state)}s`,
        ARENA_WIDTH / 2,
        48,
        16,
        isWaveWarning(state) ? COLORS.warning : COLORS.dim,
      );
    }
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

    const everyText = (every: number) =>
      every === 0 ? 'off' : every === 1 ? 'every shot' : `every ${every}${every === 2 ? 'nd' : every === 3 ? 'rd' : 'th'}`;
    const pierceEffect = (lv: number) => everyText(PIERCE_EVERY_SHOTS[lv as 0 | 1 | 2 | 3]);
    const cannonSpeedEffect = (lv: number) => everyText(CANNON_EVERY_SHOTS_BY_LEVEL[lv as 0 | 1 | 2 | 3 | 4]);
    const rows: [string, Upgrade, string, number, number, (lv: number) => string][] = [
      ['1', 'speed', 'Movement Speed', progress.speedLevel, UPGRADE_MAX_LEVEL, (lv) => `${speedAtLevel(lv)}`],
      ['2', 'fire', 'Attack Speed', progress.fireLevel, UPGRADE_MAX_LEVEL, (lv) => `${fireRateAtLevel(lv).toFixed(1)}/s`],
      ['3', 'pierce', 'Piercing', progress.pierceLevel, PIERCE_MAX_LEVEL, pierceEffect],
    ];
    const priceText = (cost: number | null, doneLabel: string, y: number) => {
      const affordable = cost !== null && progress.coins >= cost;
      text(cost === null ? doneLabel : `${cost} coins`, 850, y, 20, cost === null ? COLORS.shield : affordable ? COLORS.warning : COLORS.dim, 'right');
    };
    const levelRow = ([key, upgrade, name, level, max, effect]: (typeof rows)[number], y: number) => {
      const cost = upgradeCost(progress, upgrade);
      text(`[${key}]`, 110, y, 22, COLORS.player, 'left');
      text(name, 165, y, 22, COLORS.text, 'left');
      text(`Lv ${level}/${max}`, 430, y, 20, COLORS.dim, 'left');
      text(cost === null ? effect(level) : `${effect(level)} -> ${effect(level + 1)}`, 515, y, 20, COLORS.text, 'left');
      priceText(cost, 'MAX', y);
    };
    let y = 256;
    for (const row of rows) {
      levelRow(row, y);
      y += 42;
    }
    const owned = progress.cannons.length;
    text('[4]', 110, y, 22, COLORS.player, 'left');
    text('Cannons', 165, y, 22, COLORS.text, 'left');
    text(`${owned}/${CANNON_MAX}`, 430, y, 20, COLORS.dim, 'left');
    const rate = cannonSpeedEffect(progress.cannonSpeedLevel);
    text(owned === 0 ? 'none yet' : rate === 'every shot' ? rate : `${rate} shot`, 515, y, 20, COLORS.text, 'left');
    priceText(upgradeCost(progress, 'cannon'), 'MAX', y);
    if (owned > 0) text('C: cannon layout', 165, y + 23, 15, COLORS.player, 'left');
    levelRow(['5', 'cannonSpeed', 'Cannon Speed', progress.cannonSpeedLevel, CANNON_SPEED_MAX_LEVEL, cannonSpeedEffect], y + 50);

    const ready = state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
    text('Press Space to start next run', cx, 500, 24, ready ? COLORS.player : COLORS.dim);
    text(
      state.resetArmed ? 'Press R again to confirm reset' : 'R: reset progress',
      cx,
      540,
      16,
      state.resetArmed ? COLORS.enemy : COLORS.dim,
    );
  };

  /** The cannon layout popup: the aim points up, each cannon is a numbered dot on the ring. */
  const drawLayout = (state: GameState) => {
    const { cannons } = state.progress;
    const { x: cx, y: cy } = LAYOUT_CENTER;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.6)';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.fillStyle = COLORS.arena;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 250, cy - 250, 500, 540, 14);
    ctx.fill();
    ctx.stroke();
    text('Cannon layout', cx, cy - 214, 26, COLORS.text);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 2;
    circle(cx, cy, LAYOUT_RING_RADIUS);
    ctx.stroke();
    ctx.fillStyle = COLORS.player;
    circle(cx, cy, PLAYER_RADIUS);
    ctx.fill();

    // Aim arrow at the top: the main gun's direction (0°).
    ctx.strokeStyle = COLORS.aim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - PLAYER_RADIUS - 6);
    ctx.lineTo(cx, cy - LAYOUT_RING_RADIUS);
    ctx.stroke();
    ctx.fillStyle = COLORS.aim;
    ctx.beginPath();
    ctx.moveTo(cx, cy - LAYOUT_RING_RADIUS - 14);
    ctx.lineTo(cx - 9, cy - LAYOUT_RING_RADIUS + 2);
    ctx.lineTo(cx + 9, cy - LAYOUT_RING_RADIUS + 2);
    ctx.closePath();
    ctx.fill();
    text('aim', cx, cy - LAYOUT_RING_RADIUS - 24, 14, COLORS.dim);

    cannons.forEach((angle, i) => {
      const dot = cannonDotPosition(angle);
      const dragged = state.dragCannon === i;
      ctx.strokeStyle = COLORS.sideAim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(dot.x, dot.y);
      ctx.stroke();
      ctx.fillStyle = dragged ? COLORS.text : COLORS.player;
      circle(dot.x, dot.y, LAYOUT_DOT_RADIUS + (dragged ? 3 : 0));
      ctx.fill();
      text(`${i + 1}`, dot.x, dot.y + 6, 16, COLORS.arena);
      // Angle label just outside the ring.
      const out = cannonDotPosition(angle);
      const k = (LAYOUT_RING_RADIUS + 34) / LAYOUT_RING_RADIUS;
      text(`${angle}°`, cx + (out.x - cx) * k, cy + (out.y - cy) * k + 5, 14, COLORS.dim);
    });

    text('Drag a cannon to move it  ·  C / Esc: close', cx, cy + 270, 15, COLORS.dim);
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
    resize(cssWidth, cssHeight) {
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      scale = (cssWidth / ARENA_WIDTH) * dpr;
    },
    draw(state) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (state.phase === 'start') {
        drawOverlay([
          ['ARENA DODGE', 56, COLORS.text],
          ['Dodge the waves. Grab shields.', 20, COLORS.dim],
          ['Press Space to start', 24, COLORS.player],
          ['Move: WASD or arrow keys  ·  Aim: mouse  ·  Shoot: hold Space', 16, COLORS.dim],
        ]);
      } else if (state.phase === 'playing') {
        drawHud(state);
      } else {
        drawShop(state);
        if (state.layoutOpen) drawLayout(state);
      }
    },
  };
}
