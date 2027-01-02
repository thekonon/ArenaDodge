import { ARMS, canUse, isWeapon } from '../adventure/arms';
import { NOVA_REACH } from '../adventure/skills';
import { shapeOf, showTicks } from '../adventure/weapons';
import {
  Application,
  Assets,
  ColorMatrixFilter,
  Container,
  Graphics,
  Sprite,
  Spritesheet,
  Text,
  TilingSprite,
  type SpritesheetData,
  type Texture,
} from 'pixi.js';
import {
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  BLAST_SHOW_TICKS,
  BOSS_RADIUS,
  GRENADE_BLAST_RADIUS,
  GRENADE_FLIGHT_TICKS,
  LASER_SHOW_TICKS,
  PICKUP_RADIUS,
  PLAYER_RADIUS,
  SHOOTER_RADIUS,
  BUILT_WALL_HP,
  TICKS_PER_SECOND,
  TURRET_HP,
  TURRET_RADIUS,
  BULLET_RADIUS,
} from '../game/constants';
import { wallFits, wallGhost } from '../game/builtWalls';
import { turretFits } from '../game/turrets';
import { exitLine, exitThere } from '../adventure/adventure';
import { countOf, hasTaken, itemOf, staysThere } from '../adventure/carried';
import { isClosed, leadsToBoss } from '../adventure/arena';
import { blockWalls } from '../adventure/blocks';
import { enemyRadius } from '../game/enemies';
import { bossNear, comingAt, COMING_TICKS, isSpecialBoss } from '../adventure/enemies';
import { shardsOf } from '../adventure/frostKing';
import { CRACK_TICKS, groundThere, HOLE_TICKS, isHole, plateThere } from '../adventure/ground';
import { FROST_RADIUS, ICE_WALL_GLOW_TICKS, ICE_WALL_MARK_TICKS, ICE_WALL_TICKS, wallGlows, wallStands, withIceWalls, withMoreWalls } from '../adventure/iceWalls';
import { FUSE_TICKS, itemsOnGround } from '../adventure/items';
import { CHARGE_WARNING_TICKS, STUNNED_TICKS } from '../adventure/chargeBoss';
import { DASH_TICKS } from '../adventure/frostPowers';
import { FROST_MARK_TICKS, FROST_SNOW_TICKS, GUARD_WAITS_FACING, SHIELD_ANGLE, SHIELD_DOWN_TICKS } from '../adventure/frostEnemies';
import { BOMB_REACH, BOMBER_SWELL_TICKS, sentryFires, sentryStrip } from '../adventure/kingdomEnemies';
import { rulesOf } from '../adventure/difficulty';
import { FAN_HALF, isFireKind, SPITTER_SWELL_TICKS } from '../adventure/fireEnemies';
import { VOLCANO_THROWS_TICKS } from '../adventure/fireballs';
import { LASER_FIRE_TICKS, LASER_WARNING_TICKS, lasersOf, laserStrips, lasersOn, type Strip } from '../adventure/laserBoss';
import { isSpecialKind, PLATE_SIZE, type Gate, type ItemKind, type Theme, type WeaponKind } from '../adventure/room';
import { isDead } from '../adventure/lives';
import { theWorld } from '../adventure/theWorld';
import { BOT_SHOT_SHOW_TICKS, botAt } from '../adventure/weapons';
import { inParts, RING_DIRECTIONS, ringPoint, WAVE_WARNING_TICKS, waveReach } from '../adventure/waveBoss';
import { EXIT_RADIUS, roomAt, roomWallsWith, type Room, type World } from '../adventure/world';
import { areaAt, type Rect, viewFocus } from '../game/maps';
import { shotTail } from '../game/shooters';
import { distance } from '../game/math';
import { isActive } from '../game/members';
import { cannonDir } from '../game/shooting';
import type { BlastWave, PlayerWave, ThrownRing, Boss, BuiltWall, FrostCircle, GameKind, GameState, PickupKind, Member, PlacedFoe, Shooter, ShooterShot, Vec, Wall, Bullet, Stab } from '../game/types';
import atlas from './assets/sprites.json';
import sheetUrl from './assets/sprites.png';
import type { ImpactView } from '../effects/impact';
import { screenCamera } from './camera';
import { drawPuzzles } from './drawPuzzles';
import { SLOT_HUES, viewer } from './players';
import { signText } from './prompts';
import { frameAt, lookOf, particlesAt, sceneryOf, type Thing } from './scenery';
import { fitZoom, VIEW_HEIGHT, VIEW_WIDTH } from './scale';
import { crafterFrame, enemyFrame, itemFrame, pickupFrame, runnerFrame, snowballFrame, tileFrame, UNITS_PER_PIXEL, type FrameName } from './sprites';
import { createUi } from './ui';

/** World colours; the UI's own colours live in ui.ts. */
/** Arena units between the hit dots under a shooter. */
const PIP_SPACING = 6;

/** A shooter shot's strokes, outermost first: a faint magenta glow, a brighter band, a pale-pink core. */
const SHOT_GLOW = [
  { width: 10, color: 0xff3fd2, alpha: 0.28 },
  { width: 5, color: 0xff3fd2, alpha: 0.6 },
  { width: 1.5, color: 0xffd6f5, alpha: 1 },
] as const;

const COLORS = {
  border: '#3a4560',
  shield: '#7cff9b',
  speed: '#c38bff',
  /** Aim lines: the player colour, faint. */
  aim: '#5ad1ff',
  /** Deeper violet than the Speed Boost, so the two don't get confused. */
  boss: '#8f4dff',
  enemy: '#ff5a6a',
  /** Health bars of the players' turrets and walls: their cyan. */
  built: '#7fd3e6',
  teleport: '#8fe3ff',
  /** A teleport that only receives players. */
  portal: '#c38bff',
  /** A teleport or portal to a boss, and the warning sign on it. */
  danger: '#ff8a1f',
  sign: '#ffd23c',
  signEdge: '#1a1206',
  arrival: '#66708a',
  exit: '#7cff9b',
};
const PICKUP_COLORS: Record<PickupKind, string> = {
  shield: '#7cff9b',
  rapidFire: '#ff9f43',
  speed: '#c38bff',
  grenade: '#c8e05a',
  laser: '#ff3b3b',
};
/** The glow under an adventure's items. */
const ITEM_COLORS: Record<ItemKind, string> = {
  speed: '#c38bff',
  'attack-speed': '#ff9f43',
  key: '#ffc93c',
  dynamite: '#ff3b3b',
  turret: '#b4c0d8',
  letter: '#f2f4f8',
  heart: '#ff5a6a',
  piercing: '#ff6bd6',
  shield: '#7cff9b',
  damage: '#ff3b3b',
  life: '#7cff9b',
  'heavy-rounds': '#ffc93c',
  'laser-bot': '#5ad1ff',
  'blast-wave': '#5ad1ff',
  'ring-cannon': '#ffc93c',
  dash: '#5ad1ff',
  ricochet: '#ffe66d',
  'frost-rounds': '#c9f3ff',
  steel: '#b4c0d8',
  crystal: '#c38bff',
  feather: '#f2f4f8',
  'master-rounds': '#5ad1ff',
  'power-core': '#ff9f43',
  'winged-boots': '#ff9f43',
  snowshoes: '#c9f3ff',
  'plate-armour': '#b4c0d8',
  'guardian-helmet': '#5ad1ff',
  'heat-cloak': '#5ad1ff',
  'obsidian-boots': '#c38bff',
  pistol: '#b4c0d8',
  shotgun: '#ff9f43',
  'sniper-rifle': '#7cff9b',
  wand: '#ffe66d',
  'storm-staff': '#5ad1ff',
  'fire-staff': '#ff8c1a',
  knife: '#b4c0d8',
  sword: '#ffc93c',
  spear: '#f2f4f8',
  'google-blaster': '#7cff9b',
  'leather-cap': '#ff9f43',
  'shoulder-pads': '#ff9f43',
  'leather-vest': '#ff9f43',
  'leather-boots': '#ff9f43',
  'hunter-hood': '#a5dc98',
  'hunter-cloak': '#a5dc98',
  'hunter-coat': '#a5dc98',
  'hunter-boots': '#a5dc98',
  'mage-hat': '#cfc4ff',
  'mage-mantle': '#cfc4ff',
  'mage-robe': '#cfc4ff',
  'mage-shoes': '#cfc4ff',
  'warrior-helm': '#f2f6ff',
  'warrior-pauldrons': '#f2f6ff',
  'warrior-mail': '#f2f6ff',
  'warrior-greaves': '#f2f6ff',
  hide: '#dca46c',
  iron: '#c8b4ac',
  gem: '#ff8fc8',
  'health-potion': '#ff6b7a',
  'mana-potion': '#6ba8ff',
};
/** The strokes of a ring, outermost first: a boss's or bomber's in orange, and a player's, which hurts only enemies, in their cyan. */
const ENEMY_RING = [
  { width: 34, color: 0xff8c1a, alpha: 0.22, back: 17 },
  { width: 12, color: 0xff9f43, alpha: 0.6, back: 6 },
  { width: 4, color: 0xfff0b0, alpha: 1, back: 0 },
] as const;
/** How far from the middle of a player their weapon is drawn. */
const WEAPON_AT = 17;
const PLAYER_RING = [
  { width: 26, color: 0x1f9fe0, alpha: 0.2, back: 13 },
  { width: 8, color: 0x5ad1ff, alpha: 0.6, back: 4 },
  { width: 3, color: 0xe0f8ff, alpha: 1, back: 0 },
] as const;
/** The waves of the Google blaster's and the Fire staff's balls. */
const GOO_RING = [
  { width: 30, color: 0x2fbf71, alpha: 0.35, back: 15 },
  { width: 10, color: 0x35c94a, alpha: 0.8, back: 5 },
  { width: 3, color: 0xd8ffd0, alpha: 1, back: 0 },
] as const;
const FIRE_RING = [
  { width: 16, color: 0xff3b3b, alpha: 0.3, back: 8 },
  { width: 3, color: 0xffc93c, alpha: 0.9, back: 0 },
] as const;
/** A mage's skill. */
const NOVA_RING = [
  { width: 44, color: 0x8a2be2, alpha: 0.35, back: 22 },
  { width: 14, color: 0xff5ac8, alpha: 0.8, back: 7 },
  { width: 4, color: 0xfff0b0, alpha: 1, back: 0 },
] as const;
const BALLS: Partial<Record<WeaponKind, { color: number; core: number }>> = {
  wand: { color: 0xc38bff, core: 0xffffff },
  'storm-staff': { color: 0x5ad1ff, core: 0xffffff },
  'fire-staff': { color: 0xff8c1a, core: 0xfff0b0 },
  'google-blaster': { color: 0x35c94a, core: 0xd8ffd0 },
};
/** A sign's letters, in game pixels. Bold ones stay readable in so few pixels. */
const SIGN_FONT = { fontFamily: ['Trebuchet MS', 'Verdana', 'sans-serif'], fontWeight: 'bold' } as const;
const SIGN_PX = 10;
const LARGE_SIGN_PX = 15;
/** Enemies among the shooters with a picture of their own. */
const SHOOTER_FRAMES = ['sentry', 'bomber', 'guard', 'mage', 'hound', 'spitter', 'golem'] as const;
/** Directions a blast wave is drawn in. */
const WAVE_DIRECTIONS = 720;
/** An adventure's enemy that waits is drawn darker, and one that Frost rounds have slowed down bluish. */
const tintOf = (foe: PlacedFoe): number => (foe.awake === false ? 0x808080 : foe.slow ? 0x86c8ff : 0xffffff);
/** How high a thrown grenade is drawn above its path at mid-flight, in arena units. */
const GRENADE_ARC_HEIGHT = 24;
/** A blast ring starts this big and grows to the blast radius. */
const BLAST_START_RADIUS = 20;
/** How big a teleport is drawn, in arena units: a little more than where it takes a player. */
const PAD_RADIUS = 26;
/** Arena border thickness, in game pixels. */
const BORDER_PX = 4;

