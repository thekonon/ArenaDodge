/** What a player carries in an adventure: numbers of items in the world's list. */
import type { Member } from '../game/types';
import { armourBonus, GEM_LEVELS, isArmour } from './armour';
import { isWeapon } from './arms';
import { pointsGive } from './levels';
import { ARMOUR_KINDS, CRAFTED_KINDS, FOUND_WEAPONS, type Item, type ItemKind, LEATHER_KINDS, MATERIALS, type WeaponKind } from './room';
import { theWorld } from './theWorld';

/** More buffs of one kind than this change nothing. */
export const MAX_BUFFS = 5;
const SPEED_PER_BUFF = 0.1;
const FIRE_RATE_PER_BUFF = 0.2;

/** What an arena's boss leaves for the damage it takes. */
export const POWER_UP_KINDS = ['damage', 'attack-speed', 'speed', 'shield', 'life'] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];
/** Power-ups, what shops sell and gifts aren't in the world's list: each kind has one number of its own beyond it, so several may be the same. */
const FIRST_POWER_UP = 1000;
/** Those, what shops sell, and what else can be given (`gifts.ts`). New kinds only at the end: the place gives the number. */
const NUMBERED = [...POWER_UP_KINDS, 'heart', 'piercing', 'heavy-rounds', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', ...CRAFTED_KINDS, ...MATERIALS, ...FOUND_WEAPONS, ...LEATHER_KINDS, ...ARMOUR_KINDS, 'health-potion', 'mana-potion'] as const;
export type NumberedKind = (typeof NUMBERED)[number];
const POWER_UPS: Item[] = NUMBERED.map((kind) => ({ kind, name: '', text: '', appears: false, x: 0, y: 0 }));
export const powerUpNumber = (kind: NumberedKind): number => FIRST_POWER_UP + NUMBERED.indexOf(kind);
export const isPowerUp = (index: number): boolean => index >= FIRST_POWER_UP;

export const countNumber = (items: readonly number[], item: number): number => items.reduce((n, i) => n + (i === item ? 1 : 0), 0);

export const itemOf = (index: number): Item | undefined => (isPowerUp(index) ? POWER_UPS[index - FIRST_POWER_UP] : theWorld()?.items[index]);

/** A buff, power or letter belongs to whoever found it; everything else can change hands. (An item that isn't in the world can't.) */
export const isBuff = (index: number): boolean => BUFFS.includes(itemOf(index)?.kind ?? 'speed');
const BUFFS: readonly ItemKind[] = ['speed', 'attack-speed', 'piercing', 'shield', 'damage', 'heavy-rounds', 'dash', 'ricochet', 'frost-rounds', 'letter', ...CRAFTED_KINDS, ...FOUND_WEAPONS, ...LEATHER_KINDS, ...ARMOUR_KINDS];

/** Whether its owner can drop it: all but what counts for everyone, and lives. */
export const isDroppable = (index: number): boolean => {
  const kind = itemOf(index)?.kind;
  return kind !== undefined && !NOT_DROPPED.includes(kind);
};
const NOT_DROPPED: readonly ItemKind[] = [...MATERIALS, 'life'];

const SINGLES: readonly (ItemKind | undefined)[] = ['heavy-rounds', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', ...FOUND_WEAPONS, ...LEATHER_KINDS, ...CRAFTED_KINDS, ...ARMOUR_KINDS];
/** Weapons, gear, crafted items, ammunition, and the frozen kingdom's power-ups: a second one would do nothing, so it stays for a teammate. */
export const isSingle = (kind: ItemKind | undefined): boolean => SINGLES.includes(kind);

/** The first of these items that is of this kind, or undefined. */
export const firstOf = (items: readonly number[], kind: ItemKind): number | undefined => items.find((i) => itemOf(i)?.kind === kind);

export const countOf = (m: Pick<Member, 'items'>, kind: ItemKind): number => m.items.reduce((n, i) => n + (itemOf(i)?.kind === kind ? 1 : 0), 0);

/** What lies there for everyone: each player can take one of their own. */
export const staysThere = (kind: ItemKind): boolean => kind === 'dash' || kind === 'letter' || isWeapon(kind) || LEATHER_KINDS.some((k) => k === kind);

const isMerged = (m: Pick<Member, 'merged'>, kind: ItemKind): boolean => Object.values(m.merged).includes(kind);

/** Whether the member has already taken theirs of what stays there: of letters this very one. */
export const hasTaken = (m: Pick<Member, 'items' | 'merged'>, item: number): boolean => {
  const kind = itemOf(item)?.kind;
  return kind !== undefined && staysThere(kind) && (kind === 'letter' ? m.items.includes(item) : countOf(m, kind) > 0 || isMerged(m, kind));
};

/** The letter that the member found last, by number, or undefined. */
export const newestLetter = (m: Pick<Member, 'items'>): number | undefined => m.items.filter((i) => itemOf(i)?.kind === 'letter').at(-1);

/** The same with those inside their weapons or merged into armour. */
export const ownedOf = (m: Pick<Member, 'items' | 'fitted' | 'merged'>, kind: ItemKind): number =>
  countOf(m, kind) + (isMerged(m, kind) ? 1 : 0) + Object.values(m.fitted).reduce((n, upgrades) => n + countOf({ items: upgrades }, kind), 0);

/** Whether they have it on, by itself or merged into armour that they have on. */
export const wears = (m: Pick<Member, 'worn' | 'merged'>, kind: ItemKind): boolean => Object.values(m.worn).some((on) => on === kind || (isArmour(on) && m.merged[on] === kind));

export const hasKey = (m: Pick<Member, 'items'>, name: string): boolean => m.items.some((i) => itemOf(i)?.kind === 'key' && itemOf(i)?.name === name);

/** What can be put into a weapon, and by how much each raises its level. Of all but damage only the first counts. */
const UPGRADES: Partial<Record<ItemKind, number>> = { damage: 1, piercing: 1, 'heavy-rounds': 3, 'master-rounds': 6, 'power-core': 0 };
export const isUpgrade = (kind: ItemKind | undefined): boolean => kind !== undefined && kind in UPGRADES;
const PADS_LEVEL = 1;
/** The level of one of the member's weapons: what its upgrades and gems add, and what they wear. */
export function weaponLevel(m: Pick<Member, 'fitted' | 'worn' | 'gems' | 'merged'>, weapon: WeaponKind): number {
  const inside = { items: m.fitted[weapon] ?? [] };
  const levels = Object.entries(UPGRADES).reduce((sum, [kind, level]) => sum + level * (kind === 'damage' ? countOf(inside, kind) : Math.min(1, countOf(inside, kind as ItemKind))), 0);
  return levels + GEM_LEVELS * (m.gems[weapon] ?? 0) + armourBonus(m, 'levels') + (wears(m, 'shoulder-pads') ? PADS_LEVEL : 0);
}
/** The level of the weapon in the member's hands. Everything else that hurts enemies grows with it too. */
export const extraDamage = (m: Pick<Member, 'fitted' | 'worn' | 'weapon' | 'gems' | 'merged'>): number => weaponLevel(m, m.weapon);

/** With a Power core in the weapon every shot with a number that this divides is so many times as strong. */
const STRONG_EVERY = 4;
export const STRONG_FACTOR = 3;
export const isStrongShot = (m: Pick<Member, 'fitted' | 'weapon'>, shot: number): boolean => shot % STRONG_EVERY === 0 && countOf({ items: m.fitted[m.weapon] ?? [] }, 'power-core') > 0;

/** Whether the member has a shield that comes back. */
export const hasShieldPower = (m: Pick<Member, 'items' | 'worn' | 'merged'>): boolean => countOf(m, 'shield') > 0 || wears(m, 'guardian-helmet');

const BOOTS_SPEED = 0.25;
const SIMPLE_BOOTS_SPEED = 0.1;
const CAP_FIRE_RATE = 0.1;
/** How many times faster the member walks, and how many times more often they shoot, with the buffs they found, what they wear and their skill points. */
export const walkFactor = (m: Pick<Member, 'items' | 'worn' | 'gems' | 'merged' | 'points'>): number =>
  1 + SPEED_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'speed')) + (wears(m, 'winged-boots') ? BOOTS_SPEED : wears(m, 'snowshoes') || wears(m, 'leather-boots') ? SIMPLE_BOOTS_SPEED : 0) + armourBonus(m, 'speed') + pointsGive(m, 'speed');
export const fireRateFactor = (m: Pick<Member, 'items' | 'worn' | 'gems' | 'merged' | 'points'>): number => 1 + FIRE_RATE_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'attack-speed')) + (wears(m, 'leather-cap') ? CAP_FIRE_RATE : 0) + armourBonus(m, 'attacks') + pointsGive(m, 'attacks');
