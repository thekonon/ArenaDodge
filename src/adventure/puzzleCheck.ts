/** For the check of a world: whether its puzzles can be solved by one player, and whether levers can lock anyone in. */
import { BULLET_RADIUS, PLAYER_RADIUS } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { clearLine } from '../game/walls';
import { blockRoomOf, PRESS_RADIUS, type Puzzle, puzzlesOf, squareIsFree } from './puzzlePlan';
import { at, BLOCK_SIZE, type Gate, MAX_LEVERS, type RoomPlan } from './room';
import { Walker } from './walker';

/** More positions of blocks than this aren't tried out. */
export const MAX_POSITIONS = 200_000;
/** …nor is more than so many steps of walking between them, which takes about a second. */
const MAX_WORK = 50_000_000;
/** Targets are looked at from places this many cells apart. */
const SIGHT_CELLS = 3;

/** A room's levers: every setting of them, and which parts of the room are joined in it. */
export class LeverCheck {
  private readonly gates: Gate[];

  constructor(private readonly room: RoomPlan) {
    this.gates = room.gates.filter((g) => g.opens === 'lever');
  }

  /** How things are with the doors that are open now. A setting is a number with one bit per lever. */
  private plan(walker: Walker) {
    const { of, count } = walker.parts();
    const levers = this.room.levers.map((lever) => walker.partsNear(of, lever, PRESS_RADIUS));
    const gates = this.gates.map((gate) => ({
      gate,
      parts: walker.partsAt(of, gate),
      levers: this.room.levers.reduce((bits, lever, i) => bits | (lever.gates.includes(gate.name!) ? 1 << i : 0), 0),
    }));
    const isOpen = (gate: (typeof gates)[number], setting: number) => {
      let flips = 0;
      for (let bits = setting & gate.levers; bits > 0; bits &= bits - 1) flips++;
      return (gate.gate.open ?? false) !== (flips % 2 === 1);
    };
    /** Where someone in this part can be next: on through an open gate, or still there with a lever flipped. */
    const next = (setting: number, part: number): [number, number][] => [
      ...gates.filter((g) => g.parts.includes(part) && isOpen(g, setting)).flatMap((g) => g.parts.map((p): [number, number] => [setting, p])),
      ...levers.flatMap((parts, i): [number, number][] => (parts.includes(part) ? [[setting ^ (1 << i), part]] : [])),
    ];
    return { of, count, gates, isOpen, next };
  }

  /** Walks wherever one player can get to by using the levers. Returns whether that is anywhere new. */
  walk(walker: Walker): boolean {
    if (this.room.levers.length > MAX_LEVERS) return false;
    const { of, count, gates, isOpen, next } = this.plan(walker);
    const seen = new Set<number>();
    const todo: [number, number][] = [];
    const visit = (setting: number, part: number) => {
      const key = setting * count + part;
      if (seen.has(key)) return;
      seen.add(key);
      todo.push([setting, part]);
    };
    for (const p of walker.entries) for (const part of walker.partsNear(of, p, PLAYER_RADIUS)) visit(0, part);
    const parts = new Set<number>();
    const used = new Set<Gate>();
    while (todo.length > 0) {
      const [setting, part] = todo.pop()!;
      parts.add(part);
      for (const g of gates) if (g.parts.includes(part) && isOpen(g, setting)) used.add(g.gate);
      for (const [s, p] of next(setting, part)) visit(s, p);
    }
    return walker.visitParts(of, parts, [...used]);
  }

  /** Whether a player has been in this part already. */
  private hasBeen(walker: Walker, of: Int16Array, part: number): boolean {
    return walker.hasSeen(of.indexOf(part));
  }

  /** Levers nobody gets to, and parts of the room that some setting of the levers leaves without a way to a teleport. */
  mistakes(walker: Walker): string[] {
    const { room } = this;
    if (room.levers.length > MAX_LEVERS) return [];
    const wrong = room.levers.filter((lever) => !walker.reached(lever, PRESS_RADIUS)).map((lever) => `${room.id}: nobody can reach the lever at ${at(lever)} from the start.`);
    // Someone may also be there before any door is open.
    const before = new Walker(room);
    for (const p of walker.entries) before.walkFrom(p);
    this.walk(before);
    return [...new Set([...wrong, ...this.traps(before), ...this.traps(walker)])];
  }

