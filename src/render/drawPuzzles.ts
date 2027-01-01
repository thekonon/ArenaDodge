/** Draws a room's puzzles: what lies on the floor, and what stands on it. Every state differs in shape or brightness, not only in colour. */
import type { Graphics } from 'pixi.js';
import { blockShownAt, blocksOf, isSolved } from '../adventure/blocks';
import { isCovered, platesLit, targetLeft } from '../adventure/puzzles';
import { TARGET_RADIUS } from '../adventure/puzzlePlan';
import { BLOCK_SIZE } from '../adventure/room';
import type { World } from '../adventure/world';
import type { GameState } from '../game/types';
import type { FrameName } from './sprites';

interface Drawing {
  readonly g: Graphics;
  sprite(frame: FrameName, x: number, y: number, alpha?: number): void;
}

const HALF = BLOCK_SIZE / 2;
/** The time a target has left. No attack is marked in this colour. */
const TIME = 0xffeeb0;

/** `floor`: under everything that moves. `upper`: with the things on the ground. `room`: by number. */
export function drawPuzzles(state: GameState, world: World, room: number, floor: Drawing, upper: Drawing): void {
  for (const [id, puzzle] of world.puzzles.entries()) {
    if (puzzle.room !== room) continue;
    const lit = platesLit(state, id);
    puzzle.plates.forEach((p, i) => floor.sprite(i < lit ? 'puzzle-plate-lit' : 'puzzle-plate', p.x, p.y));
    for (const s of puzzle.spots) if (!isCovered(state, id, s)) floor.sprite('spot', s.x + HALF, s.y + HALF);
    const solved = isSolved(state, puzzle);
    puzzle.targets.forEach((t, i) => {
      const left = targetLeft(state, id, i);
      upper.sprite(left > 0 ? 'target-lit' : 'target', t.x, t.y);
      if (left <= 0 || solved) return;
      const [r, from] = [TARGET_RADIUS + 7, -Math.PI / 2];
      upper.g.circle(t.x, t.y, r).stroke({ width: 5, color: 0x000000, alpha: 0.45 });
      upper.g.moveTo(t.x, t.y - r).arc(t.x, t.y, r, from, from + 2 * Math.PI * left).stroke({ width: 4, color: TIME });
    });
    for (const block of blocksOf(state, id)) {
      const { x, y } = blockShownAt(block);
      // Its shadow, as walls have one.
      floor.g.rect(x + 2, y + 2, BLOCK_SIZE, BLOCK_SIZE).fill({ color: 0x000000, alpha: 0.45 });
      upper.sprite('block', x + HALF, y + HALF);
      // On its spot it shines.
      if (isCovered(state, id, block) && puzzle.spots.some((s) => s.x === block.x && s.y === block.y)) upper.g.rect(x + 3, y + 3, BLOCK_SIZE - 6, BLOCK_SIZE - 6).stroke({ width: 3, color: TIME });
    }
  }
  for (const [i, l] of world.levers.entries()) if (l.room === room) floor.sprite(state.levers.includes(i) ? 'lever-on' : 'lever', l.x, l.y);
}
