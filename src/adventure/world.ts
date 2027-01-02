/**
 * The adventure world: every room side by side on one big hidden map, joined by teleports. Who is in
 * which room follows from where they are, so a teleport only has to move a player.
 */
import { PLAYER_RADIUS } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { enoughFor, recipesOf, type Stock, stockOf } from './recipes';
import { LeverCheck, PuzzleCheck } from './puzzleCheck';
import { blockRoomOf, type BlockRoom, type Puzzle, puzzleMistakes, puzzlesOf } from './puzzlePlan';
import { CELL, Walker } from './walker';
import { at, isBossKind, isSpecialKind, makesWaves, readRoom, type Crafter, type EnemyPlan, type Gate, type Ground, type Item, PLATE_SIZE, type RoomPlan, type Sign, type Theme } from './room';

/** Empty space between two rooms on the hidden map: more than a move that is smoothed (MAX_GLIDE). */
export const ROOM_GAP = 200;
/** A teleport takes a player whose centre comes this close to its own… */
export const TELEPORT_RADIUS = 20;
/** …and one who arrived on it only after they have been this far away. */
export const TELEPORT_LEAVE_RADIUS = 30;
/** A player whose centre is this close to the exit's is at the exit. */
export const EXIT_RADIUS = 60;
/** An item is picked up by a player whose centre comes this close to its own. */
export const PICKUP_REACH = 30;
/** Dynamite blows up every cracked wall of its room with a part this close to it. */
export const DYNAMITE_RADIUS = 120;
/** A shop is used by a player whose centre is this close to its own. */
export const SHOP_REACH = 60;
export const MAX_ITEMS = 200;
/** A world's files may have this many enemies… */
export const MAX_ENEMIES = 700;
/** …of which so many wait in one room from the start. */
export const MAX_WAITING = 60;
/** Free space needed around an enemy and around the boss, and how far both are from where players arrive. */
const ENEMY_CLEARANCE = 20;
const BOSS_CLEARANCE = 50;
const ENEMY_ARRIVAL_DISTANCE = 200;
/** Free space needed around a teleport or an item, and around the start, the exit and a shop. */
const TELEPORT_CLEARANCE = 20;
const START_CLEARANCE = 80;
/** Least distance between two teleports, or a teleport and the start, the exit or a shop. */
const PAD_DISTANCE = 100;
export interface Room extends Wall {
  id: string;
  title: string;
  /** Its walls, on the hidden map. */
  walls: Wall[];
  /** How many waves of enemies come in it; 0 when it is no fight room. */
  waves: number;
  theme: Theme | null;
  /** It has ice to slide on. */
  icy: boolean;
  /** Hits cost nothing in it, and its enemies come back when nobody is there. */
  practice: boolean;
  /** Players heat up in it (`heat.ts`). */
  hot: boolean;
  /** The key of the teleport where players continue: in an arena after its boss, elsewhere after arriving on it. */
  checkpoint: string | null;
}

export interface Teleport extends Vec {
  /** `room/name`: how other teleports refer to it. */
  key: string;
  to: string | null;
  /** The number of the room it leads out of when that is an arena or a fight room: closed until the fight there is won. */
  closedBy: number | null;
  /** A portal: the number of the room that somebody has to have been in before it opens. */
  portal?: number;
}

/** `room`: the number of the room it is in. */
export interface PlacedGate extends Gate {
  room: number;
}
export interface PlacedEnemy extends EnemyPlan {
  room: number;
}
export interface PlacedGround extends Ground {
  room: number;
}
/** `ground`: the number of the field it belongs to. */
export interface Plate extends Wall {
  ground: number;
}
/** `doors`: the numbers of the gates it opens. `free`: what its blocks can't be pushed onto. */
export interface PlacedPuzzle extends Puzzle {
  room: number;
  doors: number[];
  free: BlockRoom;
}
export interface PlacedVolcano extends Vec {
  room: number;
}
/** `gates`: the numbers of those it opens and closes. */
export interface PlacedLever extends Vec {
  room: number;
  gates: number[];
}
/** `guard`: the number of the boss that has to be defeated before the item is there, or null. */
export interface PlacedItem extends Item {
  guard: number | null;
}

