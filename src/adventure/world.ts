/**
 * The adventure world: every room side by side on one big hidden map, joined by teleports. Who is in
 * which room follows from where they are, so a teleport only has to move a player.
 */
import { PLAYER_RADIUS } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { at, isBossKind, isSpecialKind, makesWaves, readRoom, type EnemyPlan, type Gate, type Ground, type Item, PLATE_SIZE, type RoomPlan, type Sign, type Theme } from './room';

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
export const MAX_ENEMIES = 400;
/** …of which so many are there from the start; bosses bring new ones only up to so many in the whole world. */
export const MAX_ALIVE = 150;
/** Free space needed around an enemy and around the boss, and how far both are from where players arrive. */
const ENEMY_CLEARANCE = 20;
const BOSS_CLEARANCE = 50;
const ENEMY_ARRIVAL_DISTANCE = 200;
/** Free space needed around a teleport or an item, and around the start, the exit and a shop. */
const TELEPORT_CLEARANCE = 20;
const START_CLEARANCE = 80;
/** Least distance between two teleports, or a teleport and the start, the exit or a shop. */
const PAD_DISTANCE = 100;
/** Cell size of the grid the check walks on. */
const CELL = 10;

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
  /** In an arena: the key of the teleport where players continue after its boss. */
  checkpoint: string | null;
}

export interface Teleport extends Vec {
  /** `room/name`: how other teleports refer to it. */
  key: string;
  to: string | null;
  /** The number of the room it leads out of when that is an arena or a fight room: closed until the fight there is won. */
  closedBy: number | null;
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
  const shops = room.shops.map((p) => ({ p, what: 'the shop', needs: START_CLEARANCE }));
  const items = room.items.map((item) => ({ p: item, what: `the ${called(item)}`, needs: TELEPORT_CLEARANCE }));
  const enemies = room.enemies.map((e) => ({ p: e, what: `the ${e.kind}`, needs: isBossKind(e.kind) ? BOSS_CLEARANCE : ENEMY_CLEARANCE }));
  for (const { p, what, needs } of [...pads, ...marks, ...shops, ...items, ...enemies]) {
    if (clearance(room, p) < needs) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${needs} away from every wall and room edge.`);
  }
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
    if (g.kind !== 'thin-ice') return;
    for (const { p, what, needs } of [...pads, ...marks, ...shops]) {
      if (distanceToRect(p, g) < needs) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${needs} away from the thin-ice at ${at(g)}.`);
    }
  });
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
    if (!special) mistakes.push(`${room.id}: the teleport "${t.name}" has "checkpoint", but only one in a room with an arena's boss can.`);
    else if (!leadsOut(room, t.to)) mistakes.push(`${room.id}: the teleport "${t.name}" has "checkpoint", but it doesn't lead to another room.`);
  }
  if (special && marked.length > 1) mistakes.push(`${room.id}: only one teleport can have "checkpoint", but ${marked.length} do: ${marked.map((t) => `"${t.name}"`).join(', ')}.`);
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
      if (distance(pad.p, other.p) < PAD_DISTANCE) mistakes.push(`${room.id}: ${pad.what} and ${other.what} must be at least ${PAD_DISTANCE} apart.`);
    }
  });
  return mistakes;
}

/** Walks through a room on a grid, remembering where it has been. */
class Walker {
  private readonly cols: number;
  private readonly rows: number;
  /** 0: free and not visited yet, 1: visited, 2: a player can't stand there, 3: only because of a closed door or cracked wall. */
  private readonly cells: Uint8Array;

  private closed: readonly Gate[];

  constructor(room: RoomPlan) {
    this.cols = Math.floor(room.w / CELL);
    this.rows = Math.floor(room.h / CELL);
    this.cells = new Uint8Array(this.cols * this.rows);
    const r = PLAYER_RADIUS;
    const block = (area: Wall, blocked: (p: Vec) => boolean, as = 2) => {
      for (const { cell, p } of this.around(area, r)) if (blocked(p)) this.cells[cell] = as;
    };
    this.closed = room.gates;
    for (const gate of room.gates) block(gate, (p) => distanceToRect(p, gate) < r, 3);
    const outside = (p: Vec) => p.x < r || p.y < r || p.x > room.w - r || p.y > room.h - r;
    for (const edge of [
      { x: 0, y: 0, w: room.w, h: 0 },
      { x: 0, y: room.h, w: room.w, h: 0 },
      { x: 0, y: 0, w: 0, h: room.h },
      { x: room.w, y: 0, w: 0, h: room.h },
    ]) block(edge, outside);
    for (const wall of room.walls) block(wall, (p) => distanceToRect(p, wall) < r);
  }

  private centre(col: number, row: number): Vec {
    return { x: (col + 0.5) * CELL, y: (row + 0.5) * CELL };
  }

