/** The rules of an adventure's items: picking them up, doors, dynamite, turrets, and what a player leaves behind. */
import { BLAST_SHOW_TICKS, PLAYER_RADIUS, TICKS_PER_SECOND, TURRET_HP } from '../game/constants';
import { areaAt } from '../game/maps';
import { distance } from '../game/math';
import { isActive } from '../game/members';
import { turretFits, turretTapPoint } from '../game/turrets';
import type { CoinPile, Drop, DroppedItem, GameState, InputState, Member, Turret, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { everyone } from './away';
import { countOf, firstOf, hasKey, hasTaken, hasShieldPower, isBuff, isDroppable, isPowerUp, isSingle, itemOf, ownedOf, staysThere } from './carried';
import { canUse, isWeapon, ROLES } from './arms';
import { ARMOUR, isArmour } from './armour';
import { letGo, useGear, wearNew } from './gear';
import { gainExtraLife, isDead } from './lives';
import { noPoints } from './levels';
import { noStock } from './recipes';
import { isMaterial, type ItemKind } from './room';
import { theWorld } from './theWorld';
import { blockWalls } from './blocks';
import { withIceWalls, withMoreWalls } from './iceWalls';
import { openAtFirst } from './puzzles';
import { DYNAMITE_RADIUS, PICKUP_REACH, type PlacedGate, wallsWith } from './world';

export const FUSE_TICKS = 3 * TICKS_PER_SECOND;
/** A door opens for a player with its key this close to touching it. */
const DOOR_REACH = 5;
/** A player this close to touching a locked door is told which key it needs, and at a cracked wall what opens it. */
export const DOOR_HINT_REACH = 20;
/** A turret is taken back by a player whose centre is this close to its own. */
export const TURRET_TAKE_REACH = 40;
/** As many coins are dropped at once. */
export const COINS_DROPPED = 50;

/** Everything back at its first place, and nobody has anything. */
export function resetItems(state: GameState): void {
  state.taken = [];
  state.dropped = [];
  state.opened = openAtFirst();
  state.stock = noStock();
  state.puzzles = [];
  state.levers = [];
  state.fuses = [];
  state.cracks = [];
  state.blasts = [];
  state.turrets = [];
  state.coins = [];
  state.roundedUp = false;
  state.paid = [];
  for (const m of state.players) Object.assign(m, { items: [], worn: {}, fitted: {}, weapon: ROLES[m.role].first, purse: 0, crafted: [], gems: {}, merged: {}, shed: [], level: 1, points: noPoints() });
  useWallsOf(state);
}

/** The walls as they are with the state's doors, cracked walls and gates open, its blocks, and the ice walls that stand. */
export function useWallsOf(state: GameState): void {
  const world = theWorld();
  state.walls = world ? withIceWalls(withMoreWalls(wallsWith(world, state.opened), blockWalls(state)), state.iceWalls) : [];
}

export function open(state: GameState, gates: readonly number[]): void {
  if (gates.length === 0) return;
  state.opened = [...state.opened, ...gates];
  useWallsOf(state);
}

/** The closed doors or cracked walls for which `test` holds, by number. */
export function closedGates(state: GameState, test: (gate: PlacedGate) => boolean): number[] {
  return (theWorld()?.gates ?? []).flatMap((gate, i) => (!state.opened.includes(i) && test(gate) ? [i] : []));
}

/** The items lying on the ground: those at their first place (some only once a boss is defeated), then those players left behind. */
export function itemsOnGround(state: Pick<GameState, 'taken' | 'dropped' | 'bosses'>): DroppedItem[] {
  const taken = new Set(state.taken);
  const first = (theWorld()?.items ?? []).flatMap((p, item) => (taken.has(item) || (p.guard !== null && state.bosses.some((b) => b.id === p.guard)) ? [] : [{ item, x: p.x, y: p.y }]));
  return [...first, ...state.dropped];
}

/** With their own key, or one of a dead teammate: nobody can take it from the body, and nobody should be stuck without it. */
const canUnlock = (state: GameState, m: Member, key: string): boolean => hasKey(m, key) || state.players.some((o) => isDead(o) && hasKey(o, key));

/** What one player does with items in a tick, after they have moved. `decides`: not in a browser running ahead, which gives no lives. */
export function updateItemsOf(state: GameState, input: InputState, m: Member, decides: boolean): void {
  forgetDropped(state, m);
  useGear(m, input.gear ?? [], state);
  dropThings(state, m, input.drop ?? []);
  pickUp(state, m, decides);
  open(state, closedGates(state, (g) => g.key !== null && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_REACH && canUnlock(state, m, g.key)));
  if (input.grenade) lightDynamite(state, m);
  updateTurret(state, input, m);
}

/** Without the mark of who it belonged to. */
const unmarked = <T extends { from?: number; by?: number }>(thing: T, mark: 'from' | 'by', slot: number): T => {
  if (thing[mark] !== slot) return thing;
  const rest = { ...thing };
  delete rest[mark];
  return rest;
};

/** Once the member has gone away from what they dropped, they pick it up like anyone else. */
function forgetDropped(state: GameState, m: Member): void {
  const away = (d: DroppedItem | CoinPile) => d.by === m.slot && distance(m, d) > PICKUP_REACH;
  if (state.dropped.some(away)) state.dropped = state.dropped.map((d) => (away(d) ? unmarked(d, 'by', m.slot) : d));
  if (state.coins.some(away)) state.coins = state.coins.map((c) => (away(c) ? unmarked(c, 'by', m.slot) : c));
}

/** Puts items, and in a group coins, on the ground where the member stands. */
export function dropThings(state: GameState, m: Member, things: readonly Drop[]): void {
  for (const what of things) drop(state, m, what);
}

function drop(state: GameState, m: Member, what: Drop): void {
  if (what === 'coins') return state.mode === 'group' ? dropCoins(state, m) : undefined;
  const kind = itemOf(what)?.kind;
  if (!kind || !m.items.includes(what) || !isDroppable(what)) return;
  if (countOf(m, kind) === 1) letGo(m, kind);
  without(m, what);
  // One still lies at its first place for everyone, so this one needn't be there more than once.
  if (staysThere(kind) && !isPowerUp(what)) state.dropped = state.dropped.filter((d) => d.item !== what);
  state.dropped = [...state.dropped, { item: what, x: m.x, y: m.y, by: m.slot }];
  // How long it takes until it is back stays theirs, for when they have the power again.
  if (!hasShieldPower(m)) m.shielded = false;
}

function dropCoins(state: GameState, m: Member): void {
  const value = Math.min(COINS_DROPPED, m.purse);
  if (value <= 0) return;
  m.purse -= value;
  const pile = state.coins.find((c) => c.by === m.slot);
  state.coins = pile ? state.coins.map((c) => (c === pile ? { ...c, value: c.value + value } : c)) : [...state.coins, { x: m.x, y: m.y, value, by: m.slot }];
}

function pickUp(state: GameState, m: Member, decides: boolean): void {
  for (const lying of itemsOnGround(state)) {
    const { item } = lying;
    if (lying.by === m.slot || distance(m, lying) > PICKUP_REACH) continue;
    const kind = itemOf(item)?.kind;
    if ((kind && isSingle(kind) && ownedOf(m, kind) > 0) || hasTaken(m, item)) continue;
    if ((isWeapon(kind) && !canUse(m.role, kind)) || (isArmour(kind) && ARMOUR[kind].role !== m.role)) continue;
    // Every piece is there once for each player, now and later.
    if (isMaterial(kind)) state.stock = { ...state.stock, [kind]: state.stock[kind] + 1 };
    else if (kind === 'life') {
      if (!decides) continue;
      gainExtraLife(m);
    } else {
      m.items = [...m.items, item];
      if (kind) wearNew(m, kind, false);
    }
    // Only this one: power-ups of a kind all have the same number.
    if (state.dropped.includes(lying)) state.dropped = state.dropped.filter((d) => d !== lying);
    // At its first place it stays for everyone else.
    else if (!kind || !staysThere(kind)) state.taken = [...state.taken, item];
  }
}

/** Takes one item with this number from the member; bought ones of a kind all have the same. */
export function without(m: Member, item: number): void {
  const at = m.items.indexOf(item);
  m.items = m.items.filter((_, i) => i !== at);
}

function lightDynamite(state: GameState, m: Member): void {
  const item = firstOf(m.items, 'dynamite');
  if (item === undefined) return;
  without(m, item);
  state.fuses = [...state.fuses, { item, x: m.x, y: m.y, ticks: FUSE_TICKS }];
}

/** Whether dynamite at p blows up this gate: a cracked wall in the same room, near enough. */
function blowsUp(state: GameState, p: Vec, g: PlacedGate): boolean {
  const room = areaAt(state, p);
  return g.opens === 'blast' && g.x >= room.x && g.x < room.x + room.w && distanceToRect(p, g) <= DYNAMITE_RADIUS;
}

/** Once per tick, before the players: burns the fuses down, blows up what is due, and ages the blasts on screen. */
export function updateDynamite(state: GameState): void {
  if (state.blasts.length > 0) {
    state.blasts = state.blasts.map((b) => ({ ...b, ageTicks: b.ageTicks + 1 })).filter((b) => b.ageTicks < BLAST_SHOW_TICKS);
  }
  if (state.fuses.length === 0) return;
  for (const f of state.fuses) f.ticks--;
  for (const f of state.fuses.filter((x) => x.ticks <= 0)) {
    open(state, closedGates(state, (g) => blowsUp(state, f, g)));
    state.blasts = [...state.blasts, { x: f.x, y: f.y, ageTicks: 0 }];
    // It lies at its first place again, so nobody can waste it.
    state.taken = state.taken.filter((i) => i !== f.item);
  }
  state.fuses = state.fuses.filter((f) => f.ticks > 0);
}

/** The placed turret the member can take back, or undefined. */
export function turretToTake(state: Pick<GameState, 'turrets'>, m: Vec): Turret | undefined {
  return state.turrets.filter((t) => distance(t, m) <= TURRET_TAKE_REACH).sort((a, b) => distance(a, m) - distance(b, m))[0];
}

/** Key 3 or the touch button: takes back a turret next to the member, otherwise places one they carry. */
function updateTurret(state: GameState, input: InputState, m: Member): void {
  if (m.placing === 'turret') {
    if (input.turret || input.close || countOf(m, 'turret') === 0) m.placing = null;
    else if (input.place && input.aim) placeTurret(state, m, input.aim);
    return;
  }
  if (!input.turret && !input.turretTap) return;
  const near = turretToTake(state, m);
  if (near) {
    state.turrets = state.turrets.filter((t) => t !== near);
    if (near.item !== undefined) m.items = [...m.items, near.item];
  } else if (countOf(m, 'turret') > 0) {
    if (input.turret) m.placing = 'turret';
    else placeTurret(state, m, turretTapPoint(state, m));
  }
}

function placeTurret(state: GameState, m: Member, p: Vec | null): void {
  const item = firstOf(m.items, 'turret');
  if (item === undefined || !p || !turretFits(state, p, m)) return;
  without(m, item);
  state.turrets = [...state.turrets, { x: p.x, y: p.y, hp: TURRET_HP, owner: m.slot, cooldownTicks: 0, bossTouchTicks: 0, item }];
  m.placing = null;
}

/** The member's items for which `test` holds lie on the ground where they are. `from`: whose they stay, if they died. */
function putDown(state: GameState, m: Member, test: (item: number) => boolean, from: Pick<DroppedItem, 'from'> = {}): void {
  const left = m.items.filter(test);
  if (left.length === 0) return;
  m.items = m.items.filter((i) => !test(i));
  state.dropped = [...state.dropped, ...left.map((item) => ({ item, x: m.x, y: m.y, ...from }))];
}

/** Someone dies and keeps all they have. Only their hearts lie at the body, for anyone to bring them back with, and are theirs again if the group continues before that. */
export const dropAtBody = (state: GameState, m: Member): void => putDown(state, m, (i) => itemOf(i)?.kind === 'heart', { from: m.slot });

/** Someone won't come back: nothing on the ground is theirs any more, nor what they carried but their buffs. Their coins lie in one pile. */
export function leaveItems(state: GameState, m: Member): void {
  putDown(state, m, (i) => !isBuff(i));
  if (m.purse > 0) state.coins = [...state.coins, { x: m.x, y: m.y, value: m.purse }];
  m.purse = 0;
  nobodys(state, m);
}

function nobodys(state: GameState, m: Member): void {
  const free = <T extends DroppedItem | CoinPile>(thing: T): T => unmarked(unmarked(thing, 'from', m.slot), 'by', m.slot);
  state.dropped = state.dropped.map(free);
  state.coins = state.coins.map(free);
}

/** Without these a group could be stuck while their owner is gone. */
const NEEDED: readonly (ItemKind | undefined)[] = ['key', 'dynamite'];

/** Someone is gone while others play on: what these may need lies where the one was. The rest waits for them, but what lay at their body is anyone's. */
export function leaveNeeded(state: GameState, m: Member): void {
  putDown(state, m, (i) => NEEDED.includes(itemOf(i)?.kind));
  nobodys(state, m);
}

/** The member gets another slot, or a number while they are gone, and what lies there marked as theirs stays it. */
export function markAs(state: GameState, m: Member, slot: number): void {
  const moved = <T extends DroppedItem | CoinPile>(thing: T): T =>
    thing.from === m.slot || thing.by === m.slot ? { ...thing, ...(thing.from === m.slot ? { from: slot } : {}), ...(thing.by === m.slot ? { by: slot } : {}) } : thing;
  state.dropped = state.dropped.map(moved);
  state.coins = state.coins.map(moved);
  m.slot = slot;
}

/** Everyone has back the hearts they died with, if they still lie there (coins and other things only in an adventure saved when those fell too). What would do nothing for them stays on the ground. */
export function giveBack(state: GameState): void {
  for (const m of everyone(state)) {
    for (const lying of state.dropped.filter((d) => d.from === m.slot)) {
      const kind = itemOf(lying.item)?.kind;
      if (isSingle(kind) && ownedOf(m, kind!) > 0) continue;
      m.items = [...m.items, lying.item];
      state.dropped = state.dropped.filter((d) => d !== lying);
    }
    for (const c of state.coins) if (c.from === m.slot) m.purse += c.value;
    state.coins = state.coins.filter((c) => c.from !== m.slot);
  }
}

/** The key that a locked door next to the member needs and neither they nor a dead teammate has, or null. */
export function missingKey(state: GameState, m: Member): string | null {
  if (!isActive(m)) return null;
  const near = closedGates(state, (g) => g.key !== null && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_HINT_REACH && !canUnlock(state, m, g.key));
  return near.length > 0 ? theWorld()!.gates[near[0]!]!.key : null;
}

/** Whether the member stands at a cracked wall that no burning dynamite is about to blow up. */
export function atCrackedWall(state: GameState, m: Member): boolean {
  if (!isActive(m)) return false;
  return closedGates(state, (g) => g.opens === 'blast' && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_HINT_REACH && !state.fuses.some((f) => blowsUp(state, f, g))).length > 0;
}