export interface World {
  width: number;
  height: number;
  rooms: Room[];
  /** Every room's walls. */
  walls: Wall[];
  teleports: Teleport[];
  start: Vec;
  exit: Vec;
  /** Every item, door, cracked wall and enemy; the game state refers to them by their place in these lists. */
  items: PlacedItem[];
  gates: PlacedGate[];
  ground: PlacedGround[];
  /** The plates that breaking ice consists of; the game state refers to them by their place in this list. */
  plates: Plate[];
  enemies: PlacedEnemy[];
  shops: Vec[];
  craftsmen: Crafter[];
  /** The game state refers to puzzles and levers by their place in these lists. */
  puzzles: PlacedPuzzle[];
  levers: PlacedLever[];
  volcanoes: PlacedVolcano[];
  signs: Sign[];
  /** The number of the room that has the exit when that is an arena: it is only there once the boss is defeated. */
  exitGuard: number | null;
}

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/** Free space around a point of a room: the distance to the nearest wall or edge (negative outside the room). */
function clearance(room: RoomPlan, p: Vec): number {
  return Math.min(p.x, p.y, room.w - p.x, room.h - p.y, ...[...room.walls, ...room.gates].map((wall) => distanceToRect(p, wall)));
}

/** How a message names an item: `key "Cellar key"`, or only its kind. */
const called = (item: Item) => (item.name ? `${item.kind} "${item.name}"` : `${item.kind} item`);

/** Whether p is in the room, at least `margin` from its edges. */
export const inRoomArea = (room: Wall, p: Vec, margin = 0): boolean =>
  p.x >= room.x + margin && p.x <= room.x + room.w - margin && p.y >= room.y + margin && p.y <= room.y + room.h - margin;

const specialBoss = (room: RoomPlan): EnemyPlan | undefined => room.enemies.find((e) => isSpecialKind(e.kind));
const wavesOf = (room: RoomPlan): number => Math.max(0, ...room.enemies.map((e) => e.wave ?? 0));
const leadsOut = (room: RoomPlan, to: string | null): boolean => to !== null && to.split('/')[0] !== room.id;

