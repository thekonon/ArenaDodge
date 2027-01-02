import { BOSS_RADIUS, BOSS_SHOT_RADIUS, BULLET_RADIUS, PICKUP_RADIUS, PLAYER_RADIUS, SHOOTER_RADIUS, TURRET_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { PRESS_RADIUS, TARGET_RADIUS } from '../adventure/puzzlePlan';
import { BLOCK_SIZE, PLATE_SIZE, type ItemKind, type Theme } from '../adventure/room';
import type { EnemyTier, PickupKind, PlayerRole } from '../game/types';

/** Arena units per game pixel: the game draws at 480×320 for a 960×640 arena. */
export const UNITS_PER_PIXEL = 2;

/** A piercing bullet is drawn larger than its hit circle so it stands out (radius 6 units). */
export const PIERCING_DRAW_RADIUS = 6;

/** Pixel size of a sprite whose circle has radius `r` arena units: as wide as the circle. */
const px = (r: number) => (2 * r) / UNITS_PER_PIXEL;

export const enemyFrame = (tier: EnemyTier) => `enemy-${tier}` as const;
export const pickupFrame = (kind: PickupKind) => `pickup-${kind}` as const;
export const runnerFrame = (tier: EnemyTier) => `runner-${tier}` as const;
export const snowballFrame = (tier: EnemyTier) => `snowball-${tier}` as const;
/** The tile of a room's floor, edge or walls in its theme. */
export const tileFrame = <T extends 'floor' | 'border' | 'wall'>(tile: T, theme: Theme | null | undefined) => (theme ? (`${tile}-${theme}` as const) : tile);
/** The craftsman, or the crafter of a class. */
export const crafterFrame = (role: PlayerRole | null) => (role === null ? 'craftsman' : (`crafter-${role}` as const));
export const itemFrame = (kind: ItemKind | 'level') => `item-${kind}` as const;

/**
 * Every frame in the sprite sheet, with its size in pixels. The atlas (sprites.json) must match this
 * table exactly; a unit test checks it, so art edits can't silently change sizes.
 */
export const FRAME_SIZES = {
  player: px(PLAYER_RADIUS),
  'enemy-1': px(enemyRadius(1)),
  'enemy-2': px(enemyRadius(2)),
  'enemy-3': px(enemyRadius(3)),
  'enemy-4': px(enemyRadius(4)),
  boss: px(BOSS_RADIUS),
  'laser-boss': px(BOSS_RADIUS),
  'wave-boss': px(BOSS_RADIUS),
  'charge-boss': px(BOSS_RADIUS),
  'main-boss': px(BOSS_RADIUS),
  'frost-king': px(BOSS_RADIUS),
  'volcano-king': px(BOSS_RADIUS),
  shooter: px(SHOOTER_RADIUS),
  sentry: px(SHOOTER_RADIUS),
  bomber: px(SHOOTER_RADIUS),
  'runner-1': px(enemyRadius(1)),
  'runner-2': px(enemyRadius(2)),
  'runner-3': px(enemyRadius(3)),
  'runner-4': px(enemyRadius(4)),
  'snowball-1': px(enemyRadius(1)),
  'snowball-2': px(enemyRadius(2)),
  'snowball-3': px(enemyRadius(3)),
  'snowball-4': px(enemyRadius(4)),
  'small-snowball': px(enemyRadius(1)),
  guard: px(SHOOTER_RADIUS),
  mage: px(SHOOTER_RADIUS),
  hound: px(SHOOTER_RADIUS),
  spitter: px(SHOOTER_RADIUS),
  golem: px(SHOOTER_RADIUS),
  pip: 2,
  'pickup-shield': px(PICKUP_RADIUS),
  'pickup-rapidFire': px(PICKUP_RADIUS),
  'pickup-speed': px(PICKUP_RADIUS),
  'pickup-grenade': px(PICKUP_RADIUS),
  'pickup-laser': px(PICKUP_RADIUS),
  /** A grenade in flight (drawing only; it has no hit circle). */
  grenade: 5,
  bullet: px(BULLET_RADIUS),
  'bullet-piercing': px(PIERCING_DRAW_RADIUS),
  'bullet-strong': px(PIERCING_DRAW_RADIUS),
  'boss-shot': px(BOSS_SHOT_RADIUS),
  floor: 16,
  border: 8,
  /** An adventure's floors, edges and walls: of each theme, and the floor of a room without one. */
  'floor-hall': 64,
  'floor-laser': 64,
  'floor-blast': 64,
  'floor-grass': 64,
  'floor-frost': 64,
  'floor-fort': 64,
  'floor-lava': 64,
  'border-laser': 8,
  'border-blast': 8,
  'border-grass': 8,
  'border-frost': 8,
  'border-fort': 8,
  'border-lava': 8,
  'wall-laser': 20,
  'wall-blast': 20,
  'wall-grass': 20,
  'wall-frost': 20,
  'wall-fort': 20,
  'wall-lava': 20,
  /** One wall tile, repeated along each wall (one wall thickness square). */
  wall: 10,
  /** The same for a wall a player built. */
  'wall-built': 10,
  /** The same for a wall of the Frost King. */
  'wall-ice': 10,
  turret: px(TURRET_RADIUS),
  /** An adventure's items, on the ground and in the inventory. */
  'item-speed': 12,
  'item-attack-speed': 12,
  'item-key': 12,
  'item-dynamite': 12,
  'item-turret': 12,
  'item-letter': 12,
  'item-heart': 12,
  'item-piercing': 12,
  'item-shield': 12,
  'item-damage': 12,
  'item-life': 12,
  'item-heavy-rounds': 12,
  'item-laser-bot': 12,
  'item-blast-wave': 12,
  'item-ring-cannon': 12,
  'item-dash': 12,
  'item-ricochet': 12,
  'item-frost-rounds': 12,
  'item-steel': 12,
  'item-crystal': 12,
  'item-feather': 12,
  'item-master-rounds': 12,
  'item-power-core': 12,
  'item-winged-boots': 12,
  'item-snowshoes': 12,
  'item-plate-armour': 12,
  'item-guardian-helmet': 12,
  'item-heat-cloak': 12,
  'item-obsidian-boots': 12,
  'item-pistol': 12,
  'item-shotgun': 12,
  'item-sniper-rifle': 12,
  'item-wand': 12,
  'item-storm-staff': 12,
  'item-fire-staff': 12,
  'item-knife': 12,
  'item-sword': 12,
  'item-spear': 12,
  'item-google-blaster': 12,
  'item-leather-cap': 12,
  'item-shoulder-pads': 12,
  'item-leather-vest': 12,
  'item-leather-boots': 12,
  'item-hunter-hood': 12,
  'item-hunter-cloak': 12,
  'item-hunter-coat': 12,
  'item-hunter-boots': 12,
  'item-mage-hat': 12,
  'item-mage-mantle': 12,
  'item-mage-robe': 12,
  'item-mage-shoes': 12,
  'item-warrior-helm': 12,
  'item-warrior-pauldrons': 12,
  'item-warrior-mail': 12,
  'item-warrior-greaves': 12,
  'item-hide': 12,
  'item-iron': 12,
  'item-gem': 12,
  'item-health-potion': 12,
  'item-mana-potion': 12,
  /** A character level, in shops. */
  'item-level': 12,
  /** A laser bot flying around its owner (drawing only). */
  'laser-bot': 8,
  /** An adventure's money on the ground, and the stall of a shop. */
  coin: 8,
  shop: 28,
  craftsman: 28,
  /** The crafters of the classes. */
  'crafter-hunter': 28,
  'crafter-mage': 28,
  'crafter-warrior': 28,
  /** Wall tiles for cracked walls and doors, and what is in the middle of a door: a lock, or a skull when it opens for a cleared room. */
  'wall-cracked': 10,
  door: 10,
  lock: 8,
  skull: 8,
  /** The same for a door that a puzzle opens; gates of levers are tiles too, closed or open. */
  jigsaw: 8,
  gate: 10,
  'gate-open': 10,
  /** The parts of puzzles. */
  'puzzle-plate': px(PRESS_RADIUS),
  'puzzle-plate-lit': px(PRESS_RADIUS),
  target: px(TARGET_RADIUS),
  'target-lit': px(TARGET_RADIUS),
  block: px(BLOCK_SIZE / 2),
  spot: px(BLOCK_SIZE / 2),
  lever: 16,
  'lever-on': 16,
  /** What the ground is made of: tiles of snow and ice, a whole plate of breaking ice, and the hole it leaves. */
  'ground-snow': 32,
  'ground-ice': 32,
  'ground-plate': px(PLATE_SIZE / 2),
  'ground-hole': px(PLATE_SIZE / 2),
  'ground-lava': 32,
  'ground-water': 32,
  /** A volcano with its slope; only its crater is lava. */
  volcano: 64,
  /** Small things that lie in an adventure's rooms; those with numbers move. */
  'laser-cable': 12,
  'laser-vent': 12,
  'laser-lens': 12,
  'laser-scrap': 12,
  'laser-lamp-1': 12,
  'laser-lamp-2': 12,
  'blast-coal': 12,
  'blast-scorch': 12,
  'blast-bolts': 12,
  'blast-shards': 12,
  'blast-ember-1': 12,
  'blast-ember-2': 12,
  'grass-flowers': 12,
  'grass-bells': 12,
  'grass-mushrooms': 12,
  'grass-stone': 12,
  'grass-clover': 12,
  'grass-tuft-1': 12,
  'grass-tuft-2': 12,
  'frost-heap': 12,
  'frost-icicles': 12,
  'frost-twig': 12,
  'frost-pebbles': 12,
  'frost-crystal-1': 12,
  'frost-crystal-2': 12,
  'fort-rubble': 12,
  'fort-bones': 12,
  'fort-banner': 12,
  'fort-jar': 12,
  'fort-moss': 12,
  'fort-candle-1': 12,
  'fort-candle-2': 12,
  'lava-ash': 12,
  'lava-obsidian': 12,
  'lava-bones': 12,
  'lava-slag': 12,
  'lava-crack-1': 12,
  'lava-crack-2': 12,
  'hall-pebbles': 12,
  'hall-cracks': 12,
  'hall-moss': 12,
  'hall-chips': 12,
  'hall-candle-1': 12,
  'hall-candle-2': 12,
} as const;

export type FrameName = keyof typeof FRAME_SIZES;