export interface Renderer {
  /** Draws the game as seen by the player in slot `you` (solo: the only player); `touch` picks the wording. */
  draw(state: GameState, you?: number, touch?: boolean, autoFire?: boolean): void;
  /** Touch mode fills the screen (exact fit) instead of using a whole-number zoom. */
  setTouchMode(on: boolean): void;
  /** What the start screen describes: Survival or Adventure, as selected in the lobby. */
  setStartGame(game: GameKind): void;
  /** Where on the map the viewer is pointing (cursor or finger), for the placement ghost; null: nowhere. */
  setPlacementAim(aim: Vec | null): void;
  /** The map point under the mouse, for descriptions of items on the ground; null: none (touch, or a menu is open). */
  setPointer(at: Vec | null): void;
  /** Sparks, lights, shaking and the coloured edge (see `src/effects/impact.ts`). */
  setImpact(view: ImpactView): void;
}

/**
 * One PixiJS drawing layer, used in immediate style: each frame `begin()`, then sprite and shape calls,
 * then `end()`. Sprites are pooled and reused in call order; inside a layer, sprites are below shapes.
 * Callers use arena units; the layer converts to game pixels (÷2).
 */
class Layer {
  readonly root = new Container();
  private readonly sprites = new Container();
  /** Shapes are drawn in arena units; the 0.5 scale maps them onto game pixels. */
  readonly g = new Graphics();
  private spriteCount = 0;

  constructor(private readonly frames: Record<FrameName, Texture>) {
    this.g.scale.set(1 / UNITS_PER_PIXEL);
    this.root.addChild(this.sprites, this.g);
  }

  begin(): void {
    this.spriteCount = 0;
    this.g.clear();
  }

  end(): void {
    this.sprites.children.forEach((s, i) => (s.visible = i < this.spriteCount));
  }

  /** A sprite centred on (x, y) in arena units, at one texture pixel per game pixel, turned by `turn`; one that looks to the left is mirrored instead of upside down. */
  sprite(frame: FrameName | Texture, x: number, y: number, alpha = 1, tint = 0xffffff, turn = 0): void {
    let s = this.sprites.children[this.spriteCount] as Sprite | undefined;
    if (!s) {
      s = new Sprite({ anchor: 0.5, roundPixels: true });
      this.sprites.addChild(s);
    }
    this.spriteCount++;
    s.texture = typeof frame === 'string' ? this.frames[frame] : frame;
    s.position.set(x / UNITS_PER_PIXEL, y / UNITS_PER_PIXEL);
    s.alpha = alpha;
    s.tint = tint;
    s.rotation = turn;
    s.scale.y = Math.cos(turn) < 0 ? -1 : 1;
  }

  /** A health bar: a faint full-width back with the filled share in boss violet, or `color` (arena units). */
  bar(x: number, y: number, w: number, h: number, share: number, color: string = COLORS.boss): void {
    this.g.rect(x, y, w, h).fill({ color, alpha: 0.25 });
    const filled = w * Math.max(0, Math.min(1, share));
    if (filled > 0) this.g.rect(x, y, filled, h).fill(color);
  }
}

/**
 * Creates the renderer: PixiJS draws the pixel-art world on `canvas` at 480×320 and CSS enlarges it
 * with sharp pixels; the HUD and screens are drawn sharp on `uiCanvas`, stacked on top at the same
 * size. Rejects if the renderer or the art can't load.
 */