/** Mistakes in how starts, teleports and exits are placed in a room. */
function placementMistakes(room: RoomPlan): string[] {
  const mistakes: string[] = [];
  const pads = room.teleports.map((t) => ({ p: t, what: `the teleport "${t.name}"`, needs: TELEPORT_CLEARANCE }));
  const marks = [
    ...room.starts.map((p) => ({ p, what: 'the start', needs: START_CLEARANCE })),
    ...room.exits.map((p) => ({ p, what: 'the exit', needs: START_CLEARANCE })),
  ];
  const shops = [...room.shops.map((p) => ({ p, what: 'the shop', needs: START_CLEARANCE })), ...room.craftsmen.map((p) => ({ p, what: 'the craftsman', needs: START_CLEARANCE }))];
  const volcanoes = room.volcanoes.map((p) => ({ p, what: 'the volcano', needs: START_CLEARANCE }));
  const items = room.items.map((item) => ({ p: item, what: `the ${called(item)}`, needs: TELEPORT_CLEARANCE }));
  const enemies = room.enemies.map((e) => ({ p: e, what: `the ${e.kind}`, needs: isBossKind(e.kind) ? BOSS_CLEARANCE : ENEMY_CLEARANCE }));
  for (const { p, what, needs } of [...pads, ...marks, ...shops, ...volcanoes, ...items, ...enemies]) {
    if (clearance(room, p) < needs) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${needs} away from every wall and room edge.`);
  }
  for (const { p, what } of volcanoes) {
    if (!room.hot) mistakes.push(`${room.id}: ${what} at ${at(p)} needs a hot room: switch on the map property "hot".`);
    for (const other of [...pads, ...marks, ...shops]) if (distance(p, other.p) < START_CLEARANCE) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${START_CLEARANCE} away from ${other.what}.`);
  }
  if (room.hot && !room.ground.some((g) => g.kind === 'water' && !g.appears)) mistakes.push(`${room.id}: a hot room needs "water", or players could not cool down.`);
  for (const t of room.teleports) if (t.portal && !leadsOut(room, t.to)) mistakes.push(`${room.id}: the teleport "${t.name}" opens once another room was visited, so it needs "to" with a teleport in one.`);
  for (const { p, what } of enemies) {
    for (const other of [...pads, ...marks.filter((m) => m.what === 'the start'), ...shops]) {
      if (distance(p, other.p) < ENEMY_ARRIVAL_DISTANCE) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${ENEMY_ARRIVAL_DISTANCE} away from ${other.what}.`);
    }
  }
  room.ground.forEach((g, i) => {
    for (const o of room.ground.slice(i + 1)) {
      // One that appears later may cover others.
      if (!g.appears && !o.appears && g.x < o.x + o.w && o.x < g.x + g.w && g.y < o.y + o.h && o.y < g.y + g.h) mistakes.push(`${room.id}: the ${g.kind} at ${at(g)} and the ${o.kind} at ${at(o)} overlap.`);
    }
    if (g.kind === 'lava') {
      if (!room.hot) mistakes.push(`${room.id}: the lava at ${at(g)} needs a hot room: switch on the map property "hot".`);
      for (const { p, what } of [...pads, ...marks, ...shops]) if (distanceToRect(p, g) === 0) mistakes.push(`${room.id}: ${what} at ${at(p)} lies on lava.`);
    }
    if (g.kind !== 'thin-ice') return;
    for (const { p, what, needs } of [...pads, ...marks, ...shops]) {
      if (distanceToRect(p, g) < needs) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${needs} away from the thin-ice at ${at(g)}.`);
    }
  });
  mistakes.push(...puzzleMistakes(room, (p) => clearance(room, p)));
  const bosses = room.enemies.filter((e) => isBossKind(e.kind));
  if (bosses.length > 1) mistakes.push(`${room.id}: a room may have one boss, but has ${bosses.length}: ${bosses.map((b) => `${b.kind} ${at(b)}`).join(', ')}.`);
  const wave = bosses.find((b) => makesWaves(b.kind));
  if (wave && room.walls.length === 0) mistakes.push(`${room.id}: the room of the ${wave.kind} at ${at(wave)} has no walls, but players need walls to hide behind.`);
  const special = specialBoss(room);
  if (special) {
    for (const { what } of [...marks.filter((m) => m.what === 'the start'), ...shops]) mistakes.push(`${room.id}: ${what} can't be in the room of the ${special.kind}, which nobody can leave during the fight.`);
    if (!room.teleports.some((t) => leadsOut(room, t.to))) mistakes.push(`${room.id}: the room of the ${special.kind} needs a teleport that leads to another room, or players couldn't leave after the fight.`);
  }
  const marked = room.teleports.filter((t) => t.checkpoint);
  for (const t of marked) {
    if (!special) {
      if (room.practice || wavesOf(room) > 0) mistakes.push(`${room.id}: the teleport "${t.name}" has "checkpoint", but none in a ${room.practice ? 'practice' : 'fight'} room can.`);
    } else if (!leadsOut(room, t.to)) mistakes.push(`${room.id}: the teleport "${t.name}" has "checkpoint", but it doesn't lead to another room.`);
  }
  if (marked.length > 1) mistakes.push(`${room.id}: only one teleport can have "checkpoint", but ${marked.length} do: ${marked.map((t) => `"${t.name}"`).join(', ')}.`);
  const waves = wavesOf(room);
  if (waves > 0) {
    for (const { what, p } of [...marks, ...shops, ...enemies.filter((e) => isBossKind(e.p.kind))]) mistakes.push(`${room.id}: ${what} at ${at(p)} can't be in a room whose enemies come in waves.`);
    for (const { what, p } of enemies) if (p.wave === null && !isBossKind(p.kind)) mistakes.push(`${room.id}: ${what} at ${at(p)} needs the property "wave", as the others in this room have.`);
    for (let wave = 1; wave < waves; wave++) if (!room.enemies.some((e) => e.wave === wave)) mistakes.push(`${room.id}: wave ${wave} has no enemies, but there is a wave ${waves}.`);
    if (!room.teleports.some((t) => leadsOut(room, t.to))) mistakes.push(`${room.id}: a room whose enemies come in waves needs a teleport that leads to another room, or players couldn't leave after the fight.`);
  }
  if (room.practice) {
    if (room.enemies.length === 0) mistakes.push(`${room.id}: a practice room needs at least one enemy.`);
    for (const { p, what } of enemies) if (isBossKind(p.kind) || p.wave !== null) mistakes.push(`${room.id}: ${what} at ${at(p)} can't be in a practice room${p.wave !== null ? ' with "wave"' : ''}.`);
  }
  if (bosses.length === 0) {
    for (const { p, what } of [...items.filter((i) => i.p.appears), ...enemies.filter((e) => e.p.appears)]) {
      mistakes.push(`${room.id}: ${what} at ${at(p)} has "appears", but the room has no boss.`);
    }
    for (const g of room.ground) if (g.appears) mistakes.push(`${room.id}: the ${g.kind} at ${at(g)} has "appears", but the room has no boss.`);
  }
  const apart = [...pads, ...shops];
  apart.forEach((pad, i) => {
    for (const other of [...apart.slice(i + 1), ...marks]) {
      // Nobody may stand at a shop and a craftsman at once.
      const needs = shops.some((s) => s === pad) && shops.some((s) => s === other) ? 2 * SHOP_REACH : PAD_DISTANCE;
      if (distance(pad.p, other.p) < needs) mistakes.push(`${room.id}: ${pad.what} and ${other.what} must be at least ${needs} apart.`);
    }
  });
  return mistakes;
}

