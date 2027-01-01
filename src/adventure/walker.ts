/** For the check of a world: where players can get to on foot in a room as drawn. */
import { PLAYER_RADIUS } from '../game/constants';
import { distance } from '../game/math';
import type { Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import type { Gate, RoomPlan } from './room';

/** Cell size of the grid it walks on. */
export const CELL = 10;
const FREE = 0;
const SOLID = 2;
/** Nobody can stand there only because of a closed door, cracked wall or gate. */
const GATED = 3;

/** Walks through a room on a grid, remembering where it has been. */
export class Walker {
  private readonly cols: number;
  private readonly rows: number;
  private readonly ground: Uint8Array;
  private readonly seen: Uint8Array;
  /** Everything that isn't open. Gates of levers stay in here: `LeverCheck` walks through them. */
  closed: readonly Gate[];
  /** Where players come in. */
  readonly entries: Vec[] = [];

  constructor(readonly room: RoomPlan) {
    this.cols = Math.floor(room.w / CELL);
    this.rows = Math.floor(room.h / CELL);
    this.ground = new Uint8Array(this.cols * this.rows);
    this.seen = new Uint8Array(this.cols * this.rows);
    const r = PLAYER_RADIUS;
    const block = (area: Wall, blocked: (p: Vec) => boolean, as = SOLID) => {
      for (const { cell, p } of this.around(area, r)) if (blocked(p)) this.ground[cell] = as;
    };
    this.closed = room.gates;
    for (const gate of room.gates) block(gate, (p) => distanceToRect(p, gate) < r, GATED);
    const outside = (p: Vec) => p.x < r || p.y < r || p.x > room.w - r || p.y > room.h - r;
    for (const edge of [
      { x: 0, y: 0, w: room.w, h: 0 },
      { x: 0, y: room.h, w: room.w, h: 0 },
      { x: 0, y: 0, w: 0, h: room.h },
      { x: room.w, y: 0, w: 0, h: room.h },
    ]) block(edge, outside);
    // Blocks can always go back to where they are drawn, so they never count as a way in.
    for (const wall of [...room.walls, ...room.blocks]) block(wall, (p) => distanceToRect(p, wall) < r);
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

  /** Calls `visit` for the cells beside this one. Not a generator: it runs for every cell of every room. */
  private beside(cell: number, visit: (next: number) => void): void {
    const col = cell % this.cols;
    if (col > 0) visit(cell - 1);
    if (col < this.cols - 1) visit(cell + 1);
    if (cell >= this.cols) visit(cell - this.cols);
    if (cell < this.ground.length - this.cols) visit(cell + this.cols);
  }

  private nextTo(cell: number): number[] {
    const next: number[] = [];
    this.beside(cell, (n) => next.push(n));
    return next;
  }

  /** Visits everything that can be reached on foot from p, where a player is standing. */
  walkFrom(p: Vec): void {
    this.entries.push(p);
    this.visitFrom([...this.near(p, PLAYER_RADIUS)]);
  }

  /** Opens a door or cracked wall, and walks on through it from wherever a player has been. */
  open(gate: Gate): void {
    this.closed = this.closed.filter((g) => g !== gate);
    const freed = [...this.cellsOnlyOf(gate)];
    for (const cell of freed) this.ground[cell] = FREE;
    this.visitFrom(freed.filter((cell) => this.nextTo(cell).some((next) => this.seen[next] === 1)));
  }

  /** The cells that would be free if this gate weren't there. */
  private *cellsOnlyOf(gate: Gate): Generator<number> {
    const others = this.closed.filter((g) => g !== gate);
    for (const { cell, p } of this.around(gate, PLAYER_RADIUS)) {
      if (this.ground[cell] === GATED && distanceToRect(p, gate) < PLAYER_RADIUS && !others.some((g) => distanceToRect(p, g) < PLAYER_RADIUS)) yield cell;
    }
  }

  private visitFrom(cells: number[]): void {
    const todo: number[] = [];
    const visit = (cell: number) => {
      if (this.ground[cell] !== FREE || this.seen[cell] === 1) return;
      this.seen[cell] = 1;
      todo.push(cell);
    };
    cells.forEach(visit);
    while (todo.length > 0) this.beside(todo.pop()!, visit);
  }

  /** Whether a player has come within `radius` of p. */
  reached(p: Vec, radius: number): boolean {
    for (const cell of this.near(p, radius)) if (this.seen[cell] === 1) return true;
    return false;
  }

  /** The same for the nearest part of a rectangle. */
  reachedRect(area: Wall, radius: number): boolean {
    for (const { cell, p } of this.around(area, radius)) if (this.seen[cell] === 1 && distanceToRect(p, area) <= radius) return true;
    return false;
  }

  hasSeen = (cell: number): boolean => this.seen[cell] === 1;

  /** Places where players have been, `apart` cells from each other. */
  *places(apart: number): Generator<Vec> {
    for (let row = 0; row < this.rows; row += apart) for (let col = 0; col < this.cols; col += apart) if (this.seen[row * this.cols + col] === 1) yield this.centre(col, row);
  }

  /** The parts of the room between which nobody can walk while every gate is closed: for each cell its part's number, or -1. */
  parts(): { of: Int16Array; count: number } {
    const of = new Int16Array(this.ground.length).fill(-1);
    let count = 0;
    for (let first = 0; first < of.length; first++) {
      if (this.ground[first] !== FREE || of[first] !== -1) continue;
      const todo = [first];
      of[first] = count;
      const visit = (next: number) => {
        if (this.ground[next] !== FREE || of[next] !== -1) return;
        of[next] = count;
        todo.push(next);
      };
      while (todo.length > 0) this.beside(todo.pop()!, visit);
      count++;
    }
    return { of, count };
  }

  /** The parts within `radius` of p. */
  partsNear(of: Int16Array, p: Vec, radius: number): number[] {
    return [...new Set([...this.near(p, radius)].map((cell) => of[cell]!).filter((part) => part >= 0))];
  }

  /** The parts that this gate divides. */
  partsAt(of: Int16Array, gate: Gate): number[] {
    return [...new Set([...this.cellsOnlyOf(gate)].flatMap((cell) => this.nextTo(cell).map((next) => of[next]!)).filter((part) => part >= 0))];
  }

  /** Marks these parts and gates as places where players have been. Returns whether any is new. */
  visitParts(of: Int16Array, parts: ReadonlySet<number>, gates: readonly Gate[]): boolean {
    let more = false;
    const visit = (cell: number) => {
      if (this.seen[cell] === 1) return;
      this.seen[cell] = 1;
      more = true;
    };
    for (let cell = 0; cell < of.length; cell++) if (parts.has(of[cell]!)) visit(cell);
    for (const gate of gates) for (const cell of this.cellsOnlyOf(gate)) visit(cell);
    return more;
  }
}