export async function createRenderer(canvas: HTMLCanvasElement, uiCanvas: HTMLCanvasElement): Promise<Renderer> {
  const app = new Application();
  await app.init({
    canvas,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    resolution: 1,
    autoDensity: false,
    antialias: false,
    roundPixels: true,
    background: COLORS.border,
    autoStart: false,
    preference: 'webgl',
  });

  const sheetTexture: Texture = await Assets.load(sheetUrl);
  sheetTexture.source.scaleMode = 'nearest';
  const sheet = new Spritesheet(sheetTexture, atlas as unknown as SpritesheetData);
  await sheet.parse();
  const frames = sheet.textures as Record<FrameName, Texture>;
  for (const t of Object.values(frames)) t.source.scaleMode = 'nearest';

  // One player sprite per slot: the art itself for slot 1, hue-shifted copies (made once, here) for the rest.
  const playerFrames = new Map<number, Texture>();
  for (const [slot, hue] of Object.entries(SLOT_HUES)) {
    if (hue === 0) {
      playerFrames.set(Number(slot), frames.player);
      continue;
    }
    const filter = new ColorMatrixFilter();
    filter.hue(hue, false);
    const source = new Sprite(frames.player);
    source.filters = [filter];
    const texture = app.renderer.generateTexture({ target: source, resolution: 1, antialias: false });
    texture.source.scaleMode = 'nearest';
    playerFrames.set(Number(slot), texture);
    source.destroy();
  }

  const grey = new ColorMatrixFilter();
  grey.desaturate();
  const body = new Sprite(frames.player);
  body.filters = [grey];
  const bodyFrame = app.renderer.generateTexture({ target: body, resolution: 1, antialias: false });
  bodyFrame.source.scaleMode = 'nearest';
  body.destroy();

  const ui = createUi(uiCanvas);
  let placementAim: Vec | null = null;
  let impact: ImpactView = { sparks: [], lights: [], shake: { x: 0, y: 0 }, edge: null };

  // The game canvas: CSS size only, its drawing buffer stays 480×320 and the browser enlarges it without
  // smoothing. The UI canvas gets the same CSS size with a full-resolution buffer.
  // The room the game has: the page body minus its padding, which keeps clear of notches (safe areas).
  let touchMode = false;
  const available = () => {
    const body = document.body;
    const css = getComputedStyle(body);
    const px = (v: string) => Number.parseFloat(v) || 0;
    return {
      width: body.clientWidth - px(css.paddingLeft) - px(css.paddingRight),
      height: body.clientHeight - px(css.paddingTop) - px(css.paddingBottom),
    };
  };
  const resize = () => {
    const room = available();
    const zoom = fitZoom(room.width, room.height, touchMode);
    const cssWidth = Math.floor(VIEW_WIDTH * zoom);
    const cssHeight = Math.floor(VIEW_HEIGHT * zoom);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    ui.resize(cssWidth, cssHeight);
  };
  window.addEventListener('resize', resize);
  resize();

  // Floor: one tile repeated over the whole map (or the room you see), with a border strip along each of
  // its edges, all in game pixels. Rebuilt only when it changes.
  const floor = new Container();
  let floorKey = '';
  const drawFloor = (area: Rect, theme: Theme | null, tile: FrameName) => {
    const width = area.w / UNITS_PER_PIXEL;
    const height = area.h / UNITS_PER_PIXEL;
    const key = `${area.x},${area.y} ${width}x${height} ${theme} ${tile}`;
    if (key === floorKey) return;
    floorKey = key;
    for (const child of floor.removeChildren()) child.destroy();
    floor.position.set(area.x / UNITS_PER_PIXEL, area.y / UNITS_PER_PIXEL);
    floor.addChild(new TilingSprite({ texture: frames[tile], width, height }));
    for (const [x, y, w, h] of [
      [0, 0, width, BORDER_PX],
      [0, height - BORDER_PX, width, BORDER_PX],
      [0, 0, BORDER_PX, height],
      [width - BORDER_PX, 0, BORDER_PX, height],
    ] as const) {
      floor.addChild(new TilingSprite({ texture: frames[tileFrame('border', theme)], x, y, width: w, height: h }));
    }
  };

  // Small things that lie in a room of an adventure, made once for each room; some change their picture now and then.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const scenery = new Container();
  let sceneryRoom: Room | null = null;
  let moving: { thing: Thing; sprite: Sprite }[] = [];
  const drawScenery = (world: World | null, room: Room | null, ticks: number, camera: Vec) => {
    if (room !== sceneryRoom) {
      sceneryRoom = room;
      moving = [];
      for (const child of scenery.removeChildren()) child.destroy();
      for (const thing of world && room ? sceneryOf(world, room) : []) {
        const sprite = new Sprite({ texture: frames[thing.frames[0]], anchor: 0.5, x: thing.x / UNITS_PER_PIXEL, y: thing.y / UNITS_PER_PIXEL, roundPixels: true });
        if (thing.flip) sprite.scale.x = -1;
        scenery.addChild(sprite);
        if (thing.frames.length > 1) moving.push({ thing, sprite });
      }
    }
    for (const { thing, sprite } of moving) {
      if (thing.x < camera.x - 12 || thing.x > camera.x + SCREEN_WIDTH + 12 || thing.y < camera.y - 12 || thing.y > camera.y + SCREEN_HEIGHT + 12) continue;
      const texture = frames[frameAt(thing, ticks)];
      if (sprite.texture !== texture) sprite.texture = texture;
    }
  };
  // What drifts through its air.
  const air = new Graphics();
  air.scale.set(1 / UNITS_PER_PIXEL);
  const drawAir = (room: Room | null, ticks: number, camera: Vec, touch: boolean) => {
    air.clear();
    if (!room || calm.matches) return;
    for (const { x, y, size, color, alpha } of particlesAt(lookOf(room.theme), ticks, camera, touch)) {
      if (x < room.x || y < room.y || x > room.x + room.w - size || y > room.y + room.h - size) continue;
      air.rect(2 * Math.round(x / 2), 2 * Math.round(y / 2), size, size).fill({ color, alpha });
    }
  };

  // What the floor of a room is made of besides the usual one, in tiles. Rebuilt only when it changes.
  const ground = new Container();
  /** Lava and water, which flow. */
  let flowing: { tiles: TilingSprite; speed: number }[] = [];
  const drawFlow = (ticks: number) => {
    // By whole pixels, a few times a second.
    for (const { tiles, speed } of flowing) {
      const way = Math.floor((ticks / TICKS_PER_SECOND) * speed);
      tiles.tilePosition.set(way % tiles.texture.width, Math.floor(way / 2) % tiles.texture.height);
    }
  };
  let groundKey = '';
  const drawGround = (state: GameState, area: Rect | null) => {
    const there = area ? groundThere(state).filter(({ x }) => x >= area.x && x <= area.x + area.w) : [];
    // What appears in a fight comes first in the list, and is drawn last.
    const key = area ? `${area.x} ${there.length}` : '';
    if (key === groundKey) return;
    groundKey = key;
    for (const child of ground.removeChildren()) child.destroy();
    flowing = [];
    if (!area) return;
    for (const { kind, x, y, w, h } of [...there].reverse()) {
      const texture = frames[kind === 'thin-ice' ? 'ground-plate' : `ground-${kind}` as const];
      const tiles = new TilingSprite({ texture, x: Math.round(x / UNITS_PER_PIXEL), y: Math.round(y / UNITS_PER_PIXEL), width: Math.round(w / UNITS_PER_PIXEL), height: Math.round(h / UNITS_PER_PIXEL) });
      ground.addChild(tiles);
      if (kind === 'lava' || kind === 'water') flowing.push({ tiles, speed: kind === 'lava' ? 3 : 5 });
      // Lava and water also have an edge, which tells them from a floor of any colour.
      if (kind === 'lava' || kind === 'water') ground.addChild(new Graphics().rect(Math.round(x / UNITS_PER_PIXEL), Math.round(y / UNITS_PER_PIXEL), Math.round(w / UNITS_PER_PIXEL), Math.round(h / UNITS_PER_PIXEL)).stroke({ width: 2, color: kind === 'lava' ? 0x2a0804 : 0xa8dcf0, alignment: 1 }));
    }
    for (const v of theWorld()?.volcanoes ?? []) {
      if (v.x < area.x || v.x > area.x + area.w) continue;
      ground.addChild(new Sprite({ texture: frames.volcano, anchor: 0.5, x: Math.round(v.x / UNITS_PER_PIXEL), y: Math.round(v.y / UNITS_PER_PIXEL), roundPixels: true }));
    }
  };
  // Cracks in its plates, which grow until they break, and the holes they leave, which freeze over in the end.
  const cracks = new Layer(frames);
  const drawCracks = (state: GameState, camera: Vec) => {
    const { g } = cracks;
    for (const c of state.cracks) {
      const plate = theWorld()?.plates[c.plate];
      if (!plate || !plateThere(state, c.plate) || plate.x > camera.x + SCREEN_WIDTH || plate.x + plate.w < camera.x || plate.y > camera.y + SCREEN_HEIGHT || plate.y + plate.h < camera.y) continue;
      const middle = { x: plate.x + plate.w / 2, y: plate.y + plate.h / 2 };
      if (isHole(c)) {
        cracks.sprite('ground-hole', middle.x, middle.y);
        const over = Math.min(1, (CRACK_TICKS + HOLE_TICKS - c.ticks) / TICKS_PER_SECOND);
        if (over < 1) cracks.sprite('ground-plate', middle.x, middle.y, 0.7 * (1 - over));
        continue;
      }
      const done = Math.min(1, c.ticks / CRACK_TICKS);
      g.rect(plate.x, plate.y, plate.w, plate.h).fill({ color: 0x02060a, alpha: 0.1 + 0.3 * done });
      // From the middle outwards, each with a kink, other ones on every plate.
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.6 * Math.sin(c.plate * 2.3 + i * 4.7)) / 7) * 2 * Math.PI;
        const far = PLATE_SIZE * 0.68 * done;
        const inside = (r: number, turn: number): Vec => ({
          x: Math.max(plate.x + 2, Math.min(plate.x + plate.w - 2, middle.x + r * Math.cos(a + turn))),
          y: Math.max(plate.y + 2, Math.min(plate.y + plate.h - 2, middle.y + r * Math.sin(a + turn))),
        });
        const [kink, end] = [inside(far * 0.5, 0.35 * Math.sin(c.plate + i * 1.9)), inside(far, 0)];
        g.moveTo(middle.x, middle.y).lineTo(kink.x, kink.y).lineTo(end.x, end.y);
      }
      g.stroke({ width: 4, color: 0xe6f8ff, alpha: 0.9 });
    }
  };

  // Bottom to top: world (pickup, bullets, enemies, boss, shots, aim lines, aura), then the player and
  // its shield ring. Everything else is on the UI canvas.
  const world = new Layer(frames);
  const playerLayer = new Layer(frames);
  /** Flakes of ice around someone who is slowed down. */
  const drawFrosty = (foe: Vec & PlacedFoe, r: number) => {
    if (!foe.slow) return;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * Math.PI + foe.slow / 60;
      const p = { x: foe.x + Math.cos(a) * (r + 5), y: foe.y + Math.sin(a) * (r + 5) };
      for (const turn of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const [x, y] = [Math.cos(a + turn) * 4, Math.sin(a + turn) * 4];
        world.g.moveTo(p.x - x, p.y - y).lineTo(p.x + x, p.y + y);
      }
    }
    world.g.stroke({ width: 2, color: 0xe0f8ff, alpha: 0.9 });
  };
  /** The shield of a guard or the Frost King: a broad bow of ice in front of it, or its two halves hanging down at its sides while it is down. */
  const drawShield = (foe: Shooter | Boss, radius: number) => {
    // The king's is as much bigger as he is.
    const size = radius > SHOOTER_RADIUS ? 1.8 : 1;
    const facing = foe.facing ?? GUARD_WAITS_FACING;
    const r = radius + 7 * size;
    const bow = (from: number, to: number, look: { width: number; color: number; alpha: number }) =>
      world.g.moveTo(foe.x + r * Math.cos(from), foe.y + r * Math.sin(from)).arc(foe.x, foe.y, r, from, to).stroke(look);
    const waits = foe.awake === false;
    if (foe.shieldDown) {
      // They swing back as it comes up again.
      const aside = 1.5 * Math.min(1, foe.shieldDown / (SHIELD_DOWN_TICKS / 4));
      for (const side of [-1, 1]) {
        const [a, b] = [facing + side * aside, facing + side * (aside + SHIELD_ANGLE * 0.6)];
        bow(Math.min(a, b), Math.max(a, b), { width: 4 * size, color: 0x4b8199, alpha: 0.8 });
      }
      return;
    }
    bow(facing - SHIELD_ANGLE, facing + SHIELD_ANGLE, { width: 8 * size, color: waits ? 0x2b5a70 : 0x2f9fd0, alpha: 1 });
    bow(facing - SHIELD_ANGLE, facing + SHIELD_ANGLE, { width: 3 * size, color: waits ? 0x6f8794 : 0xe0f8ff, alpha: 1 });
  };
  /** The Frost King's walls: marked by a frame that fills up, and glowing with cracks of light just before they shatter. */
  const drawIceWalls = (state: GameState) => {
    for (const w of state.iceWalls) {
      if (!wallStands(w)) {
        const done = w.ticks / ICE_WALL_MARK_TICKS;
        const upright = w.h > w.w;
        glow.rect(w.x, w.y, w.w, w.h).fill({ color: 0x5ad1ff, alpha: 0.2 }).stroke({ width: 4, color: 0xa8ecff, alpha: 1 });
        // From the middle to both ends.
        if (upright) glow.rect(w.x, w.y + (w.h / 2) * (1 - done), w.w, w.h * done).fill({ color: 0xc9f3ff, alpha: 0.6 });
        else glow.rect(w.x + (w.w / 2) * (1 - done), w.y, w.w * done, w.h).fill({ color: 0xc9f3ff, alpha: 0.6 });
        continue;
      }
      if (!wallGlows(w)) continue;
      const done = 1 - (ICE_WALL_TICKS - w.ticks) / ICE_WALL_GLOW_TICKS;
      const beat = 0.5 + 0.5 * Math.sin(done * done * 40);
      glow.rect(w.x - 6, w.y - 6, w.w + 12, w.h + 12).stroke({ width: 6, color: 0xff6b8a, alpha: 0.4 + 0.5 * beat });
      glow.rect(w.x, w.y, w.w, w.h).fill({ color: 0xff8fa8, alpha: 0.25 + 0.45 * done * beat });
      // The ways its shards will fly.
      for (const { x, y, vx, vy } of shardsOf(w)) {
        const speed = Math.hypot(vx, vy);
        glow.moveTo(x, y).lineTo(x + (vx / speed) * 22 * done, y + (vy / speed) * 22 * done).stroke({ width: 3, color: 0xffc2d0, alpha: 0.8 });
      }
    }
  };
  /** A shard: a splinter of ice pointing where it flies, in a light that shows it is dangerous. */
  const drawShard = (shot: ShooterShot) => {
    const speed = Math.hypot(shot.vx, shot.vy) || 1;
    const [x, y] = [shot.vx / speed, shot.vy / speed];
    const tail = shotTail(shot);
    glow.moveTo(tail.x, tail.y).lineTo(shot.x, shot.y).stroke({ width: 16, color: 0xff4f7a, alpha: 0.4, cap: 'round' });
    const back = { x: tail.x + x * 5, y: tail.y + y * 5 };
    world.g.poly([shot.x + x * 3, shot.y + y * 3, back.x - y * 6, back.y + x * 6, tail.x - x * 3, tail.y - y * 3, back.x + y * 6, back.y - x * 6]).fill(0xe0f8ff).stroke({ width: 2, color: 0x1f7fae });
  };
  /** A burning circle: marked in orange with flames around it and a rock that grows as it falls, a flash, and the lava it leaves, on which a king's volcano stands. */
  const drawBurning = (c: FrostCircle, lasts: number) => {
    const { g } = cracks;
    const lies = c.ticks - FROST_MARK_TICKS;
    if (lies < 0) {
      const done = c.ticks / FROST_MARK_TICKS;
      glow.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0xff5a1a, alpha: 0.16 + 0.26 * done }).stroke({ width: 5, color: 0xffd24a, alpha: 1 });
      // Teeth pointing inwards: another shape than the marks of ice.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI;
        const at = (r: number, turn: number) => [c.x + r * Math.cos(a + turn), c.y + r * Math.sin(a + turn)] as const;
        glow.poly([...at(FROST_RADIUS, -0.11), ...at(FROST_RADIUS * (0.84 - 0.2 * done), 0), ...at(FROST_RADIUS, 0.11)]).fill({ color: 0xffd24a, alpha: 0.9 });
      }
      g.circle(c.x, c.y, 4 + 20 * done).fill({ color: 0x120608, alpha: 0.35 + 0.55 * done });
      return;
    }
    const alpha = Math.min(1, (lasts - lies) / TICKS_PER_SECOND);
    g.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0x6b1a0c, alpha }).stroke({ width: 4, color: 0x2a0804, alpha });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + c.x;
      const r = FROST_RADIUS * 0.82 * Math.sqrt((i + 0.5) / 11);
      const [x, y] = [c.x + r * Math.cos(a), c.y + r * Math.sin(a)];
      g.moveTo(x - 9 * Math.cos(a * 3), y - 9 * Math.sin(a * 3)).lineTo(x, y).lineTo(x + 11 * Math.cos(a * 5), y + 11 * Math.sin(a * 5));
    }
    g.stroke({ width: 5, color: 0xf0641a, alpha });
    if (c.volcano) {
      g.circle(c.x, c.y, 34).fill({ color: 0x3a3036, alpha }).stroke({ width: 4, color: 0x0b0d12, alpha });
      g.circle(c.x, c.y, 18).fill({ color: 0xffb02e, alpha }).stroke({ width: 4, color: 0xf0641a, alpha });
      // It swells before it throws again.
      const next = ((lies % VOLCANO_THROWS_TICKS) / VOLCANO_THROWS_TICKS) ** 3;
      glow.circle(c.x, c.y, 18 + 14 * next).fill({ color: 0xffd24a, alpha: 0.6 * next * alpha });
    }
    if (lies < 15) glow.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0xffc46b, alpha: 0.8 * (1 - lies / 15) });
  };
  /** A fireball: round, with a tail, and brighter than lava. */
  /** A mage's or the Google blaster's ball, and a faint streak for a warrior's gust. */
  const drawBall = (b: Bullet) => {
    if (!b.arm || b.arm === 'gust') {
      glow.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05).lineTo(b.x, b.y).stroke({ width: 4, color: 0xc9f3ff, alpha: 0.35, cap: 'round' });
      return;
    }
    const r = ARMS[b.arm].radius ?? BULLET_RADIUS;
    const { color, core } = BALLS[b.arm] ?? BALLS.wand!;
    glow.circle(b.x, b.y, r * (b.strong ? 1.9 : 1.4)).fill({ color, alpha: 0.35 });
    world.g.circle(b.x, b.y, r).fill(color).stroke({ width: 2, color: 0x0b0d12 });
    world.g.circle(b.x - r * 0.25, b.y - r * 0.3, r * 0.4).fill({ color: core, alpha: 0.85 });
  };
  /** A stab: blades that fan out over all it reaches, and fade. */
  const drawStab = (s: Stab) => {
    const { reach = 0, arc = 0 } = shapeOf(s);
    const fade = 1 - s.ageTicks / showTicks(s);
    if (s.whirl) {
      // Four blades that turn around the warrior, each with the trail it leaves.
      glow.circle(s.x, s.y, reach).fill({ color: 0xffc93c, alpha: 0.18 * fade });
      for (let blade = 0; blade < 4; blade++) {
        const a = Math.atan2(s.dy, s.dx) + (blade * Math.PI) / 2 + s.ageTicks * 0.22;
        for (const [r, width] of [[reach - 6, 10], [reach * 0.72, 7], [reach * 0.45, 5]] as const) {
          glow.moveTo(s.x + r * Math.cos(a - 1.1), s.y + r * Math.sin(a - 1.1)).arc(s.x, s.y, r, a - 1.1, a).stroke({ width, color: 0xff9f43, alpha: 0.5 * fade, cap: 'round' });
          glow.moveTo(s.x + r * Math.cos(a - 0.6), s.y + r * Math.sin(a - 0.6)).arc(s.x, s.y, r, a - 0.6, a).stroke({ width: width / 3, color: 0xfff0b0, alpha: fade, cap: 'round' });
        }
      }
      return;
    }
    const middle = Math.atan2(s.dy, s.dx);
    const half = (arc / 360) * Math.PI;
    const color = s.strong ? 0xff9f43 : 0x3b6fe0;
    glow.moveTo(s.x, s.y).arc(s.x, s.y, reach, middle - half, middle + half).lineTo(s.x, s.y).fill({ color, alpha: 0.16 * fade });
    for (let i = -2; i <= 2; i++) {
      const a = middle + (i / 2.4) * half;
      const [near, far] = [PLAYER_RADIUS + 6, reach * (1 - 0.06 * Math.abs(i))];
      const at = (r: number) => [s.x + r * Math.cos(a), s.y + r * Math.sin(a)] as const;
      glow.moveTo(...at(near)).lineTo(...at(far)).stroke({ width: 7, color, alpha: 0.7 * fade, cap: 'round' });
      glow.moveTo(...at(near)).lineTo(...at(far)).stroke({ width: 2, color: 0xe0f0ff, alpha: fade, cap: 'round' });
    }
  };
  const drawFireball = (shot: ShooterShot) => {
    const tail = shotTail(shot);
    glow.moveTo(tail.x, tail.y).lineTo(shot.x, shot.y).stroke({ width: 16, color: 0xff5a1a, alpha: 0.5, cap: 'round' });
    world.g.circle(shot.x, shot.y, 8).fill(0xff7a1a).stroke({ width: 2, color: 0x2a0804 });
    world.g.circle(shot.x, shot.y, 4).fill(0xfff3c0);
  };
  /** Circles of frost mages and the Frost King: marked with a ring that closes in, a flash when they strike, and the snow they leave. */
  const drawFrost = (state: GameState) => {
    const { g } = cracks;
    for (const c of state.frost) {
      if (c.fire !== undefined) {
        drawBurning(c, c.fire);
        continue;
      }
      const lies = c.ticks - FROST_MARK_TICKS;
      if (lies >= 0) {
        const alpha = Math.min(1, (FROST_SNOW_TICKS - lies) / TICKS_PER_SECOND);
        g.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0x566479, alpha }).stroke({ width: 4, color: 0x8fa1b8, alpha });
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4;
          const r = FROST_RADIUS * 0.94 * Math.sqrt((i + 0.5) / 26);
          g.rect(Math.round((c.x + r * Math.cos(a)) / 2) * 2, Math.round((c.y + r * Math.sin(a)) / 2) * 2, i % 3 === 0 ? 8 : 4, 4).fill({ color: i % 2 === 0 ? 0x6f7f96 : 0x445165, alpha });
        }
        if (lies < 15) {
          glow.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0xc9f3ff, alpha: 0.7 * (1 - lies / 15) });
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * 2 * Math.PI;
            const [from, to] = [FROST_RADIUS * 0.3, FROST_RADIUS * (0.7 + 0.3 * (lies / 15))];
            glow.moveTo(c.x + from * Math.cos(a), c.y + from * Math.sin(a)).lineTo(c.x + to * Math.cos(a), c.y + to * Math.sin(a)).stroke({ width: 5, color: 0xffffff, alpha: 1 - lies / 15 });
          }
        }
        continue;
      }
      const done = c.ticks / FROST_MARK_TICKS;
      glow.circle(c.x, c.y, FROST_RADIUS).fill({ color: 0xb18cff, alpha: 0.14 + 0.22 * done }).stroke({ width: 4, color: 0xd9c2ff, alpha: 1 });
      glow.circle(c.x, c.y, FROST_RADIUS * (1 - done)).stroke({ width: 3, color: 0xffffff, alpha: 0.9 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * Math.PI + done;
        glow.moveTo(c.x + FROST_RADIUS * Math.cos(a), c.y + FROST_RADIUS * Math.sin(a)).lineTo(c.x + FROST_RADIUS * 0.72 * Math.cos(a), c.y + FROST_RADIUS * 0.72 * Math.sin(a)).stroke({ width: 4, color: 0xd9c2ff, alpha: 0.9 });
      }
    }
  };
  /** Behind someone who dashes: where they have just been. */
  const drawDash = (p: Member) => {
    if (!p.dash) return;
    const way = (1 - p.dash.ticks / DASH_TICKS) * 150;
    for (const side of [-9, 0, 9]) {
      const [x, y] = [p.x - p.dash.y * side, p.y + p.dash.x * side];
      const far = way * (side === 0 ? 1 : 0.7);
      glow.moveTo(x, y).lineTo(x - p.dash.x * far, y - p.dash.y * far).stroke({ width: side === 0 ? 12 : 5, color: 0x5ad1ff, alpha: side === 0 ? 0.35 : 0.6, cap: 'round' });
    }
  };

  const layers = [cracks, world, playerLayer];
  // Shooter shots are light: drawn additively over the world, below the players.
  const glow = new Graphics();
  glow.scale.set(1 / UNITS_PER_PIXEL);
  glow.blendMode = 'add';
  // Walls: one tiled sprite per wall over a soft drop shadow, in game pixels (rounded, so the bricks
  // stay crisp). Rebuilt only when the layout changes, not every frame.
  const walls = new Container();
  let wallsKey = '';
  const drawWalls = (list: readonly Wall[], built: readonly BuiltWall[], ice: readonly Wall[], gates: readonly Gate[], openGates: readonly Gate[], theme: Theme | null) => {
    const keyOf = (l: readonly Wall[]) => l.map((w) => `${w.x},${w.y},${w.w},${w.h}`).join(';');
    const key = `${keyOf(list)}|${keyOf(built)}|${keyOf(ice)}|${keyOf(gates)}|${keyOf(openGates)}|${theme}`;
    if (key === wallsKey) return;
    wallsKey = key;
    for (const child of walls.removeChildren()) child.destroy();
    // Of an open gate its rails are left, flat on the floor.
    for (const { x, y, w, h } of openGates) walls.addChild(new TilingSprite({ texture: frames['gate-open'], x: Math.round(x / UNITS_PER_PIXEL), y: Math.round(y / UNITS_PER_PIXEL), width: Math.round(w / UNITS_PER_PIXEL), height: Math.round(h / UNITS_PER_PIXEL) }));
    // The players' walls in their own cyan bricks, so they can be told from the map's; doors and cracked walls likewise.
    for (const [w, tile] of [
      ...list.map((w) => [w, frames[tileFrame('wall', theme)]] as const),
      ...built.map((w) => [w, frames['wall-built']] as const),
      ...ice.map((w) => [w, frames['wall-ice']] as const),
      ...gates.map((w) => [w, w.opens === 'blast' ? frames['wall-cracked'] : w.opens === 'lever' ? frames.gate : frames.door] as const),
    ]) {
      const x = Math.round(w.x / UNITS_PER_PIXEL);
      const y = Math.round(w.y / UNITS_PER_PIXEL);
      const width = Math.round((w.x + w.w) / UNITS_PER_PIXEL) - x;
      const height = Math.round((w.y + w.h) / UNITS_PER_PIXEL) - y;
      walls.addChild(new Graphics().rect(x + 1, y + 1, width, height).fill({ color: 0x000000, alpha: 0.45 }));
      walls.addChild(new TilingSprite({ texture: tile, x, y, width, height }));
    }
    for (const { x, y, w, h, opens } of gates.filter((g) => g.opens !== 'blast' && g.opens !== 'lever')) {
      walls.addChild(new Sprite({ texture: opens === 'key' ? frames.lock : opens === 'puzzle' ? frames.jigsaw : frames.skull, anchor: 0.5, x: Math.round((x + w / 2) / UNITS_PER_PIXEL), y: Math.round((y + h / 2) / UNITS_PER_PIXEL), roundPixels: true }));
    }
  };

  // A room's signs: text on its floor. Made once for each room and kind of device.
  const signs = new Container();
  let signsKey = '';
  const drawSigns = (area: Rect | null, touch: boolean) => {
    const key = area ? `${area.x} ${touch}` : '';
    if (key === signsKey) return;
    signsKey = key;
    for (const child of signs.removeChildren()) child.destroy();
    if (!area) return;
    for (const { x, y, w, text, large, color } of theWorld()?.signs ?? []) {
      if (x < area.x || x > area.x + area.w) continue;
      const sign = new Text({
        text: signText(text, touch),
        resolution: 1,
        style: {
          ...SIGN_FONT,
          fontFamily: [...SIGN_FONT.fontFamily],
          fontSize: large ? LARGE_SIGN_PX : SIGN_PX,
          lineHeight: large ? 19 : 14,
          fill: color ?? (large ? '#f2f4f8' : '#b9c4dc'),
          align: 'center',
          wordWrap: true,
          wordWrapWidth: w / UNITS_PER_PIXEL,
        },
      });
      // Whole pixels, so that the letters stay sharp.
      sign.position.set(Math.round(x / UNITS_PER_PIXEL - sign.width / 2), Math.round(y / UNITS_PER_PIXEL - sign.height / 2));
      signs.addChild(sign);
    }
  };

  // An adventure's teleports and exit: on the floor, under everything that moves.
  const pads = new Graphics();
  pads.scale.set(1 / UNITS_PER_PIXEL);
  /** A yellow triangle with an exclamation mark in the middle of a teleport. */
  const drawWarning = ({ x, y }: Vec, alpha: number) => {
    pads.poly([x, y - 20, x + 20, y + 14, x - 20, y + 14]).fill({ color: COLORS.sign, alpha }).stroke({ width: 4, color: COLORS.signEdge, alpha, join: 'round' });
    pads.rect(x - 2, y - 8, 4, 12).rect(x - 2, y + 6, 4, 4).fill({ color: COLORS.signEdge, alpha });
  };
  const drawPads = (state: GameState, area: Rect) => {
    pads.clear();
    const world = theWorld();
    if (!world) return;
    const here = (p: Vec) => p.x >= area.x && p.x <= area.x + area.w && p.y >= area.y && p.y <= area.y + area.h;
    // Drawn from the time alone, so it moves alike on every screen.
    const turn = (state.runTicks % 90) / 90;
    for (const t of world.teleports) {
      if (!here(t)) continue;
      if (t.to === null) {
        pads.circle(t.x, t.y, PAD_RADIUS - 4).fill({ color: COLORS.arrival, alpha: 0.12 }).stroke({ width: 2, color: COLORS.arrival, alpha: 0.7 });
        continue;
      }
      const fighting = t.closedBy !== null && isClosed(state, t);
      if (leadsToBoss(state, t) && !fighting) {
        // To a boss: orange with a warning sign, breathing when it is open; a closed portal is dim and still.
        const open = !isClosed(state, t);
        const color = COLORS.danger;
        const radius = PAD_RADIUS + (t.portal === undefined ? 2 : 6);
        pads.circle(t.x, t.y, radius).fill({ color, alpha: open ? 0.3 : 0.1 }).stroke({ width: !open ? 3 : t.portal === undefined ? 4 : 6, color, alpha: open ? 1 : 0.5 });
        if (open) pads.circle(t.x, t.y, radius + 4 + 8 * turn).stroke({ width: 2, color, alpha: 0.7 * (1 - turn) });
        drawWarning(t, open ? 1 : 0.55);
        continue;
      }
      if (t.portal !== undefined) {
        // A portal is a violet ring with a star in it, which turns when it is open; before that it is grey and still.
        const open = !isClosed(state, t);
        const color = open ? COLORS.portal : COLORS.arrival;
        pads.circle(t.x, t.y, PAD_RADIUS + 4).fill({ color, alpha: open ? 0.22 : 0.1 }).stroke({ width: open ? 5 : 3, color, alpha: open ? 1 : 0.7 });
        pads.star(t.x, t.y, 6, PAD_RADIUS - 6, 7, open ? (turn * Math.PI) / 3 : 0).fill({ color, alpha: open ? 0.55 : 0.15 }).stroke({ width: 2, color, alpha: open ? 1 : 0.6 });
        if (open) pads.circle(t.x, t.y, 5 + 2 * Math.sin(turn * 2 * Math.PI)).fill({ color: 0xffffff, alpha: 0.9 });
        continue;
      }
      if (isClosed(state, t)) {
        // Closed: red, still, and barred.
        pads.circle(t.x, t.y, PAD_RADIUS).fill({ color: COLORS.enemy, alpha: 0.12 }).stroke({ width: 4, color: COLORS.enemy, alpha: 0.8 });
        const d = PAD_RADIUS * Math.SQRT1_2;
        pads.moveTo(t.x - d, t.y - d).lineTo(t.x + d, t.y + d).moveTo(t.x + d, t.y - d).lineTo(t.x - d, t.y + d).stroke({ width: 4, color: COLORS.enemy, alpha: 0.8 });
        continue;
      }
      pads.circle(t.x, t.y, PAD_RADIUS).fill({ color: COLORS.teleport, alpha: 0.18 }).stroke({ width: 4, color: COLORS.teleport });
      // Two rings running inwards.
      for (const k of [turn, (turn + 0.5) % 1]) pads.circle(t.x, t.y, PAD_RADIUS * (1 - k)).stroke({ width: 2, color: COLORS.teleport, alpha: 0.2 + 0.6 * k });
    }
    if (here(world.exit) && exitThere(state)) {
      const busy = exitLine(state) !== null;
      const glowing = 0.16 + (busy ? 0.14 : 0.06) * Math.sin(turn * 2 * Math.PI);
      pads.circle(world.exit.x, world.exit.y, EXIT_RADIUS).fill({ color: COLORS.exit, alpha: glowing }).stroke({ width: 4, color: COLORS.exit });
      pads.circle(world.exit.x, world.exit.y, EXIT_RADIUS - 10).stroke({ width: 2, color: COLORS.exit, alpha: 0.5 });
    }
  };

  // Everything on the map scrolls together: the scene is moved by the camera, in whole game pixels.
  const scene = new Container();
  scene.addChild(floor, scenery, ground, cracks.root, signs, pads, walls, air, world.root, glow, playerLayer.root);
  app.stage.addChild(scene);

  /**
   * How far each blast wave gets in every direction, worked out once: the ring is drawn only where it hurts, so the
   * places behind walls stay free. By where it began and which doors were open.
   */
  let reaches = new Map<string, Float64Array>();
  const drawWaves = (state: GameState, waves: readonly (BlastWave | PlayerWave)[], room: Rect, blocks: readonly Wall[], camera: Vec) => {
    const used = new Map<string, Float64Array>();
    for (const wave of waves) {
      const key = `${wave.x},${wave.y},${state.opened.join()},${blocks.length},${blockWalls(state).map((w) => `${w.x} ${w.y}`).join()},${state.iceWalls.filter(wallStands).map((w) => w.x).join()}`;
      const reach = reaches.get(key) ?? waveReach(wave, room, blocks, WAVE_DIRECTIONS);
      used.set(key, reach);
      const gone = 'owner' in wave ? undefined : wave.gone;
      drawRing(wave, !('owner' in wave) ? ENEMY_RING : wave.burst?.arm === 'google-blaster' ? GOO_RING : wave.burst ? (wave.burst.reach === NOVA_REACH ? NOVA_RING : FIRE_RING) : PLAYER_RING, (i) => reach[i]! >= wave.radius && !inParts(gone, ringDirection(i)), camera);
    }
    reaches = used;
  };

  /** Which of a ring's parts one of the drawn directions belongs to. */
  const ringDirection = (i: number) => Math.floor((i / WAVE_DIRECTIONS) * RING_DIRECTIONS);
  /** A ring where `shows` says so of each drawn direction. */
  const drawRing = (wave: Vec & { radius: number }, look: typeof PLAYER_RING | typeof ENEMY_RING | typeof GOO_RING | typeof FIRE_RING | typeof NOVA_RING, shows: (i: number) => boolean, camera: Vec) => {
    for (const { width, color, alpha, back } of look) {
      const r = Math.max(1, wave.radius - back);
      let drawing = false;
      for (let i = 0; i <= WAVE_DIRECTIONS; i++) {
        const a = (i / WAVE_DIRECTIONS) * 2 * Math.PI;
        const x = wave.x + r * Math.cos(a);
        const y = wave.y + r * Math.sin(a);
        const seen = shows(i % WAVE_DIRECTIONS) && x > camera.x - 40 && x < camera.x + SCREEN_WIDTH + 40 && y > camera.y - 40 && y < camera.y + SCREEN_HEIGHT + 40;
        if (seen) {
          if (drawing) glow.lineTo(x, y);
          else glow.moveTo(x, y);
        }
        drawing = seen;
      }
      glow.stroke({ width, color, alpha });
    }
  };
  /**
   * What players have thrown back at a boss. Each tick of a deflection adds a few degrees at a slightly different
   * distance: neighbours are joined to one line, so that it looks like a part of a ring.
   */
  const drawThrown = (rings: readonly ThrownRing[], camera: Vec) => {
    type Point = { direction: number; ring: ThrownRing };
    const points = rings.flatMap((ring) => ring.parts.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i): Point => ({ direction: from + i, ring }))));
    points.sort((a, b) => a.direction - b.direction);
    const at = ({ direction, ring }: Point, back = 0): Vec => ringPoint({ x: ring.x, y: ring.y, radius: Math.max(1, ring.radius - back) }, direction);
    const lines: Point[][] = [];
    for (const point of points) {
      const p = at(point);
      if (p.x < camera.x - 80 || p.x > camera.x + SCREEN_WIDTH + 80 || p.y < camera.y - 80 || p.y > camera.y + SCREEN_HEIGHT + 80) continue;
      const line = lines.find((l) => point.direction - l.at(-1)!.direction <= 2 && point.direction > l.at(-1)!.direction && distance(at(l.at(-1)!), p) < 40);
      if (line) line.push(point);
      else lines.push([point]);
    }
    for (const { width, color, alpha, back } of PLAYER_RING) {
      for (const line of lines) {
        line.forEach((point, i) => {
          const { x, y } = at(point, back);
          if (i === 0) glow.moveTo(x, y);
          else glow.lineTo(x, y);
        });
      }
      if (lines.length > 0) glow.stroke({ width, color, alpha });
    }
  };

  /** Lasers along these strips: `left` of their time, from 1 to 0. */
  const drawLasers = (strips: readonly Strip[], left: number) => {
    for (const { width, color, alpha } of [
      { width: 2, color: 0xff3b3b, alpha: 0.75 },
      { width: 1, color: 0xff8080, alpha: 0.8 },
      { width: 0.4, color: 0xffffff, alpha: 1 },
    ]) for (const { from, to, half } of strips) glow.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: width * half, color, alpha: alpha * (0.55 + 0.45 * left), cap: 'round' });
  };

  /** The warning of a strip: an outline with stripes across that run away from the start, filling up as `done` goes to 1. */
  const drawMarked = ({ from, to, half }: Strip, done: number, color: number, start: number) => {
    const a = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const [ux, uy, vx, vy] = [Math.cos(a), Math.sin(a), -Math.sin(a) * half, Math.cos(a) * half];
    glow.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 2 * half, color, alpha: 0.12 + 0.2 * done, cap: 'round' });
    glow.moveTo(from.x + vx, from.y + vy).lineTo(to.x + vx, to.y + vy).arc(to.x, to.y, half, a + Math.PI / 2, a - Math.PI / 2, true).lineTo(from.x - vx, from.y - vy).stroke({ width: 3, color, alpha: 0.95 });
    for (let d = start + ((done * 80) % 40); d < length; d += 40) {
      glow.moveTo(from.x + ux * d + vx, from.y + uy * d + vy).lineTo(from.x + ux * (d + 20) - vx, from.y + uy * (d + 20) - vy).stroke({ width: 3, color, alpha: 0.45 });
    }
  };

  /** A sentry's marked strip or its laser; a bomber that swells, and how far its ring will reach. */
  const drawShooterAttack = (foe: Shooter, room: Rect, blocks: readonly Wall[]) => {
    if (!foe.attack) return;
    if (foe.kind === 'spitter') {
      const swollen = 1 - foe.attack.ticks / SPITTER_SWELL_TICKS;
      const a = foe.attack.angle;
      glow.circle(foe.x, foe.y, SHOOTER_RADIUS + 10 * swollen).fill({ color: 0xff8c1a, alpha: 0.3 + 0.4 * swollen }).stroke({ width: 3, color: 0xffe0a0, alpha: 0.9 });
      for (const turn of [-FAN_HALF, FAN_HALF]) glow.moveTo(foe.x, foe.y).lineTo(foe.x + 90 * Math.cos(a + turn), foe.y + 90 * Math.sin(a + turn)).stroke({ width: 3, color: 0xffd24a, alpha: 0.7 });
      return;
    }
    const strip = sentryStrip(foe, room, blocks);
    if (strip) {
      if (sentryFires(foe)) drawLasers([strip], foe.attack.ticks / LASER_FIRE_TICKS);
      else drawMarked(strip, 1 - (foe.attack.ticks - LASER_FIRE_TICKS) / LASER_WARNING_TICKS, 0xff6b6b, SHOOTER_RADIUS);
      return;
    }
    const done = 1 - foe.attack.ticks / BOMBER_SWELL_TICKS;
    glow.circle(foe.x, foe.y, BOMB_REACH).fill({ color: 0xff8c1a, alpha: 0.05 + 0.08 * done }).stroke({ width: 3, color: 0xff9f43, alpha: 0.8 });
    glow.circle(foe.x, foe.y, SHOOTER_RADIUS + 16 * done + 3 * Math.sin(foe.attack.ticks)).fill({ color: 0xff8c1a, alpha: 0.35 + 0.4 * done }).stroke({ width: 3, color: 0xffe0a0, alpha: 0.9 });
  };

  /** A boss's `count` marked strips or lasers, also those it fires during another attack. */
  const drawBossLasers = (boss: Boss, room: Rect, blocks: readonly Wall[], count: number) => {
    const ticks = lasersOf(boss)?.ticks;
    if (ticks === undefined) return;
    const strips = laserStrips(boss, room, blocks, count);
    if (lasersOn(boss)) return drawLasers(strips, ticks / LASER_FIRE_TICKS);
    for (const strip of strips) drawMarked(strip, 1 - (ticks - LASER_FIRE_TICKS) / LASER_WARNING_TICKS, 0xff6b6b, BOSS_RADIUS);
  };

  /** A boss's attack: marked strips or lasers, gathering for a wave, or a charge. */
  const drawAttack = (boss: Boss, room: Rect, blocks: readonly Wall[], lasers: number) => {
    drawBossLasers(boss, room, blocks, lasers);
    if (!boss.attack) return;
    const { ticks, what, stage, to } = boss.attack;
    if (what === 'charge') {
      if (stage === 'marked' && to) drawMarked({ from: boss, to, half: BOSS_RADIUS }, 1 - ticks / CHARGE_WARNING_TICKS, 0xffd24a, BOSS_RADIUS);
      if (stage === 'running' && to) {
        // Streaks behind it.
        const a = boss.attack.angle;
        for (const side of [-26, -9, 9, 26]) {
          const [x, y] = [boss.x - Math.sin(a) * side, boss.y + Math.cos(a) * side];
          glow.moveTo(x - Math.cos(a) * 44, y - Math.sin(a) * 44).lineTo(x - Math.cos(a) * 110, y - Math.sin(a) * 110).stroke({ width: 4, color: 0xffd24a, alpha: 0.6 });
        }
      }
      return;
    }
    if (what === 'wave') {
      const left = Math.min(1, ticks / WAVE_WARNING_TICKS);
      for (const k of [left, (left + 0.5) % 1]) glow.circle(boss.x, boss.y, BOSS_RADIUS + 60 * k).stroke({ width: 5, color: 0xff9f43, alpha: 1 - 0.8 * k });
      glow.circle(boss.x, boss.y, BOSS_RADIUS).fill({ color: 0xffe0a0, alpha: 0.5 * (1 - left) });
    }
  };

  const drawWorld = (state: GameState, you: number | undefined, camera: { x: number; y: number }) => {
    const { pickup } = state;
    const me = viewer(state, you);
    const g = world.g;
    // First, so that the marks of attacks lie over them.
    for (const l of impact.lights) glow.circle(l.x, l.y, l.radius).fill({ color: 0xffffff, alpha: l.alpha });
    for (const s of impact.sparks) glow.rect(2 * Math.round((s.x - s.size / 2) / 2), 2 * Math.round((s.y - s.size / 2) / 2), s.size, s.size).fill({ color: s.color, alpha: s.alpha });

    if (pickup) {
      world.sprite(pickupFrame(pickup.kind), pickup.x, pickup.y);
      const pulse = 1 + 0.15 * Math.sin(pickup.ageTicks / 6);
      g.circle(pickup.x, pickup.y, PICKUP_RADIUS * 1.6 * pulse).stroke({ width: 2, color: PICKUP_COLORS[pickup.kind] });
    }

    if (state.game === 'adventure') {
      const inView = (p: Vec) => p.x > camera.x - 40 && p.x < camera.x + SCREEN_WIDTH + 40 && p.y > camera.y - 40 && p.y < camera.y + SCREEN_HEIGHT + 40;
      const pulse = 1 + 0.08 * Math.sin((state.runTicks / 60) * Math.PI);
      for (const { item, x, y } of itemsOnGround(state)) {
        const kind = itemOf(item)?.kind;
        if (!kind || !inView({ x, y })) continue;
        // It stays there for the others.
        const taken = staysThere(kind) && me !== undefined && (hasTaken(me, item) || (isWeapon(kind) && !canUse(me.role, kind)));
        world.sprite(itemFrame(kind), x, y, taken ? 0.35 : 1);
        if (!taken) g.circle(x, y, 21 * pulse).stroke({ width: 2, color: ITEM_COLORS[kind], alpha: 0.55 });
      }
      for (const p of theWorld()?.shops ?? []) {
        if (!inView(p)) continue;
        world.sprite('shop', p.x, p.y);
        g.circle(p.x, p.y, 42 * pulse).stroke({ width: 2, color: ITEM_COLORS.key, alpha: 0.55 });
      }
      for (const p of theWorld()?.craftsmen ?? []) {
        if (!inView(p)) continue;
        world.sprite(crafterFrame(p.role), p.x, p.y);
        g.circle(p.x, p.y, 42 * pulse).stroke({ width: 2, color: ITEM_COLORS['power-core'], alpha: 0.55 });
      }
      // Coins: a big pile shows several.
      for (const c of state.coins) {
        if (!inView(c)) continue;
        if (c.value >= 20) {
          world.sprite('coin', c.x - 7, c.y + 5);
          world.sprite('coin', c.x + 7, c.y + 5);
        }
        world.sprite('coin', c.x, c.y - (c.value >= 20 ? 5 : 0));
      }
      // Burning dynamite: a ring that closes in, blinking faster towards the end.
      for (const f of state.fuses) {
        if (!inView(f)) continue;
        world.sprite('item-dynamite', f.x, f.y);
        const left = f.ticks / FUSE_TICKS;
        g.circle(f.x, f.y, 18 + 30 * left).stroke({ width: 3, color: ITEM_COLORS.dynamite, alpha: 0.8 });
        if (Math.floor(f.ticks / (left > 0.4 ? 12 : 5)) % 2 === 0) glow.circle(f.x + 7, f.y - 11, 6).fill({ color: 0xffd27a, alpha: 0.9 });
      }
    }

    // Turrets, and a health bar over each damaged turret and built wall.
    for (const t of state.turrets) {
      world.sprite('turret', t.x, t.y);
      if (t.hp < TURRET_HP) world.bar(t.x - 16, t.y - TURRET_RADIUS - 9, 32, 4, t.hp / TURRET_HP, COLORS.built);
    }
    for (const w of state.builtWalls) {
      if (w.hp < BUILT_WALL_HP) world.bar(w.x + w.w / 2 - 20, w.y - 9, 40, 4, w.hp / BUILT_WALL_HP, COLORS.built);
    }

    // Piercing bullets (2 damage) use the bigger pink sprite; the hit radius is the same for all bullets.
    for (const b of state.bullets) if (b.arm) drawBall(b);
    else world.sprite(b.strong ? 'bullet-strong' : b.damage > 1 ? 'bullet-piercing' : 'bullet', b.x, b.y);

    // Highest tier first, so a small enemy overlapping a big one stays visible.
    const byTier = [...state.enemies].sort((a, b) => b.tier - a.tier);
    for (const e of byTier) {
      const frame = e.kind === 'runner' ? runnerFrame(e.tier) : e.kind === 'snowball' ? snowballFrame(e.tier) : e.kind === 'small-snowball' ? e.kind : enemyFrame(e.tier);
      // Small snowballs that can't hurt yet are see-through.
      world.sprite(frame, e.x, e.y, e.harmless ? 0.5 : 1, tintOf(e));
      drawFrosty(e, enemyRadius(e.tier));
    }

    // Shooters, with one dot under each for every hit it can still take, when that is 2 or more. Those of the volcano have a bar once they are hurt.
    for (const sh of state.shooters) {
      world.sprite(SHOOTER_FRAMES.find((kind) => kind === sh.kind) ?? 'shooter', sh.x, sh.y, 1, tintOf(sh));
      if (sh.kind === 'guard') drawShield(sh, SHOOTER_RADIUS);
      drawFrosty(sh, SHOOTER_RADIUS);
      if (isFireKind(sh.kind)) {
        const full = theWorld()?.enemies[sh.id ?? -1]?.hits ?? sh.hp;
        if (sh.hp < full) world.bar(sh.x - 16, sh.y - SHOOTER_RADIUS - 11, 32, 5, sh.hp / full, COLORS.enemy);
        continue;
      }
      if (sh.hp < 2) continue;
      const left = sh.x - ((sh.hp - 1) * PIP_SPACING) / 2;
      for (let i = 0; i < sh.hp; i++) world.sprite('pip', left + i * PIP_SPACING, sh.y + SHOOTER_RADIUS + 5);
    }

    const adventure = state.game === 'adventure' ? theWorld() : null;
    const focus = me && viewFocus(state, me);
    const room = adventure && focus && roomAt(adventure, focus);
    const b = focus ? bossNear(state, focus) : state.boss;
    if (adventure && room) {
      const index = adventure.rooms.indexOf(room);
      const blocks = withIceWalls(withMoreWalls(roomWallsWith(adventure, index, state.opened), blockWalls(state, index)), state.iceWalls);
      drawIceWalls(state);
      const inside = (p: Vec) => p.x >= room.x && p.x <= room.x + room.w;
      if (b) drawAttack(b, room, blocks, rulesOf(state).boss.lasers);
      for (const foe of state.shooters) if (inside(foe)) drawShooterAttack(foe, room, blocks);
      drawWaves(state, [...state.waves, ...state.playerWaves].filter(inside), room, blocks, camera);
      drawThrown(state.thrown.filter(inside), camera);
      // Where called enemies are about to appear: a ring that closes in, and a cross.
      for (const c of state.coming) {
        const at = comingAt(adventure, c);
        if (!at || !inside(at)) continue;
        g.circle(at.x, at.y, 14 + 30 * (c.ticks / COMING_TICKS)).stroke({ width: 3, color: COLORS.enemy, alpha: 0.9 });
        g.moveTo(at.x - 9, at.y - 9).lineTo(at.x + 9, at.y + 9).moveTo(at.x + 9, at.y - 9).lineTo(at.x - 9, at.y + 9).stroke({ width: 4, color: COLORS.enemy });
      }
    }
    if (b) {
      const kind = adventure?.enemies[b.id ?? -1]?.kind;
      world.sprite(isSpecialKind(kind) ? kind : 'boss', b.x, b.y, 1, tintOf(b));
      if (b.facing !== undefined) drawShield(b, BOSS_RADIUS);
      drawFrosty(b, BOSS_RADIUS);
      if (b.attack?.stage === 'stunned') {
        // Stars going round its head.
        const turn = (b.attack.ticks / STUNNED_TICKS) * 4 * Math.PI;
        for (let i = 0; i < 4; i++) g.star(b.x + 34 * Math.cos(turn + (i * Math.PI) / 2), b.y - 30 + 11 * Math.sin(turn + (i * Math.PI) / 2), 5, 8, 4).fill(0xffe66d);
      }
      // An arena's boss has the large bar at the top of the screen instead.
      if (!adventure || !isSpecialBoss(b)) world.bar(b.x - 40, b.y - BOSS_RADIUS - 14, 80, 6, b.hp / b.maxHp);
    }

    for (const shot of state.bossShots) world.sprite('boss-shot', shot.x, shot.y);

    // Grenades in flight: lifted on a small arc, for looks only (they land where they are headed).
    for (const gr of state.grenades) {
      const t = Math.min(1, gr.ageTicks / GRENADE_FLIGHT_TICKS);
      world.sprite('grenade', gr.x, gr.y - Math.sin(Math.PI * t) * GRENADE_ARC_HEIGHT);
    }

    // Blasts: a bright ring growing quickly to the blast's full reach and fading out.
    for (const b of state.blasts) {
      const t = b.ageTicks / BLAST_SHOW_TICKS;
      const r = BLAST_START_RADIUS + (GRENADE_BLAST_RADIUS - BLAST_START_RADIUS) * Math.min(1, t * 1.6);
      const fade = 1 - t;
      // A bright flash for the first few frames (additive light needs a strong alpha to read on the dark floor).
      if (t < 0.3) glow.circle(b.x, b.y, r * 0.8).fill({ color: 0xffd27a, alpha: 0.85 * (1 - t / 0.3) });
      glow.circle(b.x, b.y, r).stroke({ width: 12, color: 0xff8c1a, alpha: 0.5 * fade });
      glow.circle(b.x, b.y, r).stroke({ width: 3, color: 0xffe0a0, alpha: 0.95 * fade });
    }

    // Laser shots: a red flash over the whole screen at first, and a beam from the firing player to
    // everything it hit, a wide red glow around a white-hot core, fading out.
    for (const beam of state.laserBeams) {
      const t = beam.ageTicks / LASER_SHOW_TICKS;
      const fade = 1 - t;
      if (t < 0.3) glow.rect(camera.x, camera.y, SCREEN_WIDTH, SCREEN_HEIGHT).fill({ color: 0xff5050, alpha: 0.35 * (1 - t / 0.3) });
      for (const target of beam.targets) {
        glow.moveTo(beam.x, beam.y).lineTo(target.x, target.y).stroke({ width: 10, color: 0xff3b3b, alpha: 0.6 * fade });
        glow.moveTo(beam.x, beam.y).lineTo(target.x, target.y).stroke({ width: 3, color: 0xffe0e0, alpha: fade });
      }
    }

    for (const s of state.stabs) drawStab(s);

    // Laser bots' shots: a thin beam in the players' colour that fades.
    for (const { from, to, ageTicks } of state.botShots) {
      const fade = 1 - ageTicks / BOT_SHOT_SHOW_TICKS;
      glow.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 8, color: 0x1f9fe0, alpha: 0.5 * fade, cap: 'round' });
      glow.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 3, color: 0xe0f8ff, alpha: fade, cap: 'round' });
    }

    // Each shooter shot: a short segment of light from tail to head, a wide faint glow around a bright core.
    for (const shot of state.shooterShots) {
      if (shot.fire) {
        drawFireball(shot);
        continue;
      }
      if (shot.shard) {
        drawShard(shot);
        continue;
      }
      const tail = shotTail(shot);
      for (const { width, color, alpha } of SHOT_GLOW) {
        glow.moveTo(tail.x, tail.y).lineTo(shot.x, shot.y).stroke({ width, color, alpha, cap: 'round' });
      }
      glow.circle(shot.x, shot.y, 1.6).fill({ color: 0xffffff, alpha: 0.9 });
    }

    // Aim lines, only for your own character: they show where your shots will go.
    if (me && isActive(me)) {
      const aimLine = (dir: { x: number; y: number }, width: number, alpha: number) => {
        g.moveTo(me.x + dir.x * (PLAYER_RADIUS + 4), me.y + dir.y * (PLAYER_RADIUS + 4))
          .lineTo(me.x + dir.x * (PLAYER_RADIUS + 34), me.y + dir.y * (PLAYER_RADIUS + 34))
          .stroke({ width, color: COLORS.aim, alpha });
      };
      aimLine(me.aimDir, 4, 0.45);
      for (const angle of state.progress.cannons) aimLine(cannonDir(me.aimDir, angle), 2, 0.3);
    }

    // The viewer's placement ghost: green where it can go, red where it can't.
    if (me?.placing && placementAim) {
      const turret = me.placing === 'turret';
      if (turret ? state.phase === 'playing' && !state.paused && isActive(me) : state.paused) {
        const ok = turret ? turretFits(state, placementAim, me) : wallFits(state, wallGhost(me, placementAim));
        const color = ok ? COLORS.shield : COLORS.enemy;
        if (turret) {
          g.circle(placementAim.x, placementAim.y, TURRET_RADIUS).fill({ color, alpha: 0.35 }).stroke({ width: 2, color });
        } else {
          const w = wallGhost(me, placementAim);
          g.rect(w.x, w.y, w.w, w.h).fill({ color, alpha: 0.35 }).stroke({ width: 2, color });
        }
      }
    }

    // An adventure's dead: grey and see-through, under everyone who is alive.
    if (state.game === 'adventure') for (const p of state.players.filter(isDead)) playerLayer.sprite(bodyFrame, p.x, p.y, 0.6);

    // Every player still in the run, tinted by slot; yours is drawn last so it stays on top.
    const players = state.players.filter(isActive).sort((a, b) => Number(a === me) - Number(b === me));
    for (const p of players) {
      if (p.speedBoostTicks > 0) {
        g.circle(p.x, p.y, PLAYER_RADIUS + 11).stroke({ width: 2, color: COLORS.speed, alpha: 0.45 });
      }
      drawDash(p);
      const flicker = !p.dash && p.invulnerableTicks > 0 && Math.floor(p.invulnerableTicks / 4) % 2 === 0;
      playerLayer.sprite(playerFrames.get(p.slot) ?? frames.player, p.x, p.y, flicker ? 0.35 : 1);
      if (state.game === 'adventure') playerLayer.sprite(itemFrame(p.weapon), p.x + p.aimDir.x * WEAPON_AT, p.y + p.aimDir.y * WEAPON_AT, flicker ? 0.35 : 1, 0xffffff, Math.atan2(p.aimDir.y, p.aimDir.x));
      if (p.shielded) {
        playerLayer.g.circle(p.x, p.y, PLAYER_RADIUS + 6).stroke({ width: 4, color: COLORS.shield });
      }
      if (state.game === 'adventure' && countOf(p, 'laser-bot') > 0) {
        const bot = botAt(p, state.runTicks);
        playerLayer.sprite('laser-bot', bot.x, bot.y);
      }
    }
  };

  return {
    setPlacementAim(aim) {
      placementAim = aim;
    },
    setPointer: (at) => ui.setPointer(at),
    setImpact(view) {
      impact = view;
      ui.setEdge(view.edge);
    },
    setStartGame: (game) => ui.setStartGame(game),
    setTouchMode(on) {
      if (on === touchMode) return;
      touchMode = on;
      resize();
    },
    draw(state, you, touch, autoFire) {
      for (const l of layers) l.begin();
      glow.clear();
      // Of an adventure only the room you are in is drawn.
      const me = viewer(state, you);
      const focus = me ? viewFocus(state, me) : { x: 0, y: 0 };
      const area = areaAt(state, focus);
      const world = state.game === 'adventure' ? theWorld() : null;
      const room = world && roomAt(world, focus);
      const theme = room?.theme ?? null;
      // Nothing of a room is on the start screen, and no part of this is in Survival.
      const shown = room && state.phase !== 'start' ? room : null;
      const clock = calm.matches ? 0 : state.runTicks;
      const camera = screenCamera(state, you);
      drawFloor(area, theme, shown ? `floor-${lookOf(theme)}` : 'floor');
      drawScenery(world, shown, clock, camera);
      drawGround(state, shown);
      drawFlow(clock);
      drawSigns(shown, touch ?? false);
      drawAir(shown, state.runTicks, camera, touch ?? false);
      pads.visible = world !== null;
      if (world) drawPads(state, area);
      if (world && state.phase !== 'start') {
        drawCracks(state, camera);
        drawFrost(state);
        if (room) drawPuzzles(state, world, world.rooms.indexOf(room), cracks, layers[1]!);
      }
      // Only the picture shakes: the camera, and with it aiming, names and bars, stays.
      scene.position.set((impact.shake.x - camera.x) / UNITS_PER_PIXEL, (impact.shake.y - camera.y) / UNITS_PER_PIXEL);
      // The start screen shows only the floor behind its overlay, as before.
      const gatesHere = (open: boolean) => (world?.gates ?? []).filter((gate, i) => gate.x >= area.x && gate.x < area.x + area.w && state.opened.includes(i) === open);
      const gates = gatesHere(false);
      drawWalls(state.phase === 'start' ? [] : (room?.walls ?? state.walls), state.phase === 'start' ? [] : state.builtWalls, state.iceWalls.filter((w) => wallStands(w) && w.x >= area.x && w.x < area.x + area.w), gates, state.phase === 'start' ? [] : gatesHere(true).filter((g) => g.opens === 'lever'), theme);
      if (state.phase !== 'start') drawWorld(state, you, camera);
      for (const l of layers) l.end();
      app.render();
      ui.draw(state, you, touch, autoFire);
    },
  };
}
