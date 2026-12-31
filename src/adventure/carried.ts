/** What a player carries in an adventure: numbers of items in the world's list. */
import type { Member } from '../game/types';
import type { Item, ItemKind } from './room';
import { theWorld } from './theWorld';

/** More buffs of one kind than this change nothing. */
const MAX_BUFFS = 5;
const SPEED_PER_BUFF = 0.1;
const FIRE_RATE_PER_BUFF = 0.2;

export const itemOf = (index: number): Item | undefined => theWorld()?.items[index];

/** A buff or power belongs to whoever found it; everything else can change hands. (An item that isn't in the world can't.) */
export const isBuff = (index: number): boolean => ['speed', 'attack-speed', 'piercing', 'shield'].includes(itemOf(index)?.kind ?? 'speed');

/** The first of these items that is of this kind, or undefined. */
export const firstOf = (items: readonly number[], kind: ItemKind): number | undefined => items.find((i) => itemOf(i)?.kind === kind);

export const countOf = (m: Pick<Member, 'items'>, kind: ItemKind): number => m.items.reduce((n, i) => n + (itemOf(i)?.kind === kind ? 1 : 0), 0);

export const hasKey = (m: Pick<Member, 'items'>, name: string): boolean => m.items.some((i) => itemOf(i)?.kind === 'key' && itemOf(i)?.name === name);

/** Damage each of the member's bullets deals on top. */
export const extraDamage = (m: Pick<Member, 'items'>): number => (countOf(m, 'piercing') > 0 ? 1 : 0);

/** How many times faster the member walks, and how many times more often they shoot, with the buffs they found. */
export const walkFactor = (m: Pick<Member, 'items'>): number => 1 + SPEED_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'speed'));
export const fireRateFactor = (m: Pick<Member, 'items'>): number => 1 + FIRE_RATE_PER_BUFF * Math.min(MAX_BUFFS, countOf(m, 'attack-speed'));