/** Whether a player with these items (standing where `walker` has been) can open the gate. `cleared`: they can get to every enemy in the room. */
function canOpen(gate: Gate, walker: Walker, keys: ReadonlySet<string>, dynamite: boolean, cleared: boolean): boolean {
  if (gate.opens === 'cleared') return cleared;
  // Standing at a door, on the grid: the nearest free cell may be almost a cell further away.
  if (gate.key !== null) return keys.has(gate.key) && walker.reachedRect(gate, PLAYER_RADIUS + CELL);
  return dynamite && walker.reachedRect(gate, DYNAMITE_RADIUS);
}

/** Rooms, teleports, items, enemies and the exit that nobody can get to from the start. */
function reachMistakes(rooms: RoomPlan[], startRoom: RoomPlan): string[] {
  const walkers = new Map<RoomPlan, Walker>();
  const enter = (room: RoomPlan, p: Vec) => {
    let walker = walkers.get(room);
    if (!walker) walkers.set(room, (walker = new Walker(room)));
    walker.walkFrom(p);
  };
  const levers = new Map<RoomPlan, LeverCheck>();
  const puzzles = new PuzzleCheck();
  const used = new Set<string>();
  const pads = rooms.flatMap((room) => room.teleports.map((t) => ({ room, t, key: `${room.id}/${t.name}` })));
  const byKey = new Map(pads.map((p) => [p.key, p]));
  const reached = (p: (typeof pads)[number]) => walkers.get(p.room)?.reached(p.t, TELEPORT_RADIUS) ?? false;
  const found = new Set<Item>();
  const opened = new Set<Gate>();
  enter(startRoom, startRoom.starts[0]!);
  // Nothing is ever used up for good, so what can be reached only grows: go on until nothing new is found.
  for (let more = true; more; ) {
    more = false;
    for (const pad of pads) {
      // A portal leads only to where somebody has been.
      if (used.has(pad.key) || pad.t.portal || !reached(pad)) continue;
      // Out of an arena only after its boss is defeated, out of a fight room after all its waves.
      const boss = specialBoss(pad.room);
      const fight = boss ? [boss] : pad.room.enemies.filter((e) => e.wave !== null);
      if (leadsOut(pad.room, pad.t.to) && !fight.every((e) => walkers.get(pad.room)!.reached(e, PLAYER_RADIUS))) continue;
      used.add(pad.key);
      const to = byKey.get(pad.t.to ?? '');
      if (!to) continue;
      enter(to.room, to.t);
      more = true;
    }
    for (const [room, walker] of walkers) {
      if (room.levers.length === 0) continue;
      let check = levers.get(room);
      if (!check) levers.set(room, (check = new LeverCheck(room)));
      if (check.walk(walker)) more = true;
    }
    for (const [room, walker] of walkers) {
      for (const item of room.items) {
        if (found.has(item) || !walker.reached(item, PICKUP_REACH)) continue;
        // Whoever can walk up to a boss can also defeat it. (A room without one is a mistake of its own.)
        if (item.appears && room.enemies.some((e) => isBossKind(e.kind) && !walker.reached(e, PLAYER_RADIUS))) continue;
        found.add(item);
        more = true;
      }
    }
    const keys = new Set([...found].filter((i) => i.kind === 'key').map((i) => i.name));
    const dynamite = [...found].some((i) => i.kind === 'dynamite');
    for (const [room, walker] of walkers) {
      // Whoever can walk up to an enemy can also shoot it.
      const cleared = room.enemies.every((e) => walker.reached(e, PLAYER_RADIUS));
      for (const gate of room.gates) {
        if (opened.has(gate) || gate.opens === 'lever' || !(gate.opens === 'puzzle' ? puzzles.solves(room, gate.puzzle!, walker) : canOpen(gate, walker, keys, dynamite, cleared))) continue;
        opened.add(gate);
        walker.open(gate);
        more = true;
      }
    }
  }
  const mistakes: string[] = [];
  for (const room of rooms) {
    if (!walkers.has(room)) {
      mistakes.push(`${room.id}: no way leads into this room from the start.`);
      continue;
    }
    for (const pad of pads) if (pad.room === room && !reached(pad)) mistakes.push(`${room.id}: nobody can reach the teleport "${pad.t.name}" from the start.`);
    for (const item of room.items) if (!found.has(item)) mistakes.push(`${room.id}: nobody can reach the ${called(item)} at ${at(item)} from the start.`);
    for (const e of room.enemies) if (!walkers.get(room)!.reached(e, PLAYER_RADIUS)) mistakes.push(`${room.id}: nobody can reach the ${e.kind} at ${at(e)} from the start.`);
    for (const p of room.shops) if (!walkers.get(room)!.reached(p, SHOP_REACH)) mistakes.push(`${room.id}: nobody can reach the shop at ${at(p)} from the start.`);
    for (const p of room.craftsmen) if (!walkers.get(room)!.reached(p, SHOP_REACH)) mistakes.push(`${room.id}: nobody can reach the craftsman at ${at(p)} from the start.`);
    mistakes.push(...puzzles.mistakes(room, walkers.get(room)!), ...(levers.get(room)?.mistakes(walkers.get(room)!) ?? []));
    const boss = specialBoss(room);
    const exitThere = !boss || walkers.get(room)!.reached(boss, PLAYER_RADIUS);
    if (room.exits[0] && !(exitThere && walkers.get(room)!.reached(room.exits[0], EXIT_RADIUS))) mistakes.push(`${room.id}: nobody can reach the exit from the start.`);
  }
  return mistakes;
}