  private traps(walker: Walker): string[] {
    const { of, count, gates, next } = this.plan(walker);
    const settings = 1 << this.room.levers.length;
    const ways = [...this.room.teleports.filter((t) => t.to !== null), ...this.room.exits];
    const out = new Set(ways.flatMap((p) => walker.partsNear(of, p, PLAYER_RADIUS)));
    // From where a teleport can be reached: grows until nothing is added.
    const safe = new Uint8Array(settings * count);
    for (let s = 0; s < settings; s++) for (const part of out) safe[s * count + part] = 1;
    for (let more = true; more; ) {
      more = false;
      for (let s = 0; s < settings; s++) {
        for (let part = 0; part < count; part++) {
          if (safe[s * count + part] || !next(s, part).some(([t, p]) => safe[t * count + p])) continue;
          safe[s * count + part] = 1;
          more = true;
        }
      }
    }
    const trapped = Array.from({ length: count }, (_, part) => part).filter((part) => this.hasBeen(walker, of, part) && Array.from({ length: settings }, (_, s) => s).some((s) => !safe[s * count + part]));
    return trapped.map((part) => {
      const names = gates.filter((g) => g.parts.includes(part)).map((g) => `"${g.gate.name}" ${at(g.gate)}`);
      return `${this.room.id}: a player can be locked in behind the ${names.length > 1 ? 'gates' : 'gate'} ${names.join(', ')}: with some levers flipped there is no way to a teleport, and no lever in there that opens one.`;
    });
  }
}

type Outcome = 'solved' | 'impossible' | 'too large';

/** The other kinds of puzzles. What was found out about one stays true, as players only get to more places. */
export class PuzzleCheck {
  private readonly solved = new Set<string>();
  /** What came of a puzzle's blocks, and with how many places within reach. */
  private readonly tried = new Map<string, { places: number; outcome: Outcome }>();
  private readonly plans = new Map<RoomPlan, Puzzle[]>();

  private puzzlesIn(room: RoomPlan): Puzzle[] {
    let puzzles = this.plans.get(room);
    if (!puzzles) this.plans.set(room, (puzzles = puzzlesOf(room)));
    return puzzles;
  }

  /** Whether one player who gets to wherever `walker` has been can solve this puzzle. */
  solves(room: RoomPlan, name: string, walker: Walker): boolean {
    const key = `${room.id}/${name}`;
    if (this.solved.has(key)) return true;
    const puzzle = this.puzzlesIn(room).find((p) => p.name === name);
    if (!puzzle || !puzzle.plates.every((p) => walker.reached(p, PRESS_RADIUS)) || !puzzle.targets.every((t) => canHit(room, walker, t)) || this.blocks(room, puzzle, walker) !== 'solved') return false;
    this.solved.add(key);
    return true;
  }

  private blocks(room: RoomPlan, puzzle: Puzzle, walker: Walker): Outcome {
    if (puzzle.spots.length === 0) return 'solved';
    const key = `${room.id}/${puzzle.name}`;
    const places = [...walker.places(1)].length;
    const before = this.tried.get(key);
    if (before?.places === places) return before.outcome;
    const outcome = solveBlocks(room, puzzle, walker);
    this.tried.set(key, { places, outcome });
    return outcome;
  }

  mistakes(room: RoomPlan, walker: Walker): string[] {
    return this.puzzlesIn(room).flatMap((puzzle) => {
      const wrong: string[] = [];
      if (puzzle.spots.length > 0 && closesOff(room, puzzle, walker)) wrong.push(`${room.id}: with blocks on all spots of the puzzle "${puzzle.name}" a part of the room would be closed off.`);
      if (this.solves(room, puzzle.name, walker)) return wrong;
      for (const p of puzzle.plates) if (!walker.reached(p, PRESS_RADIUS)) wrong.push(`${room.id}: nobody can reach the plate at ${at(p)} from the start.`);
      for (const t of puzzle.targets) if (!canHit(room, walker, t)) wrong.push(`${room.id}: nobody can hit the target at ${at(t)} from where players can get to.`);
      const outcome = this.blocks(room, puzzle, walker);
      if (outcome === 'impossible') wrong.push(`${room.id}: one player can't push blocks onto all spots of the puzzle "${puzzle.name}".`);
      if (outcome === 'too large') wrong.push(`${room.id}: the blocks of the puzzle "${puzzle.name}" can lie in too many ways to try them all out. Give them less space, or use fewer.`);
      return wrong;
    });
  }
}

