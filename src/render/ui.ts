import {
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  CANNON_EVERY_SHOTS_BY_LEVEL,
  CANNON_MAX,
  CANNON_SPEED_MAX_LEVEL,
  LIFE_MAX_LEVEL,
  LAYOUT_CENTER,
  LAYOUT_DOT_RADIUS,
  LAYOUT_RING_RADIUS,
  PIERCE_EVERY_SHOTS,
  PIERCE_MAX_LEVEL,
  PLAYER_RADIUS,
  SHOP_INPUT_GUARD_TICKS,
  TICKS_PER_SECOND,
  UPGRADE_MAX_LEVEL,
} from '../game/constants';
import { adventureTime, exitLine, roomTitle } from '../adventure/adventure';
import { arenaBoss } from '../adventure/arena';
import { itemOf } from '../adventure/carried';
import { rulesOf } from '../adventure/difficulty';
import { itemsOnGround, turretToTake } from '../adventure/items';
import { ROLES } from '../adventure/arms';
import { atCraftsman, crafterAt } from '../adventure/crafting';
import { atShop } from '../adventure/shop';
import { itemDescription, itemName } from '../adventure/itemText';
import { isDead } from '../adventure/lives';
import { MAX_HEAT, WARM } from '../adventure/heat';
import { SKILL_COST } from '../adventure/skills';
import { activeBoosts, bossHealth, grenadeCount, isWaveWarning, laserCount, livesHud, secondsUntilNextWave, teleportMessage } from '../game/hud';
import { cannonDotPosition } from '../game/layout';
import { fireRateAtLevel, heldTurrets, needsCannon, speedAtLevel, upgradeCost, type Upgrade } from '../game/shop';
import { isActive } from '../game/members';
import type { GameKind, GameState, Member, PickupKind, Vec } from '../game/types';
import { checkpointLine, adventureHint, blastLine, createFightLine, dashLine, heartsOf, heatBar, manaBar, pointsLine, potionLine, shieldLine, upgradeLine, weaponLine } from './adventureHud';
import { createPickupNotices } from './pickupNotices';
import { playerLines, readyPrompt, slotColor, spectatorNote, viewer } from './players';
import { offscreenArrows } from './arrows';
import { screenCamera } from './camera';
import { prompts } from './prompts';
import {
  CANNON_HINT_Y,
  type ConsumableRow,
  consumableRows,
  MAP_CARD_BOXES,
  MAP_LINE_Y,
  mapLineX,
  MAP_POPUP_PANEL,
  PLACEABLE_LABEL_Y,
  POPUP_PANEL,
  restoreRow,
  reviveRow,
  shopPlaces,
  ROW_RIGHT,
  ROW_Y,
  TELEPORT_X,
  UPGRADES_LABEL_Y,
} from './shopLayout';
import type { ImpactView } from '../effects/impact';
import { drawMapCard } from './mapCard';
import { MAP_ORDER, MAPS, mapSizeLabel, viewFocus } from '../game/maps';

/** The colour of mana. */
const MANA = '#4f8cff';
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
  /** Turret steel, as in its sprite. */
  turret: '#b4c0d8',
  bossShot: '#ff8c1a',
  coins: '#ffc93c',
  bossBarBack: 'rgba(143, 77, 255, 0.25)',
};
const PICKUP_COLORS: Record<PickupKind, string> = {
  shield: '#7cff9b',
  rapidFire: '#ff9f43',
  speed: '#c38bff',
  grenade: '#c8e05a',
  laser: '#ff3b3b',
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
  /** What the start screen describes: Survival or Adventure, as selected in the lobby. */
  setStartGame(game: GameKind): void;
  /** The map point under the mouse, for descriptions of items on the ground; null: none. */
  setPointer(at: Vec | null): void;
  /** The edge of the screen glows: red for a lost life, blue for a lost shield. */
  setEdge(edge: ImpactView['edge']): void;
  /** Draws the screens for the player in slot `you` (solo: the only player); `touch` picks the wording. */
  draw(state: GameState, you?: number, touch?: boolean, autoFire?: boolean): void;
}

/** Where the player list's room names end, in arena units. */
const PLAYER_LIST_RIGHT = 370;
/** The mouse is over an item on the ground when it is this close to its centre. */
const HOVER_REACH = 20;
/** An adventure shows its controls for this long at the start. */
const ADVENTURE_HELP_TICKS = 12 * TICKS_PER_SECOND;
/** In touch mode no text is drawn smaller than this many CSS pixels. */
export const MIN_TOUCH_TEXT_PX = 10;

