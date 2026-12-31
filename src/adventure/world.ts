/**
 * The adventure world: every room side by side on one big hidden map, joined by teleports. Who is in
 * which room follows from where they are, so a teleport only has to move a player.
 */
import { PLAYER_RADIUS } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { at, readRoom, type RoomPlan } from './room';

/** Empty space between two rooms on the hidden map: more than a move that is smoothed (MAX_GLIDE). */
export const ROOM_GAP = 200;
/** A teleport takes a player whose centre comes this close to its own… */
export const TELEPORT_RADIUS = 20;
/** …and one who arrived on it only after they have been this far away. */
export const TELEPORT_LEAVE_RADIUS = 30;
/** A player whose centre is this close to the exit's is at the exit. */
export const EXIT_RADIUS = 60;
/** Free space needed around a teleport, and around the start and the exit. */
const TELEPORT_CLEARANCE = 20;
const START_CLEARANCE = 80;
/** Least distance between two teleports, or a teleport and the start or exit. */
const PAD_DISTANCE = 100;
/** Cell size of the grid the check walks on. */
const CELL = 10;

export interface Room extends Wall {
  id: string;
  title: string;
  /** Its walls, on the hidden map. */
  walls: Wall[];
}

export interface Teleport extends Vec {
  /** `room/name`: how other teleports refer to it. */
  key: string;
  to: string | null;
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
}

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/** Free space around a point of a room: the distance to the nearest wall or edge (negative outside the room). */
function clearance(room: RoomPlan, p: Vec): number {
  return Math.min(p.x, p.y, room.w - p.x, room.h - p.y, ...room.walls.map((wall) => distanceToRect(p, wall)));
}

/** Mistakes in how starts, teleports and exits are placed in a room. */
function placementMistakes(room: RoomPlan): string[] {
  const mistakes: string[] = [];
  const pads = room.teleports.map((t) => ({ p: t, what: `the teleport "${t.name}"`, needs: TELEPORT_CLEARANCE }));
  const marks = [
    ...room.starts.map((p) => ({ p, what: 'the start', needs: START_CLEARANCE })),
    ...room.exits.map((p) => ({ p, what: 'the exit', needs: START_CLEARANCE })),
  ];
  for (const { p, what, needs } of [...pads, ...marks]) {
    if (clearance(room, p) < needs) mistakes.push(`${room.id}: ${what} at ${at(p)} must be at least ${needs} away from every wall and room edge.`);
  }
  pads.forEach((pad, i) => {
    for (const other of [...pads.slice(i + 1), ...marks]) {
      if (distance(pad.p, other.p) < PAD_DISTANCE) mistakes.push(`${room.id}: ${pad.what} and ${other.what} must be at least ${PAD_DISTANCE} apart.`);
    }
  });
  return mistakes;
}

/** Walks through a room on a grid, remembering where it has been. */
class Walker {
  private readonly cols: number;
  private readonly rows: number;
  /** 0: free and not visited yet, 1: visited, 2: a player can't stand there. */
  private readonly cells: Uint8Array;

  constructor(room: RoomPlan) {
    this.cols = Math.floor(room.w / CELL);
    this.rows = Math.floor(room.h / CELL);
    this.cells = new Uint8Array(this.cols * this.rows);
    const r = PLAYER_RADIUS;
    const block = (area: Wall, blocked: (p: Vec) => boolean) => {
      const c0 = Math.max(0, Math.floor((area.x - r) / CELL));
      const c1 = Math.min(this.cols - 1, Math.floor((area.x + area.w + r) / CELL));
      const r0 = Math.max(0, Math.floor((area.y - r) / CELL));
      const r1 = Math.min(this.rows - 1, Math.floor((area.y + area.h + r) / CELL));
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) if (blocked(this.centre(col, row))) this.cells[row * this.cols + col] = 2;
      }
    };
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
    const todo: number[] = [];
    const visit = (cell: number) => {
      if (this.cells[cell] !== 0) return;
      this.cells[cell] = 1;
      todo.push(cell);
    };
    for (const cell of this.near(p, PLAYER_RADIUS)) visit(cell);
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
}

/** Rooms, teleports and the exit that nobody can get to from the start. */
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
  enter(startRoom, startRoom.starts[0]!);
  for (let found = true; found; ) {
    found = false;
    for (const pad of pads) {
      if (used.has(pad.key) || !reached(pad)) continue;
      used.add(pad.key);
      const to = byKey.get(pad.t.to ?? '');
      if (!to) continue;
      enter(to.room, to.t);
      found = true;
    }
  }
  const mistakes: string[] = [];
  for (const room of rooms) {
    if (!walkers.has(room)) mistakes.push(`${room.id}: no way leads into this room from the start.`);
    else for (const pad of pads) if (pad.room === room && !reached(pad)) mistakes.push(`${room.id}: nobody can reach the teleport "${pad.t.name}" from the start.`);
    if (room.exits[0] && !walkers.get(room)?.reached(room.exits[0], EXIT_RADIUS)) mistakes.push(`${room.id}: nobody can reach the exit from the start.`);
  }
  return mistakes;
}

/** Puts the rooms side by side on the hidden map. */
function lay(rooms: RoomPlan[]): World {
  const world: World = { width: 0, height: 0, rooms: [], walls: [], teleports: [], start: { x: 0, y: 0 }, exit: { x: 0, y: 0 } };
  let left = 0;
  for (const plan of rooms) {
    const x = left;
    const moved = (p: Vec): Vec => ({ x: p.x + x, y: p.y });
    const walls = plan.walls.map((wall) => ({ ...wall, x: wall.x + x }));
    world.rooms.push({ id: plan.id, title: plan.title, x, y: 0, w: plan.w, h: plan.h, walls });
    world.walls.push(...walls);
    world.teleports.push(...plan.teleports.map((t) => ({ ...moved(t), key: `${plan.id}/${t.name}`, to: t.to })));
    if (plan.starts[0]) world.start = moved(plan.starts[0]);
    if (plan.exits[0]) world.exit = moved(plan.exits[0]);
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
  const startRooms = rooms.filter((room) => room.starts.length > 0);
  if (unread.size === 0 && startRooms.length === 1) mistakes.push(...reachMistakes(rooms, startRooms[0]!));
  return mistakes.length > 0 ? { world: null, mistakes } : { world: lay(rooms), mistakes };
}

/** The room p is in, or undefined between rooms. */
export function roomAt(world: World, p: Vec): Room | undefined {
  return world.rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
}