/** Whether a bullet flies straight to the target from anywhere players can be. Gates of levers may be open, blocks out of the way. */
function canHit(room: RoomPlan, walker: Walker, target: Vec): boolean {
  const walls = [...room.walls, ...walker.closed.filter((g) => g.opens !== 'lever')];
  for (const p of walker.places(SIGHT_CELLS)) if (clearLine(walls, p, target, BULLET_RADIUS)) return true;
  return false;
}

/** The room as squares of blocks: where players can stand in the middle of one, and get from one to the next. */
class Squares {
  readonly cols: number;
  readonly count: number;
  /** Players can stand there, if no block is there. */
  readonly stand: boolean[];
  /** For each square whether they can walk from it to the right, down, left and up. */
  private readonly walks: boolean[][];
  readonly ways: readonly number[];

  constructor(room: RoomPlan, walker: Walker) {
    this.cols = Math.ceil(room.w / BLOCK_SIZE);
    this.count = this.cols * Math.ceil(room.h / BLOCK_SIZE);
    this.ways = [1, this.cols, -1, -this.cols];
    const walls = [...room.walls, ...walker.closed.filter((g) => g.opens !== 'lever')];
    const all = Array.from({ length: this.count }, (_, i) => i);
    const homes = new Set(room.blocks.map((b) => this.of(b)));
    this.stand = all.map((i) => homes.has(i) || walker.reached(this.middle(i), PLAYER_RADIUS / 2 + 1));
    this.walks = all.map((i) => this.ways.map((way, k) => {
      const next = i + way;
      if ((k === 0 && next % this.cols === 0) || (k === 2 && i % this.cols === 0) || !this.stand[i] || !this.stand[next]) return false;
      return clearLine(walls, this.middle(i), this.middle(next), PLAYER_RADIUS - 0.01);
    }));
  }

