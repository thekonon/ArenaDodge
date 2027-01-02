/**
 * Arenas: the rooms of all bosses but the plain one. Nobody gets out until the boss is defeated; it may heal, brings new
 * enemies, and leaves power-ups for the damage it takes. What is chosen at random is the server's to decide.
 */
import { PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { activePlayers } from '../game/members';
import { nextRandom } from '../game/rng';
import type { Boss, GameState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { type Crowd, rulesOf } from './difficulty';
import { countOf, hasShieldPower, MAX_BUFFS, POWER_UP_KINDS, powerUpNumber, type PowerUpKind } from './carried';
import { marked } from './frostEnemies';
import { roomExplored } from './explored';
import { keepIceWalls } from './frostKing';
import { bossNear, COMING_TICKS, isSpecialBoss, roomOf } from './enemies';
import { isGreatBoss, isKingdomBoss, isSpecialKind, type EnemyKind } from './room';
import { theWorld } from './theWorld';
import { inRoomArea, type Room, type Teleport, type World } from './world';

/** An awake arena boss regains 1 health this often: 5 a second. */
export const HEAL_EVERY_TICKS = TICKS_PER_SECOND / 5;
/** The first kingdom boss of a group only 1 a second: starting weapons deal little more than 5. */
export const FIRST_HEAL_EVERY_TICKS = TICKS_PER_SECOND;
export const BRING_EVERY_TICKS = 10 * TICKS_PER_SECOND;
/** What a boss brings each time. */
export const BROUGHT = { chaser: 8, shooter: 2 } as const;
/** Bosses bring new enemies only up to this many in the rooms where living players are… */
export const MAX_ALIVE = 150;
/** …and the crowd at half health up to this many. */
export const MAX_ALIVE_WITH_CROWD = 200;
/** On Easy a power-up comes for this much damage, or a tenth of the boss's health if that is more. */
export const DAMAGE_PER_POWER_UP = 100;
/** How many times more health a kingdom's boss has when none, one, or two others are defeated: power-ups are kept, so players are far stronger by then. */
export const GROWTH = [1, 4, 7] as const;
const BOSS_NAMES: Partial<Record<EnemyKind, string>> = { 'laser-boss': 'Laser boss', 'wave-boss': 'Wave boss', 'charge-boss': 'Charging beast', 'main-boss': 'Main boss', 'frost-king': 'Frost King', 'volcano-king': 'Volcano King' };
/** New enemies appear at least this far from living players and from each other, where there is room. */
export const BROUGHT_DISTANCE = 200;
const BROUGHT_APART = 60;
/** The same for power-ups, and how far they are from the boss. */
export const POWER_UP_DISTANCE = 60;
const POWER_UP_BOSS_DISTANCE = 120;
/** Free space around a place where something appears. */
const PLACE_CLEARANCE = 20;
const CELL = 20;
/** A player this close to a closed teleport is told why it is closed. */
const CLOSED_HINT_REACH = 45;

/** Whether the teleport is a portal to where nobody has been yet. */
export const isUnknownPortal = (state: Pick<GameState, 'explored'>, pad: Teleport): boolean => pad.portal !== undefined && !roomExplored(state, pad.portal);

/** Whether the teleport leads out of an arena or fight room that isn't won yet, or to where nobody has been. With open rooms only arenas are closed. */
export function isClosed(state: Pick<GameState, 'beaten' | 'difficulty' | 'explored'>, pad: Teleport): boolean {
  if (isUnknownPortal(state, pad)) return true;
  if (pad.closedBy === null || state.beaten.includes(pad.closedBy)) return false;
  return !rulesOf(state).openRooms || theWorld()?.rooms[pad.closedBy]?.waves === 0;
}

/** For each teleport into an arena from outside, the number of that arena. Rooms never change, so once for each world. */
const waysIn = new WeakMap<World, Map<Teleport, number>>();
function arenaBehind(world: World, pad: Teleport): number | undefined {
  let ways = waysIn.get(world);
  if (!ways) {
    const arenas = new Set(world.enemies.filter((e) => isSpecialKind(e.kind)).map((e) => e.room));
    const roomAt = (p: Vec) => world.rooms.findIndex((r) => inRoomArea(r, p));
    const byKey = new Map(world.teleports.map((t) => [t.key, roomAt(t)]));
    ways = new Map(world.teleports.flatMap((t): [Teleport, number][] => {
      const to = t.to === null ? undefined : byKey.get(t.to);
      return to !== undefined && arenas.has(to) && to !== byKey.get(t.key) ? [[t, to]] : [];
    }));
    waysIn.set(world, ways);
  }
  return ways.get(pad);
}

/** Whether the teleport leads to an arena whose boss isn't defeated yet. */
export function leadsToBoss(state: Pick<GameState, 'beaten'>, pad: Teleport): boolean {
  const world = theWorld();
  const arena = world ? arenaBehind(world, pad) : undefined;
  return arena !== undefined && !state.beaten.includes(arena);
}

/** The closed teleport the member stands at, or undefined. */
export const closedTeleportAt = (state: GameState, m: Member): Teleport | undefined =>
  (theWorld()?.teleports ?? []).find((t) => isClosed(state, t) && distance(t, m) <= CLOSED_HINT_REACH);
export const atClosedTeleport = (state: GameState, m: Member): boolean => closedTeleportAt(state, m) !== undefined;

/** The arena's boss that p's room has, as the large health bar shows it, or null. */
export function arenaBoss(state: GameState, p: Vec): { name: string; hp: number; maxHp: number } | null {
  const boss = bossNear(state, p);
  if (state.game !== 'adventure' || !boss || !isSpecialBoss(boss)) return null;
  const kind = theWorld()!.enemies[boss.id!]!.kind;
  return { name: BOSS_NAMES[kind] ?? '', hp: boss.hp, maxHp: boss.maxHp };
}

/** The ticks in which an arena's boss regains 1 health, or null if it doesn't. One that began with the health its designer gave it is a group's first: all later ones have more. */
export function healEvery(state: Pick<GameState, 'difficulty'>, world: World, boss: Boss): number | null {
  if (!rulesOf(state).bossesHeal) return null;
  const { kind, hits } = world.enemies[boss.id!]!;
  return isKingdomBoss(kind) && boss.maxHp === hits ? FIRST_HEAL_EVERY_TICKS : HEAL_EVERY_TICKS;
}

/** One tick of being awake: the boss regains 1 health every so many ticks, or never. */
export function stayAwake(boss: Boss, every: number | null): void {
  boss.awakeTicks = (boss.awakeTicks ?? 0) + 1;
  if (every !== null && boss.awakeTicks % every === 0) boss.hp = Math.min(boss.maxHp, boss.hp + 1);
}

/** The health an arena's boss begins a fight with now. */
export function fullHealth(state: Pick<GameState, 'beaten' | 'difficulty'>, world: World, boss: Boss): number {
  const { kind, hits } = world.enemies[boss.id!]!;
  if (isGreatBoss(kind)) return Math.round(hits * rulesOf(state).boss.mainHealth);
  if (!isKingdomBoss(kind)) return hits;
  const defeated = world.enemies.filter((e) => isKingdomBoss(e.kind) && state.beaten.includes(e.room)).length;
  return hits * GROWTH[Math.min(defeated, GROWTH.length - 1)]!;
}

/** Nobody is left to fight it: the boss forgets the fight. */
export function restoreBoss(boss: Boss, health: number): void {
  boss.maxHp = health;
  boss.hp = health;
  boss.next = 0;
  boss.awakeTicks = 0;
  boss.dealt = 0;
  boss.given = 0;
  delete boss.crowded;
  delete boss.weakened;
  delete boss.facing;
  delete boss.shieldDown;
}

const placesOf = new WeakMap<Room, Vec[]>();
/** Everywhere in the room that players can walk to from its teleports with all doors closed, with some space around. */
export function arenaPlaces(world: World, index: number): Vec[] {
  const room = world.rooms[index]!;
  const known = placesOf.get(room);
  if (known) return known;
  const blocks = [...room.walls, ...world.gates.filter((g) => g.room === index)];
  const cols = Math.floor(room.w / CELL);
  const rows = Math.floor(room.h / CELL);
  const centre = (i: number): Vec => ({ x: room.x + ((i % cols) + 0.5) * CELL, y: room.y + (Math.floor(i / cols) + 0.5) * CELL });
  const space = (p: Vec) => Math.min(p.x - room.x, p.y - room.y, room.x + room.w - p.x, room.y + room.h - p.y, ...blocks.map((b) => distanceToRect(p, b)));
  const seen = new Uint8Array(cols * rows);
  const todo: number[] = [];
  const places: Vec[] = [];
  const visit = (i: number) => {
    if (seen[i]) return;
    seen[i] = 1;
    const p = centre(i);
    const free = space(p);
    if (free < PLAYER_RADIUS) return;
    todo.push(i);
    if (free >= PLACE_CLEARANCE) places.push(p);
  };
  const arrivals = new Set(world.teleports.map((t) => t.to));
  for (const pad of world.teleports.filter((t) => arrivals.has(t.key) && inRoomArea(room, t))) {
    visit(Math.min(rows - 1, Math.floor((pad.y - room.y) / CELL)) * cols + Math.min(cols - 1, Math.floor((pad.x - room.x) / CELL)));
  }
  while (todo.length > 0) {
    const i = todo.pop()!;
    if (i % cols > 0) visit(i - 1);
    if (i % cols < cols - 1) visit(i + 1);
    if (i >= cols) visit(i - cols);
    if (i < seen.length - cols) visit(i + cols);
  }
  placesOf.set(room, places);
  return places;
}

/** A random place at least so far from each of these things; the one furthest from the nearest of them if there is none. */
function pickPlace(state: GameState, places: readonly Vec[], away: readonly { from: Vec; by: number }[]): Vec | undefined {
  const fits = (p: Vec) => away.every(({ from, by }) => distance(p, from) >= by);
  const any = (list: readonly Vec[]) => list[Math.floor(nextRandom(state) * list.length)];
  // Nearly always one of a few tries fits, without looking at every place of a large room.
  for (let i = 0; i < 20; i++) {
    const p = any(places);
    if (p && fits(p)) return p;
  }
  const free = places.filter(fits);
  if (free.length > 0) return any(free);
  // How much is missing at the worst of them.
  const lack = (p: Vec) => Math.max(...away.map(({ from, by }) => by - distance(p, from)));
  return places.reduce<Vec | undefined>((best, p) => (best && lack(best) <= lack(p) ? best : p), undefined);
}

/** These enemies are marked in the arena, as long as the rooms with players have fewer than `most`. */
function bringEnemies(state: GameState, world: World, index: number, players: readonly Member[], crowd: Partial<Crowd>, most: number): void {
  const busy = new Set(activePlayers(state).map((m) => world.rooms.findIndex((room) => inRoomArea(room, m))));
  const alive = [...state.enemies, ...state.shooters, ...state.bosses, ...state.coming].filter((foe) => busy.has(roomOf(world, foe))).length;
  const kinds = (Object.keys(crowd) as (keyof Crowd)[]).flatMap((kind) => Array.from({ length: crowd[kind]! }, () => kind));
  const away: { from: Vec; by: number }[] = players.map((from) => ({ from, by: BROUGHT_DISTANCE }));
  for (const kind of kinds.slice(0, Math.max(0, most - alive))) {
    const p = pickPlace(state, arenaPlaces(world, index), away);
    if (!p) return;
    away.push({ from: p, by: BROUGHT_APART });
    state.coming = [...state.coming, { id: state.nextFoe++, ticks: COMING_TICKS, kind, room: index, x: p.x, y: p.y }];
  }
}

/** Every second one is damage; so is one that nobody here has a use for. */
function pickKind(state: GameState, players: readonly Member[]): PowerUpKind {
  if (nextRandom(state) < 0.5) return 'damage';
  const others = POWER_UP_KINDS.filter((k) => k !== 'damage');
  const kind = others[Math.floor(nextRandom(state) * others.length)]!;
  const most = kind === 'life' ? Infinity : MAX_BUFFS;
  return players.some((m) => (kind === 'shield' ? !hasShieldPower(m) : countOf(m, kind) < most)) ? kind : 'damage';
}

function leavePowerUp(state: GameState, world: World, index: number, boss: Boss, players: readonly Member[]): void {
  const room = world.rooms[index]!;
  const p = pickPlace(state, arenaPlaces(world, index), [
    ...players.map((from) => ({ from, by: POWER_UP_DISTANCE })),
    ...state.dropped.filter((d) => inRoomArea(room, d)).map((from) => ({ from, by: POWER_UP_DISTANCE })),
    { from: boss, by: POWER_UP_BOSS_DISTANCE },
  ]);
  if (p) state.dropped = [...state.dropped, { item: powerUpNumber(pickKind(state, players)), x: p.x, y: p.y }];
}

/** How many power-ups the boss has to have left by now for the damage dealt to it. */
function powerUpsDue(state: GameState, boss: Boss): number {
  const { powerUps } = rulesOf(state).boss;
  const dealt = boss.dealt ?? 0;
  return powerUps === null ? Math.floor(dealt / Math.max(DAMAGE_PER_POWER_UP, boss.maxHp / 10)) : Math.min(powerUps, Math.floor((dealt * powerUps) / boss.maxHp));
}

/** Only on the server, once per tick after everything has moved: what the arenas' bosses bring and leave, and the end of a fight. */
export function updateArenas(state: GameState, defeated: readonly Boss[]): void {
  const world = theWorld();
  if (!world) return;
  const { crowd, mainCrowd, powerUps } = rulesOf(state).boss;
  const leaveUpTo = (boss: Boss, index: number, players: readonly Member[], count: number) => {
    for (; (boss.given ?? 0) < count; boss.given = (boss.given ?? 0) + 1) leavePowerUp(state, world, index, boss, players);
  };
  const playersIn = (index: number) => activePlayers(state).filter((m) => inRoomArea(world.rooms[index]!, m));
  for (const boss of defeated.filter(isSpecialBoss)) {
    const index = roomOf(world, boss);
    const room = world.rooms[index]!;
    const elsewhere = (foe: { id?: number; room?: number }) => roomOf(world, foe) !== index;
    state.beaten = [...state.beaten, index];
    state.facing = null;
    state.enemies = state.enemies.filter(elsewhere);
    state.shooters = state.shooters.filter(elsewhere);
    state.coming = state.coming.filter(elsewhere);
    state.shooterShots = state.shooterShots.filter((s) => !inRoomArea(room, s));
    state.frost = state.frost.filter((c) => !(marked(c) || c.volcano) || !inRoomArea(room, c));
    keepIceWalls(state, (w) => !inRoomArea(room, w));
    if (powerUps !== null) leaveUpTo(boss, index, playersIn(index), powerUps);
  }
  for (const boss of state.bosses) {
    if (!boss.awake || !isSpecialBoss(boss)) continue;
    const index = roomOf(world, boss);
    const players = playersIn(index);
    if (players.length === 0) continue;
    if (boss.awakeTicks && boss.awakeTicks % BRING_EVERY_TICKS === 0) bringEnemies(state, world, index, players, BROUGHT, MAX_ALIVE);
    const now = isGreatBoss(world.enemies[boss.id!]!.kind) ? mainCrowd : crowd;
    if (now && !boss.crowded && boss.hp <= boss.maxHp / 2) {
      boss.crowded = true;
      bringEnemies(state, world, index, players, now, MAX_ALIVE_WITH_CROWD);
    }
    leaveUpTo(boss, index, players, powerUpsDue(state, boss));
  }
}
