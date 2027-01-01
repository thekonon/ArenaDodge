/** Blocks: players push them square by square. They stop everything that walls stop, and go back when they are stuck or left alone. */
import { PLAYER_RADIUS, SHOOTER_RADIUS, TICKS_PER_SECOND, TURRET_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { distance } from '../game/math';
import { isActive } from '../game/members';
import type { BlockState, GameState, InputState, Member, PuzzleState, Vec, Wall } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { itemsOnGround, useWallsOf } from './items';
import { squareIsFree } from './puzzlePlan';
import { BLOCK_SIZE } from './room';
import { theWorld } from './theWorld';
import { inRoomArea, type PlacedPuzzle } from './world';

/** Walking against a block for so long moves it… */
export const PUSH_TICKS = TICKS_PER_SECOND / 5;
/** …which takes so long. */
export const SLIDE_TICKS = TICKS_PER_SECOND / 5;
/** A player who pushes in vain is told after so long that the blocks are about to go back… */
export const VAIN_HINT_TICKS = TICKS_PER_SECOND;
/** …which they do after so long. */
export const VAIN_TICKS = 2 * TICKS_PER_SECOND;
/** A player this close to a block's side touches it. */
const TOUCH = 0.5;
/** An item or coin this close to a block could lie under it. */
const THING_RADIUS = 14;

type Blocky = Pick<GameState, 'puzzles' | 'opened'>;

/** Solved puzzles are told by their doors, which are open for good. */
export const isSolved = (state: Pick<GameState, 'opened'>, puzzle: PlacedPuzzle): boolean => puzzle.doors.every((g) => state.opened.includes(g));

export const progressIn = (state: Pick<GameState, 'puzzles'>, puzzle: number): PuzzleState | undefined => state.puzzles.find((p) => p.puzzle === puzzle);

/** What is true for a puzzle from now on. */
export function setProgress(state: GameState, next: PuzzleState): void {
  state.puzzles = [...state.puzzles.filter((p) => p.puzzle !== next.puzzle), next];
}

/** The blocks of a puzzle (by number), where they count now. */
export const blocksOf = (state: Pick<GameState, 'puzzles'>, puzzle: number): readonly BlockState[] => progressIn(state, puzzle)?.blocks ?? theWorld()?.puzzles[puzzle]?.blocks ?? [];

const squareAt = ({ x, y }: Vec): Wall => ({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE });

/** All blocks as walls, or only those of one room (by number). */
export const blockWalls = (state: Pick<GameState, 'puzzles'>, room?: number): Wall[] =>
  (theWorld()?.puzzles ?? []).flatMap((p, i) => (p.blocks.length > 0 && (room === undefined || p.room === room) ? blocksOf(state, i).map(squareAt) : []));

/** Where a block is drawn: on its way it is between two squares. */
export function blockShownAt({ x, y, dx = 0, dy = 0, ticks = 0 }: BlockState): Vec {
  const back = (ticks / SLIDE_TICKS) * BLOCK_SIZE;
  return { x: x - dx * back, y: y - dy * back };
}

/** Which way the member walks, if it is straight along an axis. */
function straight(input: InputState): { dx: number; dy: number } | null {
  const { move } = input;
  const [x, y] = move && (move.x !== 0 || move.y !== 0) ? [move.x, move.y] : [Number(input.right) - Number(input.left), Number(input.down) - Number(input.up)];
  const [dx, dy] = Math.abs(x) > 2 * Math.abs(y) ? [Math.sign(x), 0] : Math.abs(y) > 2 * Math.abs(x) ? [0, Math.sign(y)] : [0, 0];
  return dx || dy ? { dx, dy } : null;
}

/** Whether someone at m walking that way is against this square, with the middle of their body within its width. */
function against(m: Vec, { x, y, w, h }: Wall, dx: number, dy: number): boolean {
  if (dx !== 0) return m.y >= y && m.y <= y + h && Math.abs((dx > 0 ? x - m.x : m.x - x - w) - PLAYER_RADIUS) <= TOUCH;
  return m.x >= x && m.x <= x + w && Math.abs((dy > 0 ? y - m.y : m.y - y - h) - PLAYER_RADIUS) <= TOUCH;
}

/** Whether a block of this puzzle can be pushed onto the square now. */
function canLie(state: GameState, puzzle: PlacedPuzzle, square: Wall): boolean {
  if (!squareIsFree(puzzle.free, square)) return false;
  const within = (list: readonly Vec[], r: number) => list.some((p) => distanceToRect(p, square) < r);
  const overlaps = (b: Wall) => b.x < square.x + square.w && square.x < b.x + b.w && b.y < square.y + square.h && square.y < b.y + b.h;
  return !(
    blockWalls(state, puzzle.room).some(overlaps) ||
    within(state.players.filter((m) => m.inRun), PLAYER_RADIUS) ||
    state.enemies.some((e) => distanceToRect(e, square) < enemyRadius(e.tier)) ||
    within(state.shooters, SHOOTER_RADIUS) ||
    within(state.turrets, TURRET_RADIUS) ||
    within(itemsOnGround(state), THING_RADIUS)
  );
}

/** After the member has moved: whoever walks against a block for long enough pushes it, or brings the puzzle's blocks back if it can't move. */
export function pushBlocks(state: GameState, input: InputState, m: Member): void {
  const before = m.pushing;
  m.pushing = null;
  const way = straight(input);
  const world = theWorld();
  if (!way || !world || m.dash) return;
  for (const [id, puzzle] of world.puzzles.entries()) {
    if (puzzle.blocks.length === 0 || !inRoomArea(world.rooms[puzzle.room]!, m) || isSolved(state, puzzle)) continue;
    const blocks = blocksOf(state, id);
    const block = blocks.findIndex((b) => against(m, squareAt(b), way.dx, way.dy));
    if (block < 0) continue;
    const same = before?.puzzle === id && before.block === block && before.dx === way.dx && before.dy === way.dy;
    const ticks = (same ? before.ticks : 0) + 1;
    m.pushing = { puzzle: id, block, ...way, ticks };
    if (ticks < PUSH_TICKS) return;
    const { x, y } = blocks[block]!;
    const next = { x: x + way.dx * BLOCK_SIZE, y: y + way.dy * BLOCK_SIZE };
    if (canLie(state, puzzle, squareAt(next))) {
      setProgress(state, { ...progressIn(state, id), puzzle: id, blocks: blocks.map((b, i) => (i === block ? { ...next, ...way, ticks: SLIDE_TICKS } : b)) });
      useWallsOf(state);
      m.pushing = null;
    } else if (ticks >= VAIN_TICKS) {
      bringBlocksBack(state, id);
      m.pushing = null;
    }
    return;
  }
}

/** Blocks on their way get there. */
export function slideBlocks(state: GameState): void {
  if (!state.puzzles.some((p) => p.blocks?.some((b) => b.ticks))) return;
  state.puzzles = state.puzzles.map((p) => (p.blocks?.some((b) => b.ticks) ? { ...p, blocks: p.blocks.map(({ x, y, dx, dy, ticks = 0 }) => (ticks > 1 ? { x, y, dx: dx!, dy: dy!, ticks: ticks - 1 } : { x, y })) } : p));
}

/** All blocks of the puzzle are at their first places again, and whoever and whatever is there is next to them. */
export function bringBlocksBack(state: GameState, puzzle: number): void {
  const progress = progressIn(state, puzzle);
  if (!progress?.blocks) return;
  const { blocks: _blocks, ...rest } = progress;
  setProgress(state, rest);
  useWallsOf(state);
  const placed = theWorld()!.puzzles[puzzle]!;
  for (const square of placed.blocks) pushAside(state, placed, square);
}

/** The puzzle is solved: only where its blocks lie still matters. Those that aren't needed go back, so that they are never in anyone's way. */
export function finishBlocks(state: GameState, puzzle: number): void {
  const placed = theWorld()!.puzzles[puzzle]!;
  const blocks = progressIn(state, puzzle)?.blocks;
  state.puzzles = state.puzzles.filter((p) => p.puzzle !== puzzle);
  if (!blocks) return;
  const onSpot = (b: Vec) => placed.spots.some((s) => s.x === b.x && s.y === b.y);
  const spare = placed.blocks.filter((_, i) => !onSpot(blocks[i]!));
  setProgress(state, { puzzle, blocks: blocks.map((b, i) => (onSpot(b) ? b : { x: placed.blocks[i]!.x, y: placed.blocks[i]!.y })) });
  useWallsOf(state);
  for (const square of spare) pushAside(state, placed, square);
}

/** The nearest place to p in the area where a circle of this radius is free: one of `first`, or around p. If possible on p's side of every wall but `square`. */
export function freePlace(state: GameState, area: Wall, p: Vec, r: number, first: readonly Vec[] = [], square?: Wall): Vec {
  const near = state.walls.filter((w) => distanceToRect(p, w) < 300);
  const fits = (c: Vec) => c.x >= area.x + r && c.y >= area.y + r && c.x <= area.x + area.w - r && c.y <= area.y + area.h - r && near.every((w) => distanceToRect(c, w) >= r - 1e-6);
  const around = Array.from({ length: 20 }, (_, ring) => Array.from({ length: 24 }, (_, i) => ({ x: p.x + (ring + 1) * 10 * Math.cos((i * Math.PI) / 12), y: p.y + (ring + 1) * 10 * Math.sin((i * Math.PI) / 12) }))).flat();
  const places = [...first, ...around].filter(fits);
  // What p is inside of can't be on its way.
  const others = near.filter((w) => (square ? w.x !== square.x || w.y !== square.y : distanceToRect(p, w) >= r));
  return places.find((c) => clearLine(others, p, c)) ?? places[0] ?? p;
}

/** The nearest place to p outside the square where a circle of this radius is free, if possible on p's side of every wall. */
function placeBeside(state: GameState, { free: { area } }: PlacedPuzzle, square: Wall, p: Vec, r: number): Vec {
  const sides = [
    { x: square.x - r, y: p.y }, { x: square.x + square.w + r, y: p.y },
    { x: p.x, y: square.y - r }, { x: p.x, y: square.y + square.h + r },
  ].sort((a, b) => distance(a, p) - distance(b, p));
  return freePlace(state, area, p, r, sides, square);
}

function pushAside(state: GameState, puzzle: PlacedPuzzle, square: Wall): void {
  const aside = (p: Vec, r: number): Vec => (distanceToRect(p, square) < r ? placeBeside(state, puzzle, square, p, r) : p);
  const move = (p: Vec, r: number) => void Object.assign(p, (({ x, y }) => ({ x, y }))(aside(p, r)));
  for (const m of state.players) {
    if (!m.inRun || distanceToRect(m, square) >= PLAYER_RADIUS) continue;
    move(m, PLAYER_RADIUS);
    m.glide = null;
  }
  for (const e of state.enemies) move(e, enemyRadius(e.tier));
  for (const e of state.shooters) move(e, SHOOTER_RADIUS);
  for (const t of state.turrets) move(t, TURRET_RADIUS);
  state.dropped = state.dropped.map((d) => ({ ...d, ...aside(d, THING_RADIUS) }));
  state.coins = state.coins.map((c) => ({ ...c, ...aside(c, THING_RADIUS) }));
}

/** Whether the member pushes a block in vain for long enough to be told that the blocks are about to go back. */
export const pushesInVain = (state: Blocky, m: Member): boolean => isActive(m) && (m.pushing?.ticks ?? 0) >= VAIN_HINT_TICKS && progressIn(state, m.pushing!.puzzle)?.blocks !== undefined;