  /** The cells in and up to about `margin` around a rectangle. */
  private *around(area: Wall, margin: number): Generator<{ cell: number; p: Vec }> {
    const c0 = Math.max(0, Math.floor((area.x - margin) / CELL));
    const c1 = Math.min(this.cols - 1, Math.floor((area.x + area.w + margin) / CELL));
    const r0 = Math.max(0, Math.floor((area.y - margin) / CELL));
    const r1 = Math.min(this.rows - 1, Math.floor((area.y + area.h + margin) / CELL));
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) yield { cell: row * this.cols + col, p: this.centre(col, row) };
  }

  /** The cells whose centre is within `radius` of p. */
  private *near(p: Vec, radius: number): Generator<number> {
    for (let row = Math.max(0, Math.floor((p.y - radius) / CELL)); row <= Math.min(this.rows - 1, Math.floor((p.y + radius) / CELL)); row++) {
      for (let col = Math.max(0, Math.floor((p.x - radius) / CELL)); col <= Math.min(this.cols - 1, Math.floor((p.x + radius) / CELL)); col++) {
        if (distance(this.centre(col, row), p) <= radius) yield row * this.cols + col;
      }
    }
  }

  /** Visits everything that can be reached on foot from p, where a player is standing. */
  walkFrom(p: Vec): void {
    this.visitFrom([...this.near(p, PLAYER_RADIUS)]);
  }

  /** Opens a door or cracked wall, and walks on through it from wherever a player has been. */
  open(gate: Gate): void {
    this.closed = this.closed.filter((g) => g !== gate);
    const freed: number[] = [];
    for (const { cell, p } of this.around(gate, PLAYER_RADIUS)) {
      if (this.cells[cell] !== 3 || this.closed.some((g) => distanceToRect(p, g) < PLAYER_RADIUS)) continue;
      this.cells[cell] = 0;
      freed.push(cell);
    }
    const been = (cell: number) => this.cells[cell] === 1;
    this.visitFrom(
      freed.filter((cell) => {
        const col = cell % this.cols;
        return (col > 0 && been(cell - 1)) || (col < this.cols - 1 && been(cell + 1)) || been(cell - this.cols) || been(cell + this.cols);
      }),
    );
  }

  private visitFrom(cells: number[]): void {
    const todo: number[] = [];
    const visit = (cell: number) => {
      if (this.cells[cell] !== 0) return;
      this.cells[cell] = 1;
      todo.push(cell);
    };
    cells.forEach(visit);
    while (todo.length > 0) {
      const cell = todo.pop()!;
      const col = cell % this.cols;
      if (col > 0) visit(cell - 1);
      if (col < this.cols - 1) visit(cell + 1);
      if (cell >= this.cols) visit(cell - this.cols);
      if (cell < this.cells.length - this.cols) visit(cell + this.cols);
    }
  }

  /** Whether a player has come within `radius` of p. */
  reached(p: Vec, radius: number): boolean {
    for (const cell of this.near(p, radius)) if (this.cells[cell] === 1) return true;
    return false;
  }

  /** The same for the nearest part of a rectangle. */
  reachedRect(area: Wall, radius: number): boolean {
    for (const { cell, p } of this.around(area, radius)) if (this.cells[cell] === 1 && distanceToRect(p, area) <= radius) return true;
    return false;
  }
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
      if (used.has(pad.key) || !reached(pad)) continue;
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
        if (opened.has(gate) || !canOpen(gate, walker, keys, dynamite, cleared)) continue;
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
    const boss = specialBoss(room);
    const exitThere = !boss || walkers.get(room)!.reached(boss, PLAYER_RADIUS);
    if (room.exits[0] && !(exitThere && walkers.get(room)!.reached(room.exits[0], EXIT_RADIUS))) mistakes.push(`${room.id}: nobody can reach the exit from the start.`);
  }
  return mistakes;
}

/** Where players continue after an arena's boss: where its marked teleport leads, or else the first one that leads out. */
function checkpointIn(room: RoomPlan): string | null {
  if (!specialBoss(room)) return null;
  const out = room.teleports.filter((t) => leadsOut(room, t.to));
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
  const world: World = { width: 0, height: 0, rooms: [], walls: [], teleports: [], start: { x: 0, y: 0 }, exit: { x: 0, y: 0 }, items: [], gates: [], ground: [], plates: [], enemies: [], shops: [], signs: [], exitGuard: null };
  let left = 0;
  for (const [room, plan] of rooms.entries()) {
    const x = left;
    const moved = (p: Vec): Vec => ({ x: p.x + x, y: p.y });
    const walls = plan.walls.map((wall) => ({ ...wall, x: wall.x + x }));
    world.rooms.push({ id: plan.id, title: plan.title, x, y: 0, w: plan.w, h: plan.h, walls, waves: wavesOf(plan), theme: plan.theme, icy: plan.ground.some((g) => g.kind === 'ice'), practice: plan.practice, checkpoint: checkpointIn(plan) });
    world.walls.push(...walls);
    world.teleports.push(...plan.teleports.map((t) => ({ ...moved(t), key: `${plan.id}/${t.name}`, to: t.to, closedBy: (specialBoss(plan) || wavesOf(plan) > 0) && leadsOut(plan, t.to) ? room : null })));
    const boss = plan.enemies.findIndex((e) => isBossKind(e.kind));
    const guard = boss < 0 ? null : world.enemies.length + boss;
    world.items.push(...plan.items.map((item) => ({ ...item, ...moved(item), guard: item.appears ? guard : null })));
    world.gates.push(...plan.gates.map((gate) => ({ ...gate, x: gate.x + x, room })));
    for (const g of plan.ground) {
      const field = { ...g, x: g.x + x, room };
      if (g.kind === 'thin-ice') world.plates.push(...platesOf(field).map((plate) => ({ ...plate, ground: world.ground.length })));
      world.ground.push(field);
    }
    world.enemies.push(...plan.enemies.map((enemy) => ({ ...enemy, ...moved(enemy), room })));
    world.shops.push(...plan.shops.map(moved));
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
  const enemies = rooms.flatMap((room) => room.enemies);
  if (enemies.length > MAX_ENEMIES) mistakes.push(`The world may have ${MAX_ENEMIES} enemies, but has ${enemies.length}.`);
  const waiting = enemies.filter((e) => e.wave === null && !e.appears).length;
  if (waiting > MAX_ALIVE) mistakes.push(`Only ${MAX_ALIVE} enemies can be there from the start, but the world has ${waiting} that neither come in waves nor are called by a boss.`);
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
