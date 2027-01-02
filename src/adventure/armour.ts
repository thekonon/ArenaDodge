/** The armour of the classes: what each piece gives in tiers 1, 2 and 3. Crafters make tier 1, and gems raise it. */
import type { Member, PlayerRole } from '../game/types';
import { ARMOUR_KINDS, type ArmourKind, type GearSlot, type ItemKind } from './room';

type Tiers = readonly [number, number, number];
/** `attacks` and `speed`: so much more, as a share of the usual. `levels`: of any weapon in hand. */
interface Gives {
  lives?: Tiers;
  attacks?: Tiers;
  levels?: Tiers;
  speed?: Tiers;
}
export type Bonus = keyof Gives;

export const ARMOUR: Record<ArmourKind, { role: PlayerRole; slot: GearSlot; gives: Gives }> = {
  'hunter-hood': { role: 'hunter', slot: 'head', gives: { attacks: [0.15, 0.25, 0.35] } },
  'hunter-cloak': { role: 'hunter', slot: 'shoulders', gives: { levels: [2, 3, 4] } },
  'hunter-coat': { role: 'hunter', slot: 'body', gives: { lives: [1, 2, 3], attacks: [0.05, 0.1, 0.15] } },
  'hunter-boots': { role: 'hunter', slot: 'boots', gives: { speed: [0.15, 0.25, 0.35] } },
  'mage-hat': { role: 'mage', slot: 'head', gives: { levels: [2, 3, 4] } },
  'mage-mantle': { role: 'mage', slot: 'shoulders', gives: { attacks: [0.1, 0.2, 0.3] } },
  'mage-robe': { role: 'mage', slot: 'body', gives: { lives: [1, 2, 3] } },
  'mage-shoes': { role: 'mage', slot: 'boots', gives: { speed: [0.15, 0.25, 0.35] } },
  'warrior-helm': { role: 'warrior', slot: 'head', gives: { lives: [1, 2, 3] } },
  'warrior-pauldrons': { role: 'warrior', slot: 'shoulders', gives: { levels: [2, 3, 4] } },
  'warrior-mail': { role: 'warrior', slot: 'body', gives: { lives: [2, 3, 4] } },
  'warrior-greaves': { role: 'warrior', slot: 'boots', gives: { speed: [0.15, 0.2, 0.25] } },
};
export const isArmour = (kind: ItemKind | undefined): kind is ArmourKind => ARMOUR_KINDS.some((k) => k === kind);

export const MAX_TIER = 3;
/** So many gems go into one weapon at most, and each adds so many levels. */
export const WEAPON_GEMS = 3;
export const GEM_LEVELS = 2;

export const tierOf = (m: Pick<Member, 'gems'>, kind: ArmourKind): number => 1 + (m.gems[kind] ?? 0);

/** What one piece gives of something in a tier. */
export const givenBy = (kind: ArmourKind, tier: number, what: Bonus): number => ARMOUR[kind].gives[what]?.[tier - 1] ?? 0;

/** What all pieces that the member wears give of something. */
export const armourBonus = (m: Pick<Member, 'worn' | 'gems'>, what: Bonus): number =>
  Object.values(m.worn).reduce((sum, kind) => sum + (isArmour(kind) ? givenBy(kind, tierOf(m, kind), what) : 0), 0);

const WORDS: Record<Bonus, (n: number) => string> = {
  lives: (n) => `you have ${n} more ${n === 1 ? 'life' : 'lives'}`,
  attacks: (n) => `you attack ${Math.round(n * 100)}% more often`,
  levels: (n) => `any weapon you hold is ${n} levels higher`,
  speed: (n) => `you walk ${Math.round(n * 100)}% faster`,
};
/** "You have 1 more life, and you attack 5% more often." */
export const bonusText = (kind: ArmourKind, tier: number): string => givesText((what) => givenBy(kind, tier, what));

/** The same for any amounts, and what else there is to say. */
export function givesText(given: (what: Bonus) => number, also: readonly string[] = []): string {
  const text = [...(Object.keys(WORDS) as Bonus[]).filter((what) => given(what) > 0).map((what) => WORDS[what](given(what))), ...also].join(', and ');
  return `${text[0]!.toUpperCase()}${text.slice(1)}.`;
}
