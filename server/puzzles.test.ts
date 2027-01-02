/** Puzzles and the craftsman in groups, over a slow connection. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { blocksOf, blockShownAt } from '../src/adventure/blocks';
import { countOf } from '../src/adventure/carried';
import { atCraftsman, materialsLeft } from '../src/adventure/crafting';
import { platesLit, targetLeft } from '../src/adventure/puzzles';
import { block, craftsman, exit, gate, item, lever, plate, puzzleDoor, roomFile, spot, start, target } from '../src/adventure/testRooms';
import { theWorld, useRooms, worldMistakes } from '../src/adventure/theWorld';
import { PLAYER_RADIUS } from '../src/game/constants';
import type { InputState, Vec } from '../src/game/types';
import { distanceToRect } from '../src/game/walls';
import { FakeNetwork, type FakePlayer } from './fakeNetwork';

/** 6 ticks each way: 200 ms. */
const DELAY = 6;
const DOOR = 1800;
beforeEach(() => {
  useRooms({
    yard: roomFile(1920, 1280, [
      start(100, 1100), exit(1700, 1180),
      block('b', 400, 400), block('b', 400, 800), spot('b', 1000, 400), puzzleDoor('b', DOOR, 0, 20, 100),
      plate('p', 1, 300, 1000), plate('p', 2, 420, 1000), plate('p', 3, 540, 1000), puzzleDoor('p', DOOR, 100, 20, 100),
      target('t', 900, 1200, 4), target('t', 1000, 1200), puzzleDoor('t', DOOR, 200, 20, 100),
      gate('g', DOOR, 300, 20, 100), lever('g', 700, 1000), craftsman(1400, 800),
      item('steel', 1400, 1000), item('steel', 1440, 1000), item('crystal', 1480, 1000),
    ]),
  });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const net = (players: number) => {
  const n = new FakeNetwork(players, () => DELAY, 'divide', 7, 'adventure');
  n.run(40);
  return n;
};
/** Everyone is at these places, and has heard of it. */
const put = (n: FakeNetwork, ...places: [number, number][]) => {
  places.forEach(([x, y], i) => Object.assign(n.server.players[i]!, { x, y, arrivedOn: null }));
  n.run(40);
  for (const p of n.players) p.worst = 0;
};
const number = (kind: 'blocks' | 'plates' | 'targets') => theWorld()!.puzzles.findIndex((p) => p[kind].length > 0);
const doorOpen = (state: { opened: number[] }, y: number) => state.opened.includes(theWorld()!.gates.findIndex((g) => g.y === y));
const own = (p: FakePlayer) => p.prediction.state!.players.find((m) => m.slot === p.slot)!;
const still: Partial<InputState> = {};
const xs = (list: readonly Vec[]) => list.map(({ x, y }) => [x, y]);

describe('Puzzles in groups, 200 ms from the server', () => {
  it('a block that is pushed over 5 squares moves at once, and neither it nor the player ever goes back', () => {
    const n = net(2);
    put(n, [380, 420], [1500, 300]);
    const [ana, ben] = n.players as [FakePlayer, FakePlayer];
    const b = number('blocks');
    const shown = (p: typeof ana) => blockShownAt(blocksOf(p.shown!, b)[0]!).x;
    let [mine, theirs] = [shown(ana), shown(ben)];
    let first: number | null = null;
    let onServer: number | null = null;
    for (let t = 0; t < 600 && blocksOf(n.server, b)[0]!.x < 600; t++) {
      n.tick((i) => (i === 0 && blocksOf(ana.prediction.state!, b)[0]!.x < 600 ? { right: true } : still));
      expect([shown(ana) >= mine, shown(ben) >= theirs, shown(ana) - mine < 5, shown(ben) - theirs < 41], `tick ${t}`).toEqual([true, true, true, true]);
      [mine, theirs] = [shown(ana), shown(ben)];
      first ??= mine > 400 ? t : null;
      onServer ??= blocksOf(n.server, b)[0]!.x > 400 ? t : null;
    }
    n.run(60, () => still);
    for (const s of [n.server, ana.shown!, ben.shown!]) expect(xs(blocksOf(s, b))).toEqual([[600, 400], [400, 800]]);
    expect(ana.worst).toBe(0);
    expect(onServer! - first!).toBeGreaterThanOrEqual(DELAY - 1);
  });

  it('two who push one block from two sides at once see it end at the same place, and nobody is in it', () => {
    for (let wait = 0; wait < 12; wait++) {
      const n = net(2);
      put(n, [380, 420], [420, 380]);
      n.run(30, (i) => (i === 0 ? { right: true } : n.now > 80 + wait ? { down: true } : still));
      n.run(60, () => still);
      const b = number('blocks');
      const at = xs(blocksOf(n.server, b));
      expect(at[0]).not.toEqual([400, 400]);
      for (const p of n.players) {
        expect(xs(blocksOf(p.shown!, b))).toEqual(at);
        for (const m of p.shown!.players) expect(distanceToRect(m, { x: at[0]![0]!, y: at[0]![1]!, w: 40, h: 40 })).toBeGreaterThanOrEqual(PLAYER_RADIUS - 0.01);
      }
    }
  });

  it('plates light at once for who steps on them, never go out again, and the door opens for everyone', () => {
    const n = net(2);
    put(n, [220, 1000], [1500, 300]);
    const p = number('plates');
    const lit = [0, 0];
    let ahead = 0;
    for (let t = 0; t < 200; t++) {
      n.tick((i) => (i === 0 ? { right: n.players[0]!.me().x < 600 } : still));
      n.players.forEach((q, i) => {
        const now = platesLit(q.shown!, p);
        expect(now, `tick ${t}`).toBeGreaterThanOrEqual(lit[i]!);
        lit[i] = now;
      });
      if (lit[0]! > platesLit(n.server, p)) ahead++;
    }
    expect([lit, ahead > 10, n.players.map((q) => doorOpen(q.shown!, 100)), n.players[0]!.worst]).toEqual([[3, 3], true, [true, true], 0]);
  });

  it('a lever opens its gate once for each time it is stepped on', () => {
    const n = net(2);
    put(n, [620, 1000], [1500, 300]);
    const changes = [0, 0];
    const was = [false, false];
    for (let t = 0; t < 240; t++) {
      // Over it, and back again.
      n.tick((i) => (i === 0 ? (t < 50 ? { right: true } : t >= 120 && t < 170 ? { left: true } : still) : still));
      n.players.forEach((q, i) => {
        const now = doorOpen(q.shown!, 300);
        if (now !== was[i]) changes[i]!++;
        was[i] = now;
      });
    }
    expect([changes, n.players[0]!.worst]).toEqual([[2, 2], 0]);
  });

  it('a target stays lit from the first moment on, and two lit by two players open the door', () => {
    const n = net(2);
    put(n, [900, 1100], [1000, 1100]);
    const t = number('targets');
    const seen = [false, false];
    for (let k = 0; k < 90; k++) {
      n.tick(() => ({ fire: true, aimDir: { x: 0, y: 1 } }));
      n.players.forEach((q, i) => {
        const now = targetLeft(q.shown!, t, i) > 0;
        if (seen[i]) expect(now, `tick ${k}`).toBe(true);
        seen[i] ||= now;
      });
    }
    expect([seen, doorOpen(n.server, 200), n.players.map((q) => doorOpen(q.shown!, 200))]).toEqual([[true, true], true, [true, true]]);
  });

  it('two who craft at the same time both get it, at once and for good', () => {
    const n = net(2);
    n.server.stock = { steel: 2, crystal: 1, feather: 0, hide: 0, iron: 0, gem: 0 };
    put(n, [1400, 840], [1400, 760]);
    for (const p of n.players) expect(atCraftsman(p.shown!, own(p))).toBe(true);
    n.tick(() => ({ buy1: true }));
    for (let t = 0; t < 60; t++) {
      for (const p of n.players) expect([countOf(own(p), 'master-rounds'), materialsLeft(p.prediction.state!, own(p))], `tick ${t}`).toEqual([1, { steel: 0, crystal: 0, feather: 0, hide: 0, iron: 0, gem: 0 }]);
      n.tick(() => still);
    }
    expect(n.server.players.map((m) => countOf(m, 'master-rounds'))).toEqual([1, 1]);
    for (const p of n.players) expect(p.shown!.players.map((m) => countOf(m, 'master-rounds'))).toEqual([1, 1]);
  });
});
