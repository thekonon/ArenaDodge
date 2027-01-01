/** The weapons of an adventure and the classes that use them. What one hit deals: `flat + times × (1 + the weapon's level)`. */
import { TICKS_PER_SECOND } from '../game/constants';
import type { PlayerRole } from '../game/types';
import { FIRST_WEAPONS, FOUND_WEAPONS, type ItemKind, type WeaponKind } from './room';

export interface Arm {
  /** Who can use it; null: everyone. */
  role: PlayerRole | null;
  attack: 'bullet' | 'ball' | 'stab';
  /** Ticks between two attacks, without anything that makes them come faster. */
  every: number;
  times: number;
  flat?: number;
  /** Bullets and balls: so many at once, over so many degrees, and how many times a bullet's speed. */
  count?: number;
  fan?: number;
  speed?: number;
  /** A ball's radius towards enemies. */
  radius?: number;
  /** Stabs: how far they reach, and over how many degrees. */
  reach?: number;
  arc?: number;
  /** The wave where a ball ends: how far it grows, and its damage like that of a hit. */
  burst?: { reach: number; times: number; flat?: number };
}

const seconds = (s: number): number => Math.round(s * TICKS_PER_SECOND);

export const ARMS: Record<WeaponKind, Arm> = {
  pistol: { role: 'hunter', attack: 'bullet', every: seconds(1 / 6), times: 1 },
  shotgun: { role: 'hunter', attack: 'bullet', every: seconds(1), times: 2, count: 5, fan: 16 },
  'sniper-rifle': { role: 'hunter', attack: 'bullet', every: seconds(5 / 6), times: 10, speed: 2 },
  wand: { role: 'mage', attack: 'ball', every: seconds(1 / 2), times: 4, radius: 9, speed: 0.8 },
  'storm-staff': { role: 'mage', attack: 'ball', every: seconds(2 / 3), times: 3, radius: 9, speed: 0.8, count: 3, fan: 24 },
  'fire-staff': { role: 'mage', attack: 'ball', every: seconds(3 / 4), times: 7, radius: 11, speed: 0.8, burst: { reach: 70, times: 2 } },
  knife: { role: 'warrior', attack: 'stab', every: seconds(1 / 3), times: 8, reach: 100, arc: 90 },
  sword: { role: 'warrior', attack: 'stab', every: seconds(1 / 2), times: 14, reach: 110, arc: 150 },
  spear: { role: 'warrior', attack: 'stab', every: seconds(1 / 2), times: 18, reach: 150, arc: 50 },
  'google-blaster': { role: null, attack: 'ball', every: seconds(2), times: 5, flat: 495, radius: 26, speed: 0.7, burst: { reach: 130, times: 0, flat: 100 } },
};

/** In the order of X. */
export const WEAPON_KINDS: readonly WeaponKind[] = [...FIRST_WEAPONS, ...FOUND_WEAPONS];
export const isWeapon = (kind: ItemKind | undefined): kind is WeaponKind => WEAPON_KINDS.some((w) => w === kind);

/** `plural`: who can use a weapon, in the middle of a sentence. */
export const ROLES: Record<PlayerRole, { name: string; plural: string; about: string; first: WeaponKind }> = {
  hunter: { name: 'Hunter', plural: 'hunters', about: 'Shoots bullets, fast and far.', first: 'pistol' },
  mage: { name: 'Mage', plural: 'mages', about: 'Shoots magic balls: slower, but each deals much more damage.', first: 'wand' },
  warrior: { name: 'Warrior', plural: 'warriors', about: 'Stabs for huge damage, but only close up. Has 2 lives more.', first: 'knife' },
};
export const ROLE_ORDER = ['hunter', 'mage', 'warrior'] as const satisfies readonly PlayerRole[];
/** Anything unknown, or nothing as from older pages, is a hunter. */
export const parseRole = (raw: unknown): PlayerRole => ROLE_ORDER.find((r) => r === raw) ?? 'hunter';

export const canUse = (role: PlayerRole, weapon: WeaponKind): boolean => (ARMS[weapon].role ?? role) === role;

/** What one hit deals at this level. `base`: 1, or what one of Survival's piercing shots has instead. */
export const hitDamage = ({ flat = 0, times }: { flat?: number; times: number }, level: number, base = 1): number => flat + times * (base + level);
