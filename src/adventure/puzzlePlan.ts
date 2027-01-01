/** The puzzles of a room as drawn: which parts belong together, and what is wrong with them. How they are played is in `puzzles.ts`, whether they can be solved in `puzzleCheck.ts`. */
import { distance } from '../game/math';
import type { Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { at, type FloorPlate, isBossKind, MAX_LEVERS, type RoomPlan, type Square, TARGET_SECONDS } from './room';

/** A plate is pressed, and a lever flipped, by a player whose centre comes this close to its own. */
export const PRESS_RADIUS = 30;
export const TARGET_RADIUS = 16;
/** Free space that plates, targets and levers need. */
const PART_CLEARANCE = 20;
/** Plates and levers don't overlap. */
const PART_DISTANCE = 2 * PRESS_RADIUS;
/** A block keeps this far from what players need to get to. */
const BLOCK_DISTANCE = 20;

/** All parts of one name in a room. Its doors are the room's gates with that `puzzle`. */
export interface Puzzle {
  name: string;
  /** In their order. */
  plates: Vec[];
  targets: Vec[];
  /** How long its targets stay lit. */
  seconds: number;
  /** The first places of its blocks. */
  blocks: Wall[];
  spots: Wall[];
}

type Parts = Pick<RoomPlan, 'plates' | 'targets' | 'blocks' | 'spots'>;

export function puzzlesOf(room: Parts): Puzzle[] {
  const names = [...new Set([...room.plates, ...room.targets, ...room.blocks, ...room.spots].map((p) => p.puzzle))];
  const rect = ({ x, y, w, h }: Square): Wall => ({ x, y, w, h });
  return names.map((name) => {
    const own = <T extends { puzzle: string }>(list: readonly T[]) => list.filter((p) => p.puzzle === name);
    return {
      name,
      plates: own(room.plates).sort((a: FloorPlate, b: FloorPlate) => a.order - b.order).map(({ x, y }) => ({ x, y })),
      targets: own(room.targets).map(({ x, y }) => ({ x, y })),
      seconds: own(room.targets).find((t) => t.seconds !== null)?.seconds ?? TARGET_SECONDS.usual,
      blocks: own(room.blocks).map(rect),
      spots: own(room.spots).map(rect),
    };
  });
}

const overlap = (a: Wall, b: Wall): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Everything of a room that keeps blocks away, whether it is a plan or part of the world. */
export interface BlockRoom {
  /** The room itself. */
  area: Wall;
  walls: readonly Wall[];
  /** Also those that are open: a block in a doorway would be in the door when it closes. */
  gates: readonly Wall[];
  thinIce: readonly Wall[];
  /** What players have to get to: teleports, shops, plates, levers, the start and the exit. */
  marks: readonly Vec[];
  /** The first places of the other puzzles' blocks, which may go back there at any time. */
  others: readonly Wall[];
}

/** Whether a block could ever lie in this square. Other blocks, items, players and enemies are only there at times. */
export function squareIsFree(room: BlockRoom, square: Wall): boolean {
  const { area } = room;
  if (square.x < area.x || square.y < area.y || square.x + square.w > area.x + area.w || square.y + square.h > area.y + area.h) return false;
  if ([room.walls, room.gates, room.thinIce, room.others].some((list) => list.some((r) => overlap(r, square)))) return false;
  return !room.marks.some((p) => distanceToRect(p, square) < BLOCK_DISTANCE);
}

/** A planned room for the blocks of one of its puzzles. */
export const blockRoomOf = (room: RoomPlan, puzzle: string): BlockRoom => ({
  area: { x: 0, y: 0, w: room.w, h: room.h },
  walls: room.walls,
  gates: room.gates,
  thinIce: room.ground.filter((g) => g.kind === 'thin-ice'),
  marks: [...room.teleports, ...room.shops, ...room.craftsmen, ...room.starts, ...room.exits, ...room.plates, ...room.levers],
  others: room.blocks.filter((b) => b.puzzle !== puzzle),
});

/** Mistakes in a room's puzzles, levers and gates that can be told from the plan alone. `clearance`: free space around a place. */
export function puzzleMistakes(room: RoomPlan, clearance: (p: Vec) => number): string[] {
  const mistakes: string[] = [];
  const wrong = (what: string) => void mistakes.push(`${room.id}: ${what}`);
  const doors = room.gates.filter((g) => g.opens === 'puzzle');
  const puzzles = puzzlesOf(room);
  for (const door of doors) if (!puzzles.some((p) => p.name === door.puzzle)) wrong(`the door at ${at(door)} belongs to the puzzle "${door.puzzle}", but the room has none with that name.`);
  for (const p of puzzles) {
    const what = `the puzzle "${p.name}"`;
    const plates = room.plates.filter((q) => q.puzzle === p.name);
    if (!doors.some((d) => d.puzzle === p.name)) wrong(`${what} needs a door with "puzzle" = "${p.name}".`);
    const orders = plates.map((q) => q.order);
    for (let order = 1; order <= Math.max(0, ...orders); order++) {
      const same = plates.filter((q) => q.order === order);
      if (same.length === 0) wrong(`${what} has no plate with "order" ${order}, but one with ${Math.max(...orders)}.`);
      if (same.length > 1) wrong(`${what} has ${same.length} plates with "order" ${order}: ${same.map(at).join(', ')}.`);
    }
    if (plates.length === 1) wrong(`${what} has only one plate, but it needs at least 2.`);
    if (plates.length + p.targets.length + p.spots.length === 0) wrong(`${what} has blocks, but no spot for them, no plate and no target.`);
    if (p.blocks.length < p.spots.length) wrong(`${what} has ${p.spots.length} spots, but only ${p.blocks.length} blocks.`);
    const times = [...new Set(room.targets.filter((t) => t.puzzle === p.name && t.seconds !== null).map((t) => t.seconds))];
    if (times.length > 1) wrong(`the targets of ${what} have different "seconds": ${times.join(', ')}.`);
  }
  for (const [kind, list] of [['block', room.blocks], ['spot', room.spots]] as const) {
    for (const [i, square] of list.entries()) {
      if (list.slice(0, i).some((s) => s.x === square.x && s.y === square.y)) wrong(`there are two ${kind}s at ${at(square)}.`);
      else if (kind === 'spot' && room.blocks.some((b) => b.x === square.x && b.y === square.y)) wrong(`the spot at ${at(square)} has a block on it from the start.`);
      else if (!squareIsFree(blockRoomOf(room, square.puzzle), square)) wrong(`the ${kind} at ${at(square)} lies on or too near to something: walls, doors, gates, breaking ice, other puzzles' blocks, and ${BLOCK_DISTANCE} units around teleports, shops, plates and levers must be free.`);
    }
  }
  for (const b of room.blocks) {
    for (const [what, things] of [['item', room.items], ['enemy', room.enemies]] as const) for (const p of things) if (distanceToRect(p, b) < BLOCK_DISTANCE) wrong(`the ${what} at ${at(p)} is too near to the block at ${at(b)}.`);
  }
  if (room.blocks.length > 0 && room.enemies.some((e) => e.wave !== null || isBossKind(e.kind))) wrong(`blocks can't be in a room with a boss or with enemies that come in waves.`);
  const names = new Set(room.gates.flatMap((g) => g.name ?? []));
  for (const lever of room.levers) for (const name of lever.gates) if (!names.has(name)) wrong(`the lever at ${at(lever)} has the gate "${name}", but the room has no gate with that name.`);
  for (const g of room.gates) if (g.opens === 'lever' && !room.levers.some((l) => l.gates.includes(g.name!))) wrong(`no lever opens or closes the gate "${g.name}" at ${at(g)}.`);
  if (room.levers.length > MAX_LEVERS) wrong(`a room can have ${MAX_LEVERS} levers, but this one has ${room.levers.length}.`);
  const steps = [...room.plates.map((p) => ({ p, what: 'the plate' })), ...room.levers.map((p) => ({ p, what: 'the lever' }))];
  for (const { p, what } of [...steps, ...room.targets.map((p) => ({ p, what: 'the target' }))]) {
    if (clearance(p) < PART_CLEARANCE) wrong(`${what} at ${at(p)} must be at least ${PART_CLEARANCE} away from every wall and room edge.`);
  }
  const marks = [...room.teleports.map((p) => ({ p, what: `the teleport "${p.name}"` })), ...room.starts.map((p) => ({ p, what: 'the start' }))];
  steps.forEach(({ p, what }, i) => {
    for (const other of [...steps.slice(i + 1), ...marks]) if (distance(p, other.p) < PART_DISTANCE) wrong(`${what} at ${at(p)} and ${other.what} at ${at(other.p)} must be at least ${PART_DISTANCE} apart.`);
  });
  return mistakes;
}
