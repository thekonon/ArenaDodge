/** The rules of puzzles: floor plates, targets, and levers with their gates; blocks are in `blocks.ts`. What is solved stays solved, everything else is as new when nobody is there. */
import { BOSS_RADIUS, PLAYER_RADIUS, SHOOTER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { distance } from '../game/math';
import { activePlayers, isActive } from '../game/members';
import type { GameState, InputState, Member, Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { blocksOf, bringBlocksBack, finishBlocks, isSolved, progressIn, pushBlocks, setProgress, slideBlocks } from './blocks';
import { closedGates, DOOR_HINT_REACH, open, useWallsOf } from './items';
import { PRESS_RADIUS } from './puzzlePlan';
import { theWorld } from './theWorld';
import { inRoomArea, type PlacedPuzzle, roomAt } from './world';

/** The doors and gates that are open before anyone has done anything. */
export const openAtFirst = (): number[] => (theWorld()?.gates ?? []).flatMap((g, i) => (g.open ? [i] : []));

/** What a member does to the puzzles of their room by having moved here from `from`. */
export function usePuzzles(state: GameState, input: InputState, m: Member, from: Vec): void {
  const world = theWorld();
  if (!world || world.puzzles.length + world.levers.length === 0) return;
  const stepsOn = (p: Vec) => distance(m, p) < PRESS_RADIUS && distance(from, p) >= PRESS_RADIUS;
  for (const [id, puzzle] of world.puzzles.entries()) {
    const plate = puzzle.plates.findIndex(stepsOn);
    if (plate >= 0 && !isSolved(state, puzzle)) pressPlate(state, id, plate);
  }
  const lever = world.levers.findIndex(stepsOn);
  if (lever >= 0) state.levers = state.levers.includes(lever) ? state.levers.filter((l) => l !== lever) : [...state.levers, lever].sort((a, b) => a - b);
  pushBlocks(state, input, m);
}

function pressPlate(state: GameState, puzzle: number, plate: number): void {
  const progress = progressIn(state, puzzle);
  const lit = progress?.lit ?? 0;
  if (plate < lit) return;
  setProgress(state, { ...progress, puzzle, lit: plate === lit ? lit + 1 : 0 });
}

/** The targets of a room, for its bullets: where they are, and what happens when one is hit. */
export function targetsIn(state: GameState, room: number): { at: Vec; hit: () => void }[] {
  return (theWorld()?.puzzles ?? []).flatMap((puzzle, id) => (puzzle.room === room ? puzzle.targets.map((at, i) => ({ at, hit: () => hitTarget(state, puzzle, id, i) })) : []));
}

/** Whether there are targets in the room p is in. */
export function hasTargets(state: GameState, p: Vec): boolean {
  const world = theWorld();
  const room = world && roomAt(world, p);
  return !!room && targetsIn(state, world.rooms.indexOf(room)).length > 0;
}

function hitTarget(state: GameState, puzzle: PlacedPuzzle, id: number, target: number): void {
  if (isSolved(state, puzzle)) return;
  const progress = progressIn(state, id);
  const until = puzzle.targets.map((_, i) => (i === target ? state.runTicks + puzzle.seconds * TICKS_PER_SECOND : (progress?.until?.[i] ?? 0)));
  setProgress(state, { ...progress, puzzle: id, until });
}

/** How much of its time a target has left, from 1 to 0. All of a solved puzzle stay lit. */
export function targetLeft(state: Pick<GameState, 'puzzles' | 'opened' | 'runTicks'>, puzzle: number, target: number): number {
  const placed = theWorld()!.puzzles[puzzle]!;
  if (isSolved(state, placed)) return 1;
  return Math.max(0, ((progressIn(state, puzzle)?.until?.[target] ?? 0) - state.runTicks) / (placed.seconds * TICKS_PER_SECOND));
}

/** How many of a puzzle's plates are lit, in their order. */
export const platesLit = (state: Pick<GameState, 'puzzles' | 'opened'>, puzzle: number): number =>
  isSolved(state, theWorld()!.puzzles[puzzle]!) ? theWorld()!.puzzles[puzzle]!.plates.length : (progressIn(state, puzzle)?.lit ?? 0);

/** Whether a block lies on this spot. */
export const isCovered = (state: Pick<GameState, 'puzzles'>, puzzle: number, spot: Vec): boolean => blocksOf(state, puzzle).some((b) => b.x === spot.x && b.y === spot.y);

const allDone = (state: GameState, puzzle: PlacedPuzzle, id: number): boolean =>
  platesLit(state, id) === puzzle.plates.length && puzzle.targets.every((_, i) => targetLeft(state, id, i) > 0) && puzzle.spots.every((s) => isCovered(state, id, s));

/** Once per tick, after everything has moved: opens the doors of what is solved, moves gates, and where nobody is, all that isn't solved is as at first. */
export function updatePuzzles(state: GameState): void {
  const world = theWorld();
  if (!world || world.puzzles.length + world.levers.length === 0) return;
  const living = activePlayers(state);
  const left = (room: number) => !living.some((m) => inRoomArea(world.rooms[room]!, m));
  slideBlocks(state);
  for (const { puzzle: id } of [...state.puzzles]) {
    const puzzle = world.puzzles[id];
    if (!puzzle) continue;
    if (isSolved(state, puzzle)) continue;
    if (left(puzzle.room)) {
      bringBlocksBack(state, id);
      state.puzzles = state.puzzles.filter((p) => p.puzzle !== id);
    } else if (allDone(state, puzzle, id)) {
      open(state, puzzle.doors.filter((g) => !state.opened.includes(g)));
      finishBlocks(state, id);
    }
  }
  if (state.levers.some((l) => !world.levers[l] || left(world.levers[l].room))) state.levers = state.levers.filter((l) => world.levers[l] && !left(world.levers[l].room));
  moveGates(state);
}

/** Whether the levers want this gate (by number) to be open. */
const wantedOpen = (state: Pick<GameState, 'levers'>, gate: number): boolean => {
  const world = theWorld()!;
  const flips = state.levers.filter((l) => world.levers[l]?.gates.includes(gate)).length;
  return (world.gates[gate]!.open ?? false) !== (flips % 2 === 1);
};

/** Someone is in the gate, dead or alive: it can't close. */
const isInUse = (state: GameState, gate: Wall): boolean =>
  state.players.some((m) => m.inRun && distanceToRect(m, gate) < PLAYER_RADIUS) ||
  state.enemies.some((e) => distanceToRect(e, gate) < enemyRadius(e.tier)) ||
  state.shooters.some((e) => distanceToRect(e, gate) < SHOOTER_RADIUS) ||
  state.bosses.some((e) => distanceToRect(e, gate) < BOSS_RADIUS);

/** Gates open at once, and close as soon as they are free. */
function moveGates(state: GameState): void {
  const world = theWorld()!;
  if (world.levers.length === 0) return;
  const opened = new Set(state.opened);
  const [opening, closing]: [number[], number[]] = [[], []];
  for (const [i, gate] of world.gates.entries()) {
    if (gate.opens !== 'lever' || wantedOpen(state, i) === opened.has(i)) continue;
    if (!opened.has(i)) opening.push(i);
    else if (!isInUse(state, gate)) closing.push(i);
  }
  if (opening.length + closing.length === 0) return;
  state.opened = [...state.opened.filter((g) => !closing.includes(g)), ...opening];
  useWallsOf(state);
}

/** Whether the member stands at a closed puzzle door. */
export const atPuzzleDoor = (state: GameState, m: Member): boolean => isActive(m) && closedGates(state, (g) => g.opens === 'puzzle' && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_HINT_REACH).length > 0;