/** Where players continue after an arena's boss: where its marked teleport leads, or else the first one that leads out. In any other room, the marked teleport itself. */
function checkpointIn(room: RoomPlan): string | null {
  if (!specialBoss(room)) {
    const pad = room.teleports.find((t) => t.checkpoint);
    return pad ? `${room.id}/${pad.name}` : null;
  }
  const out = room.teleports.filter((t) => leadsOut(room, t.to) && !t.portal);
  return (out.find((t) => t.checkpoint) ?? out[0])?.to ?? null;
}

/** The plates of a field of breaking ice, row by row. */
const platesOf = (g: Ground): Wall[] =>
  Array.from({ length: (g.w * g.h) / PLATE_SIZE ** 2 }, (_, i) => {
    const cols = g.w / PLATE_SIZE;
    return { x: g.x + (i % cols) * PLATE_SIZE, y: g.y + Math.floor(i / cols) * PLATE_SIZE, w: PLATE_SIZE, h: PLATE_SIZE };
  });

/** Puts the rooms side by side on the hidden map. */
function lay(rooms: RoomPlan[]): World {
  const world: World = { width: 0, height: 0, rooms: [], walls: [], teleports: [], start: { x: 0, y: 0 }, exit: { x: 0, y: 0 }, items: [], gates: [], ground: [], plates: [], enemies: [], shops: [], craftsmen: [], puzzles: [], levers: [], volcanoes: [], signs: [], exitGuard: null };
  let left = 0;
  for (const [room, plan] of rooms.entries()) {
    const x = left;
    const moved = (p: Vec): Vec => ({ x: p.x + x, y: p.y });
    const walls = plan.walls.map((wall) => ({ ...wall, x: wall.x + x }));
    world.rooms.push({ id: plan.id, title: plan.title, x, y: 0, w: plan.w, h: plan.h, walls, waves: wavesOf(plan), theme: plan.theme, icy: plan.ground.some((g) => g.kind === 'ice'), practice: plan.practice, hot: plan.hot, checkpoint: checkpointIn(plan) });
    world.walls.push(...walls);
    world.teleports.push(...plan.teleports.map((t) => ({
      ...moved(t), key: `${plan.id}/${t.name}`, to: t.to, closedBy: (specialBoss(plan) || wavesOf(plan) > 0) && leadsOut(plan, t.to) ? room : null,
      ...(t.portal ? { portal: rooms.findIndex((r) => r.id === t.to!.split('/')[0]) } : {}),
    })));
    const boss = plan.enemies.findIndex((e) => isBossKind(e.kind));
    const guard = boss < 0 ? null : world.enemies.length + boss;
    world.items.push(...plan.items.map((item) => ({ ...item, ...moved(item), guard: item.appears ? guard : null })));
    const firstGate = world.gates.length;
    const gatesWith = (test: (gate: Gate) => boolean) => plan.gates.flatMap((gate, i) => (test(gate) ? [firstGate + i] : []));
    world.gates.push(...plan.gates.map((gate) => ({ ...gate, x: gate.x + x, room })));
    const shifted = <T extends Vec>(list: readonly T[]): T[] => list.map((p) => ({ ...p, x: p.x + x }));
    world.puzzles.push(...puzzlesOf(plan).map((p) => {
      const { area, walls: solid, gates, thinIce, marks, others } = blockRoomOf(plan, p.name);
      const free = { area: { ...area, x }, walls: shifted(solid), gates: shifted(gates), thinIce: shifted(thinIce), marks: shifted(marks), others: shifted(others) };
      return { ...p, plates: shifted(p.plates), targets: shifted(p.targets), blocks: shifted(p.blocks), spots: shifted(p.spots), room, doors: gatesWith((g) => g.puzzle === p.name), free };
    }));
    world.levers.push(...plan.levers.map((lever) => ({ ...moved(lever), room, gates: gatesWith((g) => g.name !== undefined && lever.gates.includes(g.name)) })));
    for (const g of plan.ground) {
      const field = { ...g, x: g.x + x, room };
      if (g.kind === 'thin-ice') world.plates.push(...platesOf(field).map((plate) => ({ ...plate, ground: world.ground.length })));
      world.ground.push(field);
    }
    world.enemies.push(...plan.enemies.map((enemy) => ({ ...enemy, ...moved(enemy), room })));
    world.shops.push(...plan.shops.map(moved));
    world.craftsmen.push(...plan.craftsmen.map((p) => ({ ...moved(p), role: p.role })));
    world.volcanoes.push(...plan.volcanoes.map((p) => ({ ...moved(p), room })));
    if (plan.starts[0]) world.start = moved(plan.starts[0]);
    world.signs.push(...plan.signs.map((sign) => ({ ...sign, ...moved(sign) })));
    if (plan.exits[0]) {
      world.exit = moved(plan.exits[0]);
      world.exitGuard = specialBoss(plan) ? room : null;
    }
    world.width = x + plan.w;
    world.height = Math.max(world.height, plan.h);
    // An even position, so every room lines up with the game's pixels.
    left = Math.ceil((world.width + ROOM_GAP) / 2) * 2;
  }
  return world;
}

