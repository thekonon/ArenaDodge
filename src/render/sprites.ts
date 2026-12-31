import { BOSS_RADIUS, BOSS_SHOT_RADIUS, BULLET_RADIUS, PICKUP_RADIUS, PLAYER_RADIUS, SHOOTER_RADIUS, TURRET_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import type { ItemKind } from '../adventure/room';
import type { EnemyTier, PickupKind } from '../game/types';

/** Arena units per game pixel: the game draws at 480×320 for a 960×640 arena. */
export const UNITS_PER_PIXEL = 2;

/** A piercing bullet is drawn larger than its hit circle so it stands out (radius 6 units). */
export const PIERCING_DRAW_RADIUS = 6;

/** Pixel size of a sprite whose circle has radius `r` arena units: as wide as the circle. */
const px = (r: number) => (2 * r) / UNITS_PER_PIXEL;

export const enemyFrame = (tier: EnemyTier) => `enemy-${tier}` as const;
export const pickupFrame = (kind: PickupKind) => `pickup-${kind}` as const;
export const itemFrame = (kind: ItemKind) => `item-${kind}` as const;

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
  shooter: px(SHOOTER_RADIUS),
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
  'boss-shot': px(BOSS_SHOT_RADIUS),
  floor: 16,
  border: 8,
  /** One wall tile, repeated along each wall (one wall thickness square). */
  wall: 10,
  /** The same for a wall a player built. */
  'wall-built': 10,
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
  /** An adventure's money on the ground, and the stall of a shop. */
  coin: 8,
  shop: 28,
  /** Wall tiles for cracked walls and doors, and what is in the middle of a door: a lock, or a skull when it opens for a cleared room. */
  'wall-cracked': 10,
  door: 10,
  lock: 8,
  skull: 8,
} as const;

export type FrameName = keyof typeof FRAME_SIZES;
