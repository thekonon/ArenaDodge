/** Items as gifts, from the server's window or in a solo player's own browser console: their ids, the list of them, and giving one. */
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';
import { ARMOUR, isArmour } from './armour';
import { ARMS, canUse, isWeapon, ROLES } from './arms';
import { hasKey, itemOf, MAX_BUFFS, ownedOf, powerUpNumber, type NumberedKind } from './carried';
import { gainCrafted } from './crafting';
import { armourLives, wearNew } from './gear';
import { itemDescription, itemName, itemPhrase } from './itemText';
import { MAX_LEVEL } from './levels';
import { gainExtraLife, livesOf } from './lives';
import { ARMOUR_KINDS, CRAFTED_KINDS, FOUND_WEAPONS, isCrafted, isMaterial, isSpecialKind, type Item, type ItemKind, LEATHER_KINDS, MATERIALS } from './room';
import { theWorld } from './theWorld';

export interface Gift {
  id: string;
  /** The number the player then carries. */
  number: number;
  item: Item;
}

/** The kinds that are all alike: their ids are what room files call them. */
const KINDS: readonly NumberedKind[] = ['speed', 'attack-speed', 'damage', 'piercing', 'heavy-rounds', 'shield', 'life', 'heart', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', ...FOUND_WEAPONS, ...LEATHER_KINDS, ...CRAFTED_KINDS, ...ARMOUR_KINDS, ...MATERIALS, 'health-potion', 'mana-potion'];
/** More of these would do nothing. */
const ENOUGH: Partial<Record<ItemKind, number>> = { speed: MAX_BUFFS, 'attack-speed': MAX_BUFFS, piercing: 1, shield: 1, 'heavy-rounds': 1, 'laser-bot': 1, 'blast-wave': 1, 'ring-cannon': 1, dash: 1, ricochet: 1, 'frost-rounds': 1, ...Object.fromEntries([...CRAFTED_KINDS, ...ARMOUR_KINDS, ...FOUND_WEAPONS, ...LEATHER_KINDS].map((kind) => [kind, 1])) };

/** What to type instead of an id to give everything. No item has it as its id. */
export const EVERYTHING = 'all';
/** So many coins come with everything, and as many damage upgrades. */
const GIVEN_COINS = 1000;
const GIVEN_DAMAGE = 2;

/** "Laser key" as `laser-key`. Letters of any language stay. */
const slug = (name: string): string => name.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

/** Everything that can be given: the kinds that are all alike, then the world's keys (one of each name) and letters. */
export function gifts(): Gift[] {
  const all: Gift[] = KINDS.map((kind) => ({ id: kind, number: powerUpNumber(kind), item: itemOf(powerUpNumber(kind))! }));
  const used = new Set([EVERYTHING, ...all.map((g) => g.id)]);
  const keys = new Set<string>();
  for (const [number, item] of (theWorld()?.items ?? []).entries()) {
    if (item.kind !== 'key' && item.kind !== 'letter') continue;
    if (item.kind === 'key' && keys.has(item.name)) continue;
    if (item.kind === 'key') keys.add(item.name);
    const base = slug(item.name) || item.kind;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    all.push({ id, number, item });
  }
  return all;
}

/** All items with their ids, one per line. */
export function giftList(): string {
  const all = gifts();
  const name = ({ item }: Gift) => (item.kind === 'letter' ? `${itemName(item)} (letter)` : itemName(item));
  const ids = Math.max(...all.map((g) => g.id.length));
  const names = Math.max(...all.map((g) => name(g).length));
  return all.map((g) => `${g.id.padEnd(ids)}  ${name(g).padEnd(names)}  ${itemDescription(g.item)}`).join('\n');
}

export const findGift = (id: string): Gift | undefined => gifts().find((g) => g.id === id.trim().toLowerCase());

export const isEverything = (id: string): boolean => id.trim().toLowerCase() === EVERYTHING;

/** Why no command can do anything for the member now, as a sentence, or null. `who`: their name, or '' for "you"; `only`: what Survival is told. */
export function unavailable(state: GameState, m: Member, who: string, only: string): string | null {
  if (state.game !== 'adventure') return `${who || 'You'} ${who ? 'is' : 'are'} playing Survival: ${only}`;
  if (state.phase !== 'playing') return 'The adventure is over: start it again first.';
  if (!isActive(m)) return `${who || 'You'} ${who ? 'is' : 'are'} dead: a teammate with a heart has to bring ${who ? 'them' : 'you'} back first.`;
  return null;
}

/** Why the member can't get it now, as a sentence, or null. `who`: their name, or '' for "you". */
function reason(state: GameState, m: Member, gift: Gift, who: string): string | null {
  const why = unavailable(state, m, who, 'items are only for adventures.');
  if (why) return why;
  const { kind } = gift.item;
  if (isWeapon(kind) && !canUse(m.role, kind)) return `${who || 'You'} ${who ? 'is' : 'are'} a ${ROLES[m.role].name}: only ${ROLES[ARMS[kind].role!].plural} can use ${itemPhrase(gift.item)}.`;
  if (isArmour(kind) && ARMOUR[kind].role !== m.role) return `${who || 'You'} ${who ? 'is' : 'are'} a ${ROLES[m.role].name}: only ${ROLES[ARMOUR[kind].role].plural} can wear ${itemPhrase(gift.item)}.`;
  if (kind === 'letter' && m.items.includes(gift.number)) return `${who || 'You'} already ${who ? 'has' : 'have'} ${itemPhrase(gift.item)}.`;
  const enough = ENOUGH[gift.item.kind];
  if (enough !== undefined && ownedOf(m, kind) >= enough) return `${who || 'You'} already ${who ? 'has' : 'have'} ${enough > 1 ? `${enough} of them` : itemPhrase(gift.item)}: another would do nothing.`;
  return null;
}

/** The member has it from now on, with what it does at once. */
function gain(m: Member, { item: { kind }, number }: Gift): void {
  if (kind === 'life') gainExtraLife(m);
  else if (isCrafted(kind)) gainCrafted(m, kind);
  else {
    m.items = [...m.items, number];
    wearNew(m, kind, false);
  }
}

/** Gives the member one, as if they had just found it. Returns what to tell whoever typed it. */
export function give(state: GameState, m: Member, gift: Gift, who = ''): string {
  const why = reason(state, m, gift, who);
  if (why) return why;
  const { kind } = gift.item;
  if (isMaterial(kind)) {
    state.stock = { ...state.stock, [kind]: state.stock[kind] + 1 };
    return state.mode === 'solo' ? `You now have ${itemPhrase(gift.item)} more.` : `Everyone in the group now has ${itemPhrase(gift.item)} more.`;
  }
  gain(m, gift);
  return `${who || 'You'} now ${who ? 'has' : 'have'} ${itemPhrase(gift.item)}.`;
}

/** How many of it are missing until the member has all that an adventure offers: as many as do something, or one. */
function missing(m: Member, { item, number }: Gift): number {
  // Found by the group, not carried by anyone.
  if (isMaterial(item.kind)) return 0;
  const upTo = (most: number, now: number) => Math.max(0, most - now);
  switch (item.kind) {
    case 'life':
      return upTo(livesOf(m) + armourLives(m) + m.points.lives + (theWorld()?.enemies ?? []).filter((e) => isSpecialKind(e.kind)).length, m.fullLives);
    case 'damage':
      return upTo(GIVEN_DAMAGE, ownedOf(m, 'damage'));
    case 'key':
      return hasKey(m, item.name) ? 0 : 1;
    case 'letter':
      return m.items.includes(number) ? 0 : 1;
    default:
      if (isWeapon(item.kind) && !canUse(m.role, item.kind)) return 0;
      if (isArmour(item.kind) && ARMOUR[item.kind].role !== m.role) return 0;
      return upTo(ENOUGH[item.kind] ?? 1, ownedOf(m, item.kind));
  }
}

/** Tops the member up to everything there is, and some coins. Returns what to tell whoever typed it. */
export function giveAll(state: GameState, m: Member, who = ''): string {
  const why = unavailable(state, m, who, 'items are only for adventures.');
  if (why) return why;
  const got: string[] = [];
  for (const gift of gifts()) {
    const count = missing(m, gift);
    if (count === 0) continue;
    for (let i = 0; i < count; i++) gain(m, gift);
    got.push(count > 1 ? `${itemName(gift.item)} x${count}` : itemName(gift.item));
  }
  if (m.level < MAX_LEVEL) {
    got.push(`level ${MAX_LEVEL}`);
    m.level = MAX_LEVEL;
  }
  if (m.purse < GIVEN_COINS) {
    got.push(`${GIVEN_COINS - m.purse} coins`);
    m.purse = GIVEN_COINS;
  }
  if (got.length === 0) return `${who || 'You'} already ${who ? 'has' : 'have'} everything.`;
  return `${who || 'You'} now ${who ? 'has' : 'have'} everything. New: ${got.join(', ')}.`;
}