/** The world made of these room files (id and text), or every mistake in them. */
export function buildWorld(files: Readonly<Record<string, string>>): { world: World | null; mistakes: string[] } {
  const ids = Object.keys(files).sort();
  if (ids.length === 0) return { world: null, mistakes: ['There are no rooms in the world folder.'] };
  const read = ids.map((id) => ({ id, ...readRoom(id, files[id]!) }));
  const mistakes = read.flatMap((r) => r.mistakes);
  const rooms = read.flatMap((r) => (r.room ? [r.room] : []));
  const unread = new Set(read.filter((r) => !r.room).map((r) => r.id));

  const keys = new Set(rooms.flatMap((room) => room.teleports.map((t) => `${room.id}/${t.name}`)));
  for (const room of rooms) {
    mistakes.push(...placementMistakes(room));
    for (const t of room.teleports) {
      if (t.to === null || unread.has(t.to.split('/')[0]!)) continue;
      if (t.to === `${room.id}/${t.name}`) mistakes.push(`${room.id}: the teleport "${t.name}" leads to itself.`);
      else if (!keys.has(t.to)) mistakes.push(`${room.id}: the teleport "${t.name}" leads to "${t.to}", which doesn't exist. Write it as room/teleport.`);
    }
  }
  for (const kind of ['start', 'exit'] as const) {
    const places = rooms.flatMap((room) => room[`${kind}s`].map((p) => `${room.id} ${at(p)}`));
    if (places.length > 1) mistakes.push(`The world must have one ${kind}, but has ${places.length}: ${places.join(', ')}.`);
    // A room that can't be read may be the one that has it.
    if (places.length === 0 && unread.size === 0) mistakes.push(`The world has no ${kind}.`);
  }
  const items = rooms.flatMap((room) => room.items);
  if (items.length > MAX_ITEMS) mistakes.push(`The world may have ${MAX_ITEMS} items, but has ${items.length}.`);
  if (unread.size === 0) {
    const stock = stockOf(items);
    const have = (...kinds: (keyof Stock)[]) => kinds.filter((m) => stock[m] > 0);
    const roles = new Set(rooms.flatMap((room) => room.craftsmen.map((c) => c.role)));
    const forHim = have('steel', 'crystal', 'feather');
    if (forHim.length > 0 && !roles.has(null)) mistakes.push(`The world has ${forHim.join(', ')}, but no craftsman who makes something of it.`);
    const forClasses = have('hide', 'iron');
    if (forClasses.length > 0 && ![...roles].some((r) => r !== null)) mistakes.push(`The world has ${forClasses.join(', ')}, but no craftsman with a "role" who makes something of it.`);
    for (const role of roles) {
      if (recipesOf(role).some((r) => enoughFor(stock, r.needs))) continue;
      mistakes.push(role === null ? 'The world has a craftsman, but not enough steel, crystals and feathers for anything he makes.' : `The world has a craftsman with the role "${role}", but not enough hide and iron for anything made there.`);
    }
  }
  const enemies = rooms.flatMap((room) => room.enemies);
  if (enemies.length > MAX_ENEMIES) mistakes.push(`The world may have ${MAX_ENEMIES} enemies, but has ${enemies.length}.`);
  for (const room of rooms) {
    const waiting = room.enemies.filter((e) => e.wave === null && !e.appears).length;
    if (waiting > MAX_WAITING) mistakes.push(`${room.id}: a room can have only ${MAX_WAITING} enemies from the start, but this one has ${waiting} that neither come in waves nor are called by a boss.`);
  }
  if (unread.size === 0) {
    const keyNames = new Set(items.filter((i) => i.kind === 'key').map((i) => i.name));
    const dynamite = items.some((i) => i.kind === 'dynamite');
    for (const room of rooms) {
      for (const gate of room.gates) {
        if (gate.opens === 'blast' && !dynamite) mistakes.push(`${room.id}: the cracked wall at ${at(gate)} needs dynamite, but the world has none.`);
        if (gate.opens === 'cleared' && room.enemies.length === 0) mistakes.push(`${room.id}: the door at ${at(gate)} opens when the room is cleared, but the room has no enemies.`);
        if (gate.key !== null && !keyNames.has(gate.key)) mistakes.push(`${room.id}: the door at ${at(gate)} needs the key "${gate.key}", but no key has that name.`);
      }
    }
  }
  const startRooms = rooms.filter((room) => room.starts.length > 0);
  if (unread.size === 0 && startRooms.length === 1) mistakes.push(...reachMistakes(rooms, startRooms[0]!));
  return mistakes.length > 0 ? { world: null, mistakes } : { world: lay(rooms), mistakes };
}

