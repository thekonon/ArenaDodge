/** Items as gifts, from the server's window or in a solo player's own browser console: their ids, the list of them, and giving one. */
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';
import { countOf, itemOf, MAX_BUFFS, powerUpNumber, type NumberedKind } from './carried';
import { itemDescription, itemName, itemPhrase } from './itemText';
import type { Item, ItemKind } from './room';
import { gainExtraLife } from './lives';
import { theWorld } from './theWorld';

export interface Gift {
  id: string;
  /** The number the player then carries. */
  number: number;
  item: Item;
}

/** The kinds that are all alike: their ids are what room files call them. */
const KINDS: readonly NumberedKind[] = ['speed', 'attack-speed', 'damage', 'piercing', 'heavy-rounds', 'shield', 'life', 'heart', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon'];
/** More of these would do nothing. */
const ENOUGH: Partial<Record<ItemKind, number>> = { speed: MAX_BUFFS, 'attack-speed': MAX_BUFFS, piercing: 1, shield: 1, 'heavy-rounds': 1, 'laser-bot': 1, 'blast-wave': 1, 'ring-cannon': 1 };

/** "Laser key" as `laser-key`. Letters of any language stay. */
const slug = (name: string): string => name.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

/** Everything that can be given: the kinds that are all alike, then the world's keys (one of each name) and letters. */
export function gifts(): Gift[] {
  const all: Gift[] = KINDS.map((kind) => ({ id: kind, number: powerUpNumber(kind), item: itemOf(powerUpNumber(kind))! }));
  const used = new Set(all.map((g) => g.id));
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
  const enough = ENOUGH[gift.item.kind];
  if (enough !== undefined && countOf(m, gift.item.kind) >= enough) return `${who || 'You'} already ${who ? 'has' : 'have'} ${enough > 1 ? `${enough} of them` : itemPhrase(gift.item)}: another would do nothing.`;
  return null;
}

/** Gives the member one, as if they had just found it. Returns what to tell whoever typed it. */
export function give(state: GameState, m: Member, gift: Gift, who = ''): string {
  const why = reason(state, m, gift, who);
  if (why) return why;
  if (gift.item.kind === 'life') gainExtraLife(m);
  else m.items = [...m.items, gift.number];
  return `${who || 'You'} now ${who ? 'has' : 'have'} ${itemPhrase(gift.item)}.`;
}
