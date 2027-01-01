/** What a player carries in an adventure: numbers of items in the world's list. */
import type { Member } from '../game/types';
import type { Item, ItemKind } from './room';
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
const NUMBERED = [...POWER_UP_KINDS, 'heart', 'piercing', 'heavy-rounds', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds'] as const;
export type NumberedKind = (typeof NUMBERED)[number];
const POWER_UPS: Item[] = NUMBERED.map((kind) => ({ kind, name: '', text: '', appears: false, x: 0, y: 0 }));
export const powerUpNumber = (kind: NumberedKind): number => FIRST_POWER_UP + NUMBERED.indexOf(kind);
export const isPowerUp = (index: number): boolean => index >= FIRST_POWER_UP;

export const countNumber = (items: readonly number[], item: number): number => items.reduce((n, i) => n + (i === item ? 1 : 0), 0);

export const itemOf = (index: number): Item | undefined => (isPowerUp(index) ? POWER_UPS[index - FIRST_POWER_UP] : theWorld()?.items[index]);

/** A buff or power belongs to whoever found it; everything else can change hands. (An item that isn't in the world can't.) */
export const isBuff = (index: number): boolean => ['speed', 'attack-speed', 'piercing', 'shield', 'damage', 'heavy-rounds', 'dash', 'ricochet', 'frost-rounds'].includes(itemOf(index)?.kind ?? 'speed');

const SINGLES: readonly (ItemKind | undefined)[] = ['heavy-rounds', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds'];
/** Weapons that exist once, ammunition, and the frozen kingdom's power-ups: a second one would do nothing, so it stays for a teammate. */
export const isSingle = (kind: ItemKind | undefined): boolean => SINGLES.includes(kind);

/** The first of these items that is of this kind, or undefined. */
export const firstOf = (items: readonly number[], kind: ItemKind): number | undefined => items.find((i) => itemOf(i)?.kind === kind);

export const countOf = (m: Pick<Member, 'items'>, kind: ItemKind): number => m.items.reduce((n, i) => n + (itemOf(i)?.kind === kind ? 1 : 0), 0);

export const hasKey = (m: Pick<Member, 'items'>, name: string): boolean => m.items.some((i) => itemOf(i)?.kind === 'key' && itemOf(i)?.name === name);

const HEAVY_ROUNDS_DAMAGE = 3;
/** Damage each of the member's bullets deals on top. */
export const extraDamage = (m: Pick<Member, 'items'>): number => (countOf(m, 'piercing') > 0 ? 1 : 0) + (countOf(m, 'heavy-rounds') > 0 ? HEAVY_ROUNDS_DAMAGE : 0) + countOf(m, 'damage');

/** How many times faster the member walks, and how many times more often they shoot, with the buffs they found. */
export const walkFactor = (m: Pick<Member, 'items'>): number => 1 + SPEED_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'speed'));
export const fireRateFactor = (m: Pick<Member, 'items'>): number => 1 + FIRE_RATE_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'attack-speed'));