export function createUi(canvas: HTMLCanvasElement): Ui {
  const maybeCtx = canvas.getContext('2d');
  if (!maybeCtx) throw new Error('Canvas 2D not supported');
  const ctx: CanvasRenderingContext2D = maybeCtx;
  let scale = 1;
  /** CSS pixels per arena unit, and whether the small-text minimum applies (touch mode). */
  let cssPerUnit = 1;
  let touch = false;
  let startGame: GameKind = 'survival';
  let pointer: Vec | null = null;
  let edge: ImpactView['edge'] = null;
  const notices = createPickupNotices();
  const fightLine = createFightLine();

  const circle = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };

  /** Sets the font for a text size, never smaller than the minimum in touch mode. */
  const setFont = (size: number) => {
    ctx.font = `600 ${touch ? Math.max(size, MIN_TOUCH_TEXT_PX / cssPerUnit) : size}px ${FONT}`;
  };

  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') => {
    setFont(size);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  };

  /** `s` shortened with "…" until it is at most `width` wide at this text size. */
  const fitted = (s: string, size: number, width: number): string => {
    setFont(size);
    if (ctx.measureText(s).width <= width) return s;
    const chars = [...s];
    while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > width) chars.pop();
    return `${chars.join('').trimEnd()}…`;
  };

  /** A health bar: a faint full-width back with the filled share in boss violet. */
  const drawBar = (x: number, y: number, w: number, h: number, share: number) => {
    ctx.fillStyle = COLORS.bossBarBack;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COLORS.boss;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, share)), h);
  };

  /** Group runs: a name tag above each character still in the run, in its slot colour (moved with the camera). */
  const drawNameTags = (state: GameState, you?: number) => {
    const camera = screenCamera(state, you);
    for (const p of state.players) {
      // In an adventure a dead teammate's body keeps its name.
      if (isActive(p) || (state.game === 'adventure' && isDead(p))) text(p.name, p.x - camera.x, p.y - camera.y - PLAYER_RADIUS - 16, 13, slotColor(p.slot));
    }
  };

  /** A small triangle at the screen edge toward each teammate and the boss out of view. */
  const drawArrows = (state: GameState, you?: number) => {
    for (const a of offscreenArrows(state, you)) {
      const tip = { x: a.x + Math.cos(a.angle) * 12, y: a.y + Math.sin(a.angle) * 12 };
      const back = (side: number) => ({ x: a.x + Math.cos(a.angle + side * 2.5) * 10, y: a.y + Math.sin(a.angle + side * 2.5) * 10 });
      const l = back(1);
      const r = back(-1);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.closePath();
      ctx.fillStyle = a.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };

  /** A dot in each player's colour, their name, and how they're doing ("out", "ready", …). */
  const drawPlayerList = (state: GameState, you: number | undefined, x: number, y: number, size: number) => {
    for (const line of playerLines(state, you)) {
      ctx.fillStyle = line.slot ? slotColor(line.slot) : COLORS.dim;
      circle(x + 5, y, 5);
      ctx.fill();
      const label = `${line.name}${line.you ? ' (you)' : ''}${line.level ? `  ·  ${line.level}` : ''}`;
      text(label, x + 16, y, size, state.game === 'survival' && (line.status === 'out' || line.status === 'watching') ? COLORS.dim : COLORS.text, 'left');
      if (line.status) {
        const w = (ctx.measureText(label).width ?? 0) + 8;
        const ready = state.game === 'survival' && line.status === 'ready';
        // Room names end before the middle of the screen, where the exit's line is.
        const status = state.game === 'adventure' ? fitted(line.status, size, PLAYER_LIST_RIGHT - (x + 16 + w)) : line.status;
        text(ready ? '✓ ready' : status, x + 16 + w, y, size, ready ? COLORS.shield : COLORS.dim, 'left');
      }
      y += size + 8;
    }
  };

  const drawHud = (state: GameState, you?: number) => {
    const me = viewer(state, you);
    drawArrows(state, you);
    if (state.mode === 'group') {
      drawNameTags(state, you);
      drawPlayerList(state, you, 20, 52, 14);
      const note = spectatorNote(state, you);
      if (note) text(note, SCREEN_WIDTH / 2, SCREEN_HEIGHT - 28, 18, COLORS.warning);
    }
    text(`Score ${state.score}`, 20, 24, 20, COLORS.text, 'left');
    text(`Wave ${state.wave}`, SCREEN_WIDTH / 2, 24, 20, COLORS.text);
    const boss = bossHealth(state);
    if (boss) {
      // While a boss is alive the wave timer stands still, so its health bar takes the countdown's place.
      drawBar(SCREEN_WIDTH / 2 - 120, 42, 240, 16, boss.hp / boss.max);
      text(`BOSS ${boss.hp}/${boss.max}`, SCREEN_WIDTH / 2, 50, 13, COLORS.text);
    } else {
      text(
        `Next wave in ${secondsUntilNextWave(state)}s`,
        SCREEN_WIDTH / 2,
        48,
        16,
        isWaveWarning(state) ? COLORS.warning : COLORS.dim,
      );
    }
    const teleporting = teleportMessage(state);
    if (teleporting) {
      // A dark band behind it, so it reads over the walls too.
      setFont(32);
      const w = ctx.measureText(teleporting).width + 32;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect((SCREEN_WIDTH - w) / 2, 88, w, 44);
      text(teleporting, SCREEN_WIDTH / 2, 110, 32, COLORS.warning);
    }
    const shielded = me?.shielded ?? false;
    text(
      shielded ? 'Shield ●' : 'Shield ○',
      SCREEN_WIDTH - 20,
      24,
      20,
      shielded ? COLORS.shield : COLORS.dim,
      'right',
    );
    let y = 48;
    // Lives, when Extra Life lets the player hold more than 1: hearts, and how far the next one is.
    const lives = me ? livesHud(state, me) : null;
    if (lives) {
      text(lives.hearts, SCREEN_WIDTH - 20, y, 20, COLORS.enemy, 'right');
      text(lives.next, SCREEN_WIDTH - 20, y + 22, 13, COLORS.dim, 'right');
      y += 46;
    }
    const grenades = me ? grenadeCount(state, me) : 0;
    if (grenades > 0) {
      text(`Grenades ${grenades}`, SCREEN_WIDTH - 20, y, 16, PICKUP_COLORS.grenade, 'right');
      y += 22;
    }
    if (me && laserCount(state, me) > 0) {
      text('Laser', SCREEN_WIDTH - 20, y, 16, PICKUP_COLORS.laser, 'right');
      y += 22;
    }
    const turrets = me ? heldTurrets(state, me) : 0;
    if (turrets > 0) {
      text(`Turrets ${turrets}`, SCREEN_WIDTH - 20, y, 16, COLORS.turret, 'right');
      y += 22;
    }
    if (me?.placing === 'turret') text(prompts(touch).placeTurret, SCREEN_WIDTH / 2, SCREEN_HEIGHT - 28, 18, COLORS.player);
    for (const boost of me ? activeBoosts(state, me) : []) {
      text(`${BOOST_LABELS[boost.kind]} ${boost.seconds}s`, SCREEN_WIDTH - 20, y, 16, PICKUP_COLORS[boost.kind], 'right');
      y += 22;
    }
  };

  /** An adventure being played: the room, the time, where everyone is, and who waits at the exit. */
  const drawAdventure = (state: GameState, you?: number) => {
    drawArrows(state, you);
    if (state.mode === 'group') {
      drawNameTags(state, you);
      drawPlayerList(state, you, 20, 52, 14);
    }
    const me = viewer(state, you);
    if (me) {
      text(roomTitle(viewFocus(state, me)), SCREEN_WIDTH / 2, 24, 20, COLORS.text);
      text(heartsOf(me), SCREEN_WIDTH - 20, 24, 24, COLORS.enemy, 'right');
      const boss = arenaBoss(state, viewFocus(state, me));
      if (boss) {
        const [x, y, w, h] = [300, 74, 360, 24];
        ctx.globalAlpha = isBehind(state, me, you, x, y, w, h) ? 0.35 : 1;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        ctx.fillStyle = COLORS.bossBarBack;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = COLORS.boss;
        ctx.fillRect(x, y, (w * boss.hp) / boss.maxHp, h);
        text(boss.name, x + 10, y + h / 2, 15, COLORS.text, 'left');
        text(`${boss.hp} / ${boss.maxHp}`, x + w - 10, y + h / 2, 15, COLORS.text, 'right');
        ctx.globalAlpha = 1;
      }
      const fight = fightLine.update(state, viewFocus(state, me));
      if (fight) {
        const [x, y, w, h] = [370, 70, 220, 30];
        ctx.globalAlpha = isBehind(state, me, you, x, y, w, h) ? 0.35 : 1;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x, y, w, h);
        if (fight.left) {
          text(fight.wave, x + 12, y + h / 2, 16, COLORS.warning, 'left');
          text(fight.left, x + w - 12, y + h / 2, 16, COLORS.text, 'right');
        } else text(fight.wave, x + w / 2, y + h / 2, 16, COLORS.shield);
        ctx.globalAlpha = 1;
      }
      drawMana(state, me);
      let y = 46;
      /** The next line below the lives and the mana; on a touch screen some are on buttons instead. */
      const line = (words: string | null, color: string, size = 14) => {
        if (words) text(words, SCREEN_WIDTH - 20, (y += 20), size, color, 'right');
      };
      line(shieldLine(me), me.shielded ? COLORS.shield : COLORS.dim);
      line(`${me.purse} coins`, COLORS.coins, 16);
      if (!touch) {
        line(blastLine(me), me.blastTicks > 0 ? COLORS.dim : COLORS.player);
        line(dashLine(me), me.dashWait > 0 ? COLORS.dim : COLORS.player);
      }
      line(weaponLine(me), COLORS.text);
      if (!touch) {
        line(potionLine(me), COLORS.text);
        line(upgradeLine(me, false), COLORS.coins);
      }
      line(pointsLine(me, touch), COLORS.coins);
    }
    if (me) drawHeat(state, me);
    text(adventureTime(state), SCREEN_WIDTH / 2, 48, 16, COLORS.dim);
    const waiting = state.mode === 'group' ? exitLine(state) : null;
    if (waiting) {
      setFont(22);
      const w = ctx.measureText(waiting).width + 28;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect((SCREEN_WIDTH - w) / 2, 72, w, 34);
      text(waiting, SCREEN_WIDTH / 2, 89, 22, COLORS.shield);
    }
    // Under the exit's line: who has just picked up what, or died.
    notices.update(state, me).forEach((n, i) => {
      band(n.yours && n.item && i === 0 ? `${n.text}  ·  ${n.letter ? prompts(touch).readLetter : prompts(touch).openInventory}` : n.text, 124 + i * 28, 16, state.mode === 'group' ? slotColor(n.slot) : COLORS.text);
    });
    const hint = me ? adventureHint(state, me, touch) : null;
    if (hint) band(hint, SCREEN_HEIGHT - 66, 18, COLORS.warning);
    else if (atShop(state, me)) band(prompts(touch).openShop, SCREEN_HEIGHT - 66, 18, COLORS.coins);
    else if (atCraftsman(state, me)) band(crafterAt(me!)?.role ? prompts(touch).openCraft.replace('craftsman', `${ROLES[crafterAt(me!)!.role!].plural}' crafter`) : prompts(touch).openCraft, SCREEN_HEIGHT - 66, 18, COLORS.coins);
    const bottom = SCREEN_HEIGHT - 30;
    if (me?.placing === 'turret') band(prompts(touch).placeTurret, bottom, 16, COLORS.player);
    else if (me && prompts(touch).takeTurret && turretToTake(state, me)) band(prompts(touch).takeTurret, bottom, 16, COLORS.player);
    else if (state.runTicks < ADVENTURE_HELP_TICKS) band(prompts(touch).adventureHelp, bottom, 16, COLORS.text);
    if (me && pointer && !me.placing) drawItemUnder(state, pointer, screenCamera(state, you));
  };

  /** Whether the viewer is behind something at the top of the screen: at a room's top edge the view stops, and they can be. */
  const isBehind = (state: GameState, me: Vec, you: number | undefined, x: number, y: number, w: number, h: number): boolean => {
    const camera = screenCamera(state, you);
    return me.x - camera.x > x - 30 && me.x - camera.x < x + w + 30 && me.y - camera.y < y + h + 30;
  };

  /** The mana bar under the lives: dim while there isn't enough for a skill, and red for a moment after trying one. */
  const drawMana = (state: GameState, me: Member) => {
    const mana = manaBar(state, me);
    const [w, h] = [108, 15];
    const [x, y] = [SCREEN_WIDTH - 20 - w, 38];
    const blinks = mana.denied && state.runTicks % 20 < 10;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = mana.denied ? COLORS.enemy : MANA;
    ctx.globalAlpha = mana.enough ? 1 : 0.6;
    ctx.fillRect(x, y, w * mana.share, h);
    ctx.globalAlpha = 1;
    if (blinks) {
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    }
    // Inside the bar: on a touch screen there are buttons beside it.
    text(mana.denied ? `Skill: ${SKILL_COST} mana` : mana.text, x + w / 2, y + h / 2 + 1, 11, COLORS.text);
  };

  /** A centred line on a dark band. */
  /** The heat bar with a thermometer, at the bottom in the middle, above the lines of text there. */
  const drawHeat = (state: GameState, me: Member) => {
    const heat = heatBar(state, me);
    if (!heat) return;
    const [w, h, y] = [220, 14, SCREEN_HEIGHT - 108];
    const x = (SCREEN_WIDTH - w) / 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x - 30, y - 7, w + 38, h + 14);
    const color = heat.warm ? (heat.bright ? '#ffffff' : COLORS.enemy) : heat.share > 0.4 ? COLORS.rapidFire : COLORS.player;
    ctx.fillStyle = 'rgba(232, 236, 244, 0.18)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * heat.share, h);
    // From here on it is time for water.
    ctx.fillStyle = COLORS.text;
    ctx.fillRect(x + w * (WARM / MAX_HEAT) - 1, y - 3, 2, h + 6);
    // The thermometer.
    ctx.strokeStyle = COLORS.text;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 19, y - 4, 6, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 16, y + h - 1, 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  };

  const band = (s: string, y: number, size: number, color: string) => {
    setFont(size);
    const w = ctx.measureText(s).width + 28;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect((SCREEN_WIDTH - w) / 2, y - 14, w, 28);
    text(s, SCREEN_WIDTH / 2, y, size, color);
  };

  /** The name and description of the item on the ground under the mouse, in a box beside it. */
  const drawItemUnder = (state: GameState, at: Vec, camera: Vec) => {
    const near = itemsOnGround(state).find((i) => Math.hypot(i.x - at.x, i.y - at.y) <= HOVER_REACH);
    const item = near && itemOf(near.item);
    if (!item) return;
    const lines = [''];
    setFont(13);
    for (const word of itemDescription(item).split(' ')) {
      const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (ctx.measureText(longer).width > 220) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    setFont(15);
    const nameWidth = ctx.measureText(itemName(item)).width;
    setFont(13);
    const w = Math.max(nameWidth, ...lines.map((l) => ctx.measureText(l).width)) + 20;
    const h = 34 + lines.length * 17;
    const x = Math.max(8, Math.min(SCREEN_WIDTH - w - 8, near.x - camera.x - w / 2));
    const above = near.y - camera.y - 28 - h;
    const y = above >= 8 ? above : near.y - camera.y + 28;
    ctx.fillStyle = 'rgba(11, 13, 18, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    text(itemName(item), x + 10, y + 16, 15, COLORS.text, 'left');
    lines.forEach((l, i) => text(l, x + 10, y + 37 + i * 17, 13, COLORS.dim, 'left'));
  };

  const drawShop = (state: GameState, you?: number) => {
    const { progress } = state;
    const group = state.mode === 'group';
    ctx.fillStyle = COLORS.overlay;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const cx = SCREEN_WIDTH / 2;
    const { shift, lives, promptY, namesY } = shopPlaces(state);

    // A paused run says so; a group that hasn't played yet gets ready instead of reading "run over".
    if (state.paused) text('PAUSED', cx, 118 + shift, 48, COLORS.player);
    else if (group && state.runTicks === 0) text('GET READY', cx, 118, 48, COLORS.player);
    else text('RUN OVER', cx, 118, 48, COLORS.enemy);
    text(`Score ${state.score}  ·  Wave ${state.wave}`, cx, 170 + shift, 24, COLORS.text);
    const earned = state.paused ? `+${state.bankedScore} coins so far` : `+${state.lastRunCoins} coins`;
    text(`${earned}  ·  Wallet ${progress.coins.toLocaleString('en-US')} coins`, cx, 202 + shift, 20, COLORS.warning);

    const everyText = (every: number) =>
      every === 0 ? 'off' : every === 1 ? 'every shot' : `every ${every}${every === 2 ? 'nd' : every === 3 ? 'rd' : 'th'}`;
    const pierceEffect = (lv: number) => everyText(PIERCE_EVERY_SHOTS[lv as 0 | 1 | 2 | 3]);
    const cannonSpeedEffect = (lv: number) => everyText(CANNON_EVERY_SHOTS_BY_LEVEL[lv as 0 | 1 | 2 | 3 | 4]);
    const livesEffect = (lv: number) => `${1 + lv} ${lv === 0 ? 'life' : 'lives'}`;
    // The upgrades in screen and key order: you, then your gun; Cannons (5) and Cannon Speed (6) follow.
    const rows: [string, Upgrade, string, number, number, (lv: number) => string][] = [
      ['1', 'life', 'Extra Life', progress.lifeLevel, LIFE_MAX_LEVEL, livesEffect],
      ['2', 'speed', 'Movement Speed', progress.speedLevel, UPGRADE_MAX_LEVEL, (lv) => `${speedAtLevel(lv)}`],
      ['3', 'fire', 'Attack Speed', progress.fireLevel, UPGRADE_MAX_LEVEL, (lv) => `${fireRateAtLevel(lv).toFixed(1)}/s`],
      ['4', 'pierce', 'Piercing', progress.pierceLevel, PIERCE_MAX_LEVEL, pierceEffect],
    ];
    // A group label: small dim capitals with a thin rule out to the right edge of the rows.
    const groupLabel = (label: string, y: number) => {
      text(label, 110, y, 13, COLORS.dim, 'left');
      // Measured in the font text() just set: touch mode may have raised the size.
      const start = 110 + ctx.measureText(label).width + 12;
      ctx.strokeStyle = COLORS.dim;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(start, y + 0.5);
      ctx.lineTo(ROW_RIGHT - 10, y + 0.5);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    groupLabel('UPGRADES', UPGRADES_LABEL_Y + shift);
    const priceText = (cost: number | null, doneLabel: string, y: number) => {
      const affordable = cost !== null && progress.coins >= cost;
      text(cost === null ? doneLabel : `${cost} coins`, 850, y, 20, cost === null ? COLORS.shield : affordable ? COLORS.warning : COLORS.dim, 'right');
    };
    const levelRow = ([key, upgrade, name, level, max, effect]: (typeof rows)[number], y: number) => {
      const cost = upgradeCost(progress, upgrade);
      // Waiting for a cannon: only what it is now, as the note is too wide to share the row with the next level.
      const locked = needsCannon(progress, upgrade);
      text(`[${key}]`, 110, y, 22, COLORS.player, 'left');
      text(name, 165, y, 22, COLORS.text, 'left');
      text(`Lv ${level}/${max}`, 425, y, 20, COLORS.dim, 'left');
      text(cost === null || locked ? effect(level) : `${effect(level)} -> ${effect(level + 1)}`, 542, y, 20, COLORS.text, 'left');
      if (locked) text('needs a cannon', 850, y, 20, COLORS.dim, 'right');
      else priceText(cost, 'MAX', y);
    };
    rows.forEach((row, i) => levelRow(row, ROW_Y[i]! + shift));
    const y = ROW_Y[4] + shift;
    const owned = progress.cannons.length;
    text('[5]', 110, y, 22, COLORS.player, 'left');
    text('Cannons', 165, y, 22, COLORS.text, 'left');
    text(`${owned}/${CANNON_MAX}`, 425, y, 20, COLORS.dim, 'left');
    const rate = cannonSpeedEffect(progress.cannonSpeedLevel);
    text(owned === 0 ? 'none yet' : rate === 'every shot' ? rate : `${rate} shot`, 542, y, 20, COLORS.text, 'left');
    priceText(upgradeCost(progress, 'cannon'), 'MAX', y);
    if (owned > 0) text(prompts(touch).cannonLayout, 165, CANNON_HINT_Y + shift, 15, COLORS.player, 'left');
    levelRow(['6', 'cannonSpeed', 'Cannon Speed', progress.cannonSpeedLevel, CANNON_SPEED_MAX_LEVEL, cannonSpeedEffect], ROW_Y[5] + shift);
    // The placeable items: what you hold or have standing, and a price, MAX, "2/2 placed" or "pause only".
    groupLabel('PLACEABLE', PLACEABLE_LABEL_Y + shift);
    const itemRow = (row: ConsumableRow, y: number) => {
      text(`[${row.key}]`, 110, y, 22, COLORS.player, 'left');
      text(fitted(row.name, 22, 250), 165, y, 22, COLORS.text, 'left');
      text(row.have, 425, y, 20, COLORS.dim, 'left');
      text(row.effect, 542, y, 20, COLORS.text, 'left');
      const color =
        row.cost !== null ? (progress.coins >= row.cost ? COLORS.warning : COLORS.dim) : row.price === 'MAX' || row.price.endsWith('placed') ? COLORS.shield : COLORS.dim;
      text(row.price, 850, y, 20, color, 'right');
    };
    consumableRows(state, you).forEach((row, i) => itemRow(row, ROW_Y[6 + i]! + shift));
    if (lives) {
      groupLabel('LIVES', lives.labelY);
      if (lives.reviveY !== null) itemRow(reviveRow(state), lives.reviveY);
      itemRow(restoreRow(state, you), lives.restoreY);
    }

    const ready = state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
    // The map is changed only between runs, so a paused run shows no map line.
    if (!state.paused) {
      // The chosen map, where the next run starts, wherever teleports took the last one.
      const map = MAPS[state.chosenMapId];
      text(`Map: ${map.name}  ·  ${mapSizeLabel(map)}  ·  ${prompts(touch).changeMap}`, mapLineX(state), MAP_LINE_Y, 16, COLORS.player);
      if (group) {
        const on = state.teleportMode;
        text(`Teleport: ${on ? 'on' : 'off'}  ·  ${prompts(touch).switchTeleport}`, TELEPORT_X, MAP_LINE_Y, 16, on ? COLORS.shield : COLORS.player);
      }
    }
    if (group) {
      // No reset in a group: the bank is shared. Instead, who is ready.
      text(readyPrompt(state, you, touch), cx, promptY, 24, ready ? COLORS.player : COLORS.dim);
      // Each name in its player's colour, then a green tick once they're ready, or a dim "out" or "watching".
      const lines = playerLines(state, you);
      setFont(16);
      const gap = 28;
      const marks = lines.map((l) => (l.status === 'ready' ? ' ✓' : l.status && ` (${l.status})`));
      const markWidths = marks.map((mark) => ctx.measureText(mark).width);
      // Very long names are shortened to an equal share of the line, so all of them stay on screen.
      const share = (SCREEN_WIDTH - 40 - gap * (lines.length - 1) - markWidths.reduce((a, b) => a + b, 0)) / lines.length;
      const names = lines.map((l) => fitted(l.name, 16, share));
      const widths = names.map((name, i) => ctx.measureText(name).width + markWidths[i]!);
      let x = cx - (widths.reduce((a, b) => a + b, 0) + gap * (lines.length - 1)) / 2;
      lines.forEach((l, i) => {
        text(names[i]!, x, namesY, 16, slotColor(l.slot), 'left');
        if (marks[i]) text(marks[i]!, x + widths[i]! - markWidths[i]!, namesY, 16, l.status === 'ready' ? COLORS.shield : COLORS.dim, 'left');
        x += widths[i]! + gap;
      });
      return;
    }
    if (state.paused) {
      // No reset mid-run, so no reset hint.
      text(prompts(touch).resume, cx, promptY, 24, ready ? COLORS.player : COLORS.dim);
      return;
    }
    text(prompts(touch).nextRun, cx, promptY, 24, ready ? COLORS.player : COLORS.dim);
    const resetArmed = state.players[0]?.resetArmed ?? false;
    text(
      resetArmed ? prompts(touch).confirmReset : prompts(touch).reset,
      cx,
      namesY,
      16,
      resetArmed ? COLORS.enemy : COLORS.dim,
    );
  };

  /** The cannon layout popup: the aim points up, each cannon is a numbered dot on the ring. */
  const drawLayout = (state: GameState, you?: number) => {
    const { cannons } = state.progress;
    const { x: cx, y: cy } = LAYOUT_CENTER;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.6)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    ctx.fillStyle = COLORS.arena;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(POPUP_PANEL.x, POPUP_PANEL.y, POPUP_PANEL.w, POPUP_PANEL.h, 14);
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
      const dragged = viewer(state, you)?.dragCannon === i;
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

    text(prompts(touch).closeLayout, cx, cy + 270, 15, COLORS.dim);
  };

  /** The "Choose map" popup: a card per map, the current one highlighted. */
  const drawMapMenu = (state: GameState) => {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.6)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const p = MAP_POPUP_PANEL;
    ctx.fillStyle = COLORS.arena;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 14);
    ctx.fill();
    ctx.stroke();
    text('Choose map', SCREEN_WIDTH / 2, p.y + 36, 26, COLORS.text);
    const minFont = touch ? MIN_TOUCH_TEXT_PX / cssPerUnit : 0;
    MAP_ORDER.forEach((id, i) => drawMapCard(ctx, MAPS[id], MAP_CARD_BOXES[i]!, id === state.chosenMapId, touch ? '' : `${i + 1}`, minFont));
    text(prompts(touch).closeMaps, SCREEN_WIDTH / 2, p.y + p.h - 30, 15, COLORS.dim);
  };

  /** Placing a wall over the paused run: the run shows through, with a title and how to place it. */
  const drawWallPlacement = () => {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.55)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, 64);
    ctx.fillRect(0, SCREEN_HEIGHT - 56, SCREEN_WIDTH, 56);
    text(prompts(touch).placeWallTitle, SCREEN_WIDTH / 2, 32, 28, COLORS.player);
    text(prompts(touch).placeWall, SCREEN_WIDTH / 2, SCREEN_HEIGHT - 28, 18, COLORS.text);
  };

  /** Under everything else on this canvas. The middle stays clear. */
  const drawEdge = ({ of, alpha }: NonNullable<ImpactView['edge']>) => {
    const color = of === 'life' ? '255, 40, 60' : '90, 209, 255';
    // A circle stretched to the screen's shape.
    ctx.save();
    ctx.translate(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2);
    ctx.scale(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2);
    const fade = ctx.createRadialGradient(0, 0, 0.72, 0, 0, 1.35);
    fade.addColorStop(0, `rgba(${color}, 0)`);
    fade.addColorStop(1, `rgba(${color}, ${0.85 * alpha})`);
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };

  const drawOverlay = (lines: [string, number, string][], top: number) => {
    ctx.fillStyle = COLORS.overlay;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    let y = top;
    for (const [s, size, color] of lines) {
      text(s, SCREEN_WIDTH / 2, y, size, color);
      y += size * 1.6;
    }
  };

  return {
    setStartGame(game) {
      startGame = game;
    },
    setPointer(at) {
      pointer = at;
    },
    setEdge(now) {
      edge = now;
    },
    resize(cssWidth, cssHeight) {
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      cssPerUnit = cssWidth / SCREEN_WIDTH;
      scale = cssPerUnit * dpr;
    },
    draw(state, you, touchMode = false, autoFire = false) {
      touch = touchMode;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (edge && state.phase === 'playing' && !state.paused) drawEdge(edge);
      if (state.phase === 'start') {
        const adventure = startGame === 'adventure';
        // High on the screen: the lobby with its map cards fills the lower half.
        drawOverlay(
          [
            ['ARENA DODGE', 56, COLORS.text],
            [adventure ? 'Explore the rooms. Find the exit.' : 'Dodge the waves. Grab shields.', 20, COLORS.dim],
            [prompts(touch).start, 24, COLORS.player],
            [adventure ? prompts(touch).adventureHelp : prompts(touch, autoFire).help, 16, COLORS.dim],
          ],
          94,
        );
      } else if (state.phase === 'complete' || state.phase === 'lost') {
        const ready = state.shopTicks >= SHOP_INPUT_GUARD_TICKS;
        const checkpoint = checkpointLine(state);
        drawOverlay(
          [
            state.phase === 'complete' ? ['ADVENTURE COMPLETE', 52, COLORS.shield] : ['ADVENTURE LOST', 52, COLORS.enemy],
            [`${rulesOf(state).name} · Time ${adventureTime(state)}`, 32, COLORS.text],
            ...(checkpoint ? [[checkpoint, 20, COLORS.text] as [string, number, string]] : []),
            [state.phase === 'lost' ? prompts(touch).continueOrStartOver : prompts(touch).playAgain, 24, ready ? COLORS.player : COLORS.dim],
          ],
          checkpoint ? 220 : 240,
        );
      } else if (state.game === 'adventure') {
        drawAdventure(state, you);
      } else if (state.phase === 'playing' && !state.paused) {
        drawHud(state, you);
      } else if (state.paused && viewer(state, you)?.placing === 'wall') {
        drawWallPlacement();
      } else {
        // The shop after a run, or over a paused run (drawn frozen and dimmed behind it).
        drawShop(state, you);
        if (viewer(state, you)?.layoutOpen) drawLayout(state, you);
        if (viewer(state, you)?.mapMenuOpen) drawMapMenu(state);
      }
    },
  };
}