  of = ({ x, y }: Vec): number => Math.round(y / BLOCK_SIZE) * this.cols + Math.round(x / BLOCK_SIZE);
  corner = (i: number): Wall => ({ x: (i % this.cols) * BLOCK_SIZE, y: Math.floor(i / this.cols) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
  middle = (i: number): Vec => ({ x: ((i % this.cols) + 0.5) * BLOCK_SIZE, y: (Math.floor(i / this.cols) + 0.5) * BLOCK_SIZE });
  canWalk = (i: number, k: number): boolean => this.walks[i]![k]!;

  /** Numbers the parts that are joined without these squares; -1: nobody can stand there. */
  parts(without: (i: number) => boolean): Int16Array {
    const part = new Int16Array(this.count).fill(-1);
    let n = 0;
    for (let first = 0; first < this.count; first++) {
      if (part[first] !== -1 || !this.stand[first] || without(first)) continue;
      const todo = [first];
      part[first] = n;
      while (todo.length > 0) {
        const i = todo.pop()!;
        this.ways.forEach((way, k) => {
          const next = i + way;
          if (!this.canWalk(i, k) || part[next] !== -1 || without(next)) return;
          part[next] = n;
          todo.push(next);
        });
      }
      n++;
    }
    return part;
  }
}

/** Whether a way through the room is gone once blocks lie on all spots. Those that aren't needed are back at their first places then. */
function closesOff(room: RoomPlan, puzzle: Puzzle, walker: Walker): boolean {
  const squares = new Squares(room, walker);
  const homes = new Set(room.blocks.map(squares.of));
  const spots = new Set(puzzle.spots.map(squares.of));
  // With a block for every spot, all of them have left their places.
  const empty = new Set(puzzle.blocks.length === puzzle.spots.length ? puzzle.blocks.map(squares.of) : []);
  const before = squares.parts((i) => homes.has(i));
  const after = squares.parts((i) => (homes.has(i) && !empty.has(i)) || spots.has(i));
  const now = new Map<number, number>();
  return after.some((part, i) => {
    if (part === -1 || before[i] === -1) return false;
    const known = now.get(before[i]!);
    now.set(before[i]!, part);
    return known !== undefined && known !== part;
  });
}

/** Tries out all pushes, as for the game Sokoban. */
export function solveBlocks(room: RoomPlan, puzzle: Puzzle, walker: Walker): Outcome {
  const squares = new Squares(room, walker);
  const { ways, count } = squares;
  const plan = blockRoomOf(room, puzzle.name);
  const free = new Map<number, boolean>();
  const canLie = (i: number): boolean => {
    let known = free.get(i);
    if (known === undefined) free.set(i, (known = i >= 0 && i < count && squareIsFree(plan, squares.corner(i))));
    return known;
  };
  const homes = puzzle.blocks.map(squares.of).sort((a, b) => a - b);
  /** A block in square i can be pushed this way, as far as other blocks allow it: a player fits behind it, and it in front. */
  const pushes = (i: number, k: number): boolean => squares.stand[i - ways[k]!] === true && Math.abs(((i - ways[k]!) % squares.cols) - (i % squares.cols)) <= 1 && canLie(i + ways[k]!) && Math.abs(((i + ways[k]!) % squares.cols) - (i % squares.cols)) <= 1;
  // Where any block can ever get to. Everything else is the same for players however the blocks lie.
  const ever = new Set(homes);
  for (const i of ever) for (let k = 0; k < 4; k++) if (pushes(i, k)) ever.add(i + ways[k]!);
  const outside = squares.parts((i) => ever.has(i));
  /** Players walk on a small map: the squares in `ever`, and each part outside of them as a single place. */
  const placeOf = (i: number): number => (ever.has(i) ? i : count + outside[i]!);
  const size = count + Math.max(-1, ...outside) + 1;
  const neighbours: number[][] = Array.from({ length: size }, () => []);
  for (const i of ever) {
    for (let k = 0; k < 4; k++) {
      if (!squares.canWalk(i, k)) continue;
      const other = placeOf(i + ways[k]!);
      if (!neighbours[i]!.includes(other)) neighbours[i]!.push(other);
      if (!neighbours[other]!.includes(i)) neighbours[other]!.push(i);
    }
  }
  /** Where the player of the position looked at now gets to: the places that have its number. */
  const reached = new Int32Array(size);
  const blocked = new Int32Array(size);
  const todoPlaces = new Int32Array(size);
  let position = 0;
  let work = 0;
  /** Walks everywhere from there, and returns the lowest place, which tells this part from others. */
  const walk = (from: number, blocks: readonly number[]): number => {
    position++;
    for (const b of blocks) blocked[b] = position;
    let [lowest, end] = [from, 1];
    todoPlaces[0] = from;
    reached[from] = position;
    for (let n = 0; n < end; n++) {
      for (const b of neighbours[todoPlaces[n]!]!) {
        if (reached[b] === position || blocked[b] === position) continue;
        reached[b] = position;
        todoPlaces[end++] = b;
        if (b < lowest) lowest = b;
      }
    }
    work += end;
    return lowest;
  };
  const spots = puzzle.spots.map(squares.of);
  /** How far the blocks are from the spots: the nearest positions are looked at first. */
  const stepsLeft = (blocks: readonly number[]): number => {
    const left = [...blocks];
    return spots.reduce((sum, s) => {
      const far = left.map((b) => Math.abs((b % squares.cols) - (s % squares.cols)) + Math.abs(Math.floor(b / squares.cols) - Math.floor(s / squares.cols)));
      const best = far.indexOf(Math.min(...far));
      left.splice(best, 1);
      return sum + far[best]!;
    }, 0);
  };
  const todo: { blocks: number[]; player: number }[][] = [];
  let first = 0;
  const add = (blocks: number[], player: number): boolean => {
    const steps = stepsLeft(blocks);
    (todo[steps] ??= []).push({ blocks, player });
    first = Math.min(first, steps);
    return steps === 0;
  };
  const known = new Set<string>();
  // All of these places have been reached with the blocks where they are drawn.
  for (const i of homes) for (const way of ways) if (squares.stand[i - way] && !homes.includes(i - way) && add(homes, placeOf(i - way))) return 'solved';
  while (first < todo.length) {
    const next = todo[first]?.pop();
    if (!next) {
      first++;
      continue;
    }
    const { blocks } = next;
    const key = `${blocks.join()};${walk(next.player, blocks)}`;
    if (known.has(key)) continue;
    known.add(key);
    if (known.size > MAX_POSITIONS || work > MAX_WORK) return 'too large';
    for (const [n, i] of blocks.entries()) {
      for (let k = 0; k < 4; k++) {
        const to = i + ways[k]!;
        const behind = i - ways[k]!;
        if (!pushes(i, k) || blocks.includes(to) || blocks.includes(behind) || reached[placeOf(behind)] !== position) continue;
        if (add([...blocks.slice(0, n), ...blocks.slice(n + 1), to].sort((a, b) => a - b), i)) return 'solved';
      }
    }
  }
  return 'impossible';
}
