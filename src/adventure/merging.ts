/** Merging gear into the armour of a class: what fits where, what it costs, and what players read about it. The crafter of the class does it, for good. */
import type { Member, PlayerRole } from '../game/types';
import { ARMOUR, type Bonus, givenBy, givesText, tierOf } from './armour';
import { countOf } from './carried';
import { mergeInto, slotOf } from './gear';
import { itemName } from './itemText';
import { ARMOUR_KINDS, type ArmourKind, type ItemKind } from './room';

export const MERGE_PRICE = 200;

/** What can be merged, and what it gives, for the texts: in numbers that add up with the armour's, and in words. */
const GIVES = {
  'leather-cap': { attacks: 0.1 },
  'guardian-helmet': { also: 'you have a shield that takes a hit, and is back 15 seconds later' },
  'shoulder-pads': { levels: 1 },
  'heat-cloak': { also: 'you heat up half as fast in the hot rooms of the volcano' },
  'leather-vest': { lives: 1 },
  'plate-armour': { lives: 2 },
  'leather-boots': { speed: 0.1 },
  'winged-boots': { speed: 0.25 },
  snowshoes: { speed: 0.1, also: "deep snow doesn't slow you down" },
  'obsidian-boots': { also: 'lava heats you no more than the air around it' },
} as const satisfies Partial<Record<ItemKind, Partial<Record<Bonus, number>> & { also?: string }>>;
export type MergeKind = keyof typeof GIVES;
/** From head to feet. */
export const MERGE_KINDS = Object.keys(GIVES) as MergeKind[];
export const isMergeKind = (kind: string | undefined): kind is MergeKind => MERGE_KINDS.some((k) => k === kind);
const given = (kind: MergeKind): Partial<Record<Bonus, number>> & { also?: string } => GIVES[kind];
const alsoOf = (kind: MergeKind): string[] => [given(kind).also ?? []].flat();

/** Each class has one piece for each part of the body. */
export const armourFor = (role: PlayerRole, kind: MergeKind): ArmourKind => ARMOUR_KINDS.find((k) => ARMOUR[k].role === role && ARMOUR[k].slot === slotOf(kind))!;

/** What the member could merge, if all else is right. */
export const mergeable = (m: Pick<Member, 'items'>): MergeKind[] => MERGE_KINDS.filter((kind) => countOf(m, kind) > 0);

const nameOf = (kind: ItemKind): string => itemName({ kind, name: '' });
/** "Hunter's coat + Plate armour": a thing of the member with what is in it. */
export const gearName = (m: Pick<Member, 'merged'>, kind: ItemKind): string => {
  const inside = m.merged[kind as ArmourKind];
  return inside ? `${nameOf(kind)} + ${nameOf(inside)}` : nameOf(kind);
};

/** What the piece inside this armour gives, as a sentence, or ''. */
export function insideText(m: Pick<Member, 'merged'>, kind: ArmourKind): string {
  const inside = m.merged[kind];
  return isMergeKind(inside) ? `Merged with ${nameOf(inside)}: ${lower(givesText((what) => given(inside)[what] ?? 0, alsoOf(inside)))}` : '';
}
const lower = (text: string): string => `${text[0]!.toLowerCase()}${text.slice(1)}`;

/** What both would give together. */
export function togetherText(m: Pick<Member, 'gems' | 'role'>, kind: MergeKind): string {
  const into = armourFor(m.role, kind);
  return givesText((what) => givenBy(into, tierOf(m, into), what) + (given(kind)[what] ?? 0), alsoOf(kind));
}

/** Why the member can't merge it now, in the words players see, or null when they can. */
export function mergeRefusal(m: Pick<Member, 'role' | 'items' | 'merged' | 'crafted' | 'purse'>, kind: MergeKind): string | null {
  const into = armourFor(m.role, kind);
  const inside = m.merged[into];
  if (inside) return `In your ${nameOf(into)}: ${nameOf(inside)}. Nothing else fits.`;
  if (countOf(m, into) === 0) return m.crafted.includes(into) ? `You don't have the ${nameOf(into)} any more.` : `First have the ${nameOf(into)} made.`;
  return m.purse < MERGE_PRICE ? `You need ${MERGE_PRICE - m.purse} more coins.` : null;
}

/** Merges what these texts ask for, like `merge:plate-armour`. What isn't possible does nothing. Only crafters do this (see `crafting.ts`). */
export function mergeGear(m: Member, actions: readonly string[]): void {
  for (const action of actions) {
    const [what, kind] = action.split(':');
    if (what !== 'merge' || !isMergeKind(kind) || countOf(m, kind) === 0 || mergeRefusal(m, kind) !== null) continue;
    m.purse -= MERGE_PRICE;
    mergeInto(m, kind, armourFor(m.role, kind));
  }
}