const wallLists = new WeakMap<World, { opened: string; walls: Wall[] }>();
/**
 * Everything that stops characters and bullets once these gates (by number) are open. The same ones give
 * the same list again, so nothing that belongs to the list has to be worked out anew.
 */
export function wallsWith(world: World, opened: readonly number[]): Wall[] {
  if (opened.length >= world.gates.length) return world.walls;
  const key = opened.join();
  const last = wallLists.get(world);
  if (last?.opened === key) return last.walls;
  const gone = new Set(opened);
  const walls = [...world.walls, ...world.gates.filter((_, i) => !gone.has(i))];
  wallLists.set(world, { opened: key, walls });
  return walls;
}

/** Most wall lists kept per room: one for each set of open doors that groups playing at the same time have there. */
const MAX_ROOM_LISTS = 32;
const roomLists = new WeakMap<Room, Map<string, Wall[]>>();
/**
 * The same for one room only. The paths found in it belong to the list (see `src/game/walls.ts`), so doors
 * that open in other rooms, or in another group's adventure, leave it as it is.
 */
export function roomWallsWith(world: World, index: number, opened: readonly number[]): Wall[] {
  const room = world.rooms[index]!;
  const closed = world.gates.flatMap((gate, i) => (gate.room === index && !opened.includes(i) ? [i] : []));
  let lists = roomLists.get(room);
  if (!lists) roomLists.set(room, (lists = new Map()));
  const key = closed.join();
  const walls = lists.get(key) ?? [...room.walls, ...closed.map((i) => world.gates[i]!)];
  // Put last again, so the one unused for longest goes first.
  lists.delete(key);
  lists.set(key, walls);
  if (lists.size > MAX_ROOM_LISTS) lists.delete(lists.keys().next().value!);
  return walls;
}

/** The room p is in, or undefined between rooms. */
export function roomAt(world: World, p: Vec): Room | undefined {
  return world.rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
}
