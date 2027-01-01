/** What players wear and hold in an adventure: the slots, and upgrades going into weapons and out again. */
import type { Member } from '../game/types';
import { canUse, isWeapon, ROLES, WEAPON_KINDS } from './arms';
import { countOf, hasShieldPower, isUpgrade, itemOf } from './carried';
import { GEAR_SLOTS, type GearSlot, type ItemKind, type WeaponKind } from './room';

const SLOT_OF: Partial<Record<ItemKind, GearSlot>> = {
  'leather-cap': 'head',
  'guardian-helmet': 'head',
  'shoulder-pads': 'shoulders',
  'heat-cloak': 'shoulders',
  'leather-vest': 'body',
  'plate-armour': 'body',
  'leather-boots': 'boots',
  'winged-boots': 'boots',
  snowshoes: 'boots',
  'obsidian-boots': 'boots',
};
/** Where it is worn, or undefined. */
export const slotOf = (kind: ItemKind): GearSlot | undefined => SLOT_OF[kind];

/** So many lives come with it. */
const LIVES: Partial<Record<ItemKind, number>> = { 'leather-vest': 1, 'plate-armour': 2 };
/** The lives of what the member wears. */
export const armourLives = (m: Pick<Member, 'worn'>): number => LIVES[m.worn.body ?? 'speed'] ?? 0;

function takeOff(m: Member, slot: GearSlot): void {
  const lives = LIVES[m.worn[slot] ?? 'speed'] ?? 0;
  const { [slot]: _old, ...rest } = m.worn;
  m.worn = rest;
  m.fullLives -= lives;
  m.lives = Math.min(m.lives, m.fullLives);
}

function putOn(m: Member, kind: ItemKind, slot: GearSlot): void {
  takeOff(m, slot);
  m.worn = { ...m.worn, [slot]: kind };
  m.fullLives += LIVES[kind] ?? 0;
}

/** Gear that the member has just got: on at once if its slot is empty, or `always`. Its lives come with it only now. */
export function wearNew(m: Member, kind: ItemKind, always: boolean): void {
  const slot = slotOf(kind);
  if (!slot || (m.worn[slot] && !always)) return;
  putOn(m, kind, slot);
  m.lives += LIVES[kind] ?? 0;
}

/** The member's weapons, in the order of X. */
export const weaponsOf = (m: Pick<Member, 'items' | 'role'>): WeaponKind[] => WEAPON_KINDS.filter((w) => w === ROLES[m.role].first || (countOf(m, w) > 0 && canUse(m.role, w)));

/** How many upgrades the member carries that are in no weapon. */
export const upgradesWaiting = (m: Pick<Member, 'items'>): number => m.items.filter((i) => isUpgrade(itemOf(i)?.kind)).length;

/** Puts what the member carries into the weapon in their hands: all upgrades, or those of one kind. */
function fit(m: Member, kind: string | undefined): void {
  const goes = (i: number) => isUpgrade(itemOf(i)?.kind) && (kind === undefined || itemOf(i)?.kind === kind);
  const upgrades = m.items.filter(goes);
  if (upgrades.length === 0) return;
  m.fitted = { ...m.fitted, [m.weapon]: [...(m.fitted[m.weapon] ?? []), ...upgrades] };
  m.items = m.items.filter((i) => !goes(i));
}

function takeOut(m: Member, weapon: WeaponKind): void {
  const { [weapon]: upgrades = [], ...rest } = m.fitted;
  m.fitted = rest;
  m.items = [...m.items, ...upgrades];
}

/**
 * What a player asked to do with their things, in order: `fit` or `fit:<kind>` (upgrades into the weapon in hand),
 * `out:<weapon>`, `wear:<kind>`, `off:<slot>`, `hold:<weapon>` or `next` (the next weapon). What isn't possible does nothing.
 */
export function useGear(m: Member, actions: readonly string[]): void {
  for (const action of actions) {
    const [what, arg] = action.split(':');
    const kind = arg as ItemKind;
    const slot = GEAR_SLOTS.find((s) => s === arg);
    const weapons = weaponsOf(m);
    if (what === 'fit') fit(m, arg);
    else if (what === 'next') m.weapon = weapons[(weapons.indexOf(m.weapon) + 1) % weapons.length]!;
    else if (what === 'hold' && isWeapon(kind) && weapons.includes(kind)) m.weapon = kind;
    else if (what === 'out' && isWeapon(kind) && weapons.includes(kind)) takeOut(m, kind);
    else if (what === 'off' && slot) takeOff(m, slot);
    else if (what === 'wear' && Object.hasOwn(SLOT_OF, kind) && countOf(m, kind) > 0 && m.worn[SLOT_OF[kind]!] !== kind) putOn(m, kind, SLOT_OF[kind]!);
  }
  // As when the power is dropped.
  if (actions.length > 0 && !hasShieldPower(m)) m.shielded = false;
}
