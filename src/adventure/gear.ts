/** What players wear and hold in an adventure: the slots, upgrades going into weapons and out again, gems, and all else that is done in the bag. */
import type { GameState, Member } from '../game/types';
import { ARMOUR, givenBy, isArmour, MAX_TIER, tierOf, WEAPON_GEMS } from './armour';
import { canUse, isWeapon, ROLES, WEAPON_KINDS } from './arms';
import { countOf, hasShieldPower, isUpgrade, itemOf } from './carried';
import { learn, STATS } from './levels';
import { drink, POTIONS } from './skills';
import { ARMOUR_KINDS, type ArmourKind, GEAR_SLOTS, type GearSlot, type ItemKind, type WeaponKind } from './room';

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
  ...Object.fromEntries(ARMOUR_KINDS.map((kind) => [kind, ARMOUR[kind].slot])),
};
/** Where it is worn, or undefined. */
export const slotOf = (kind: ItemKind): GearSlot | undefined => SLOT_OF[kind];

/** So many lives come with it. */
const LIVES: Partial<Record<ItemKind, number>> = { 'leather-vest': 1, 'plate-armour': 2 };
const livesOf = (m: Pick<Member, 'gems' | 'merged'>, kind: ItemKind | undefined): number =>
  isArmour(kind) ? givenBy(kind, tierOf(m, kind), 'lives') + (LIVES[m.merged[kind] ?? kind] ?? 0) : kind ? (LIVES[kind] ?? 0) : 0;
/** The lives of what the member wears. */
export const armourLives = (m: Pick<Member, 'worn' | 'gems' | 'merged'>): number => Object.values(m.worn).reduce((sum, kind) => sum + livesOf(m, kind), 0);

/** How many gems the member has used. */
export const gemsUsed = (m: Pick<Member, 'gems'>): number => Object.values(m.gems).reduce<number>((sum, n) => sum + (n ?? 0), 0);

/** Whether a gem can go into this weapon or armour of the member: what they hold, or a piece they have, and not yet at its best. */
export function takesGem(m: Pick<Member, 'gems' | 'weapon' | 'items'>, kind: ItemKind): boolean {
  if (isWeapon(kind)) return kind === m.weapon && (m.gems[kind] ?? 0) < WEAPON_GEMS;
  return isArmour(kind) && countOf(m, kind) > 0 && tierOf(m, kind) < MAX_TIER;
}

/** Uses one of the `found` gems on it. Only crafters do this (see `crafting.ts`). */
export function useGem(m: Member, kind: ItemKind, found: number): void {
  if (gemsUsed(m) >= found || !takesGem(m, kind) || !(isWeapon(kind) || isArmour(kind))) return;
  const before = armourLives(m);
  m.gems = { ...m.gems, [kind]: (m.gems[kind] ?? 0) + 1 };
  const more = armourLives(m) - before;
  m.fullLives += more;
  m.lives += more;
}

function takeOff(m: Member, slot: GearSlot): void {
  const lives = livesOf(m, m.worn[slot]);
  const { [slot]: _old, ...rest } = m.worn;
  m.worn = rest;
  m.fullLives -= lives;
  m.lives = Math.min(m.lives, m.fullLives);
}

function putOn(m: Member, kind: ItemKind, slot: GearSlot): void {
  takeOff(m, slot);
  m.worn = { ...m.worn, [slot]: kind };
  m.fullLives += livesOf(m, kind);
}

/** Gear that the member has just got: on at once if its slot is empty, or `always`. Its lives come with it only now, and not for gear they once dropped: that would heal them again and again. */
export function wearNew(m: Member, kind: ItemKind, always: boolean): void {
  const slot = slotOf(kind);
  if (!slot || (m.worn[slot] && !always)) return;
  putOn(m, kind, slot);
  if (!m.shed.includes(kind)) m.lives += livesOf(m, kind);
}

/** The piece goes into the class armour for the same part, which is then on. The lives that the most grows by are there at once: this happens once for each armour. */
export function mergeInto(m: Member, kind: ItemKind, into: ArmourKind): void {
  const slot = slotOf(into)!;
  const { lives, fullLives } = m;
  takeOff(m, slot);
  m.items = m.items.filter((i) => itemOf(i)?.kind !== kind);
  m.merged = { ...m.merged, [into]: kind };
  putOn(m, into, slot);
  m.lives = lives + m.fullLives - fullLives;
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

/** Before the member drops their only one of this kind: worn gear comes off, and a weapon leaves its upgrades and their hands. */
export function letGo(m: Member, kind: ItemKind): void {
  const slot = slotOf(kind);
  if (slot) {
    if (m.worn[slot] === kind) takeOff(m, slot);
    if (!m.shed.includes(kind)) m.shed = [...m.shed, kind];
  }
  if (!isWeapon(kind)) return;
  takeOut(m, kind);
  if (m.weapon === kind) m.weapon = ROLES[m.role].first;
}

/**
 * What a player asked to do with their things, in order: `fit` or `fit:<kind>` (upgrades into the weapon in hand),
 * `out:<weapon>`, `wear:<kind>`, `off:<slot>`, `hold:<weapon>`, `next` (the next weapon), `learn:<stat>` (a skill point into it) or
 * `drink:<potion>`. What isn't possible does nothing.
 */
export function useGear(m: Member, actions: readonly string[], state: Pick<GameState, 'runTicks'> = { runTicks: 0 }): void {
  for (const action of actions) {
    const [what, arg] = action.split(':');
    const kind = arg as ItemKind;
    const slot = GEAR_SLOTS.find((s) => s === arg);
    const stat = STATS.find((s) => s === arg);
    const potion = POTIONS.find((p) => p === arg);
    const weapons = weaponsOf(m);
    if (what === 'fit') fit(m, arg);
    else if (what === 'learn' && stat) learn(m, stat);
    else if (what === 'drink' && potion) drink(state, m, potion);
    else if (what === 'next') m.weapon = weapons[(weapons.indexOf(m.weapon) + 1) % weapons.length]!;
    else if (what === 'hold' && isWeapon(kind) && weapons.includes(kind)) m.weapon = kind;
    else if (what === 'out' && isWeapon(kind) && weapons.includes(kind)) takeOut(m, kind);
    else if (what === 'off' && slot) takeOff(m, slot);
    else if (what === 'wear' && Object.hasOwn(SLOT_OF, kind) && countOf(m, kind) > 0 && m.worn[SLOT_OF[kind]!] !== kind) putOn(m, kind, SLOT_OF[kind]!);
  }
  // As when the power is dropped.
  if (actions.length > 0 && !hasShieldPower(m)) m.shielded = false;
}
