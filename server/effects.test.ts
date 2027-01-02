import { afterEach, describe, expect, it } from 'vitest';
import { enemy, exit, item, roomFile, start, teleport } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import { createWatcher, type Effect, type EffectKind } from '../src/effects/watch';
import { enemyAt } from '../src/game/testUtils';
import type { InputState } from '../src/game/types';
import { FakeNetwork } from './fakeNetwork';

/** 150 ms to the server and back, a little more at times. */
const delay = (t: number) => 4 + (t % 7 === 0 ? 2 : 0);

/** Both browsers watch what they show, as in `main.ts`. */
function watching(n: FakeNetwork) {
  const watchers = n.players.map(() => createWatcher());
  const told: Effect[][] = n.players.map(() => []);
  return {
    told,
    count: (player: number, ...kinds: EffectKind[]) => told[player]!.filter((e) => kinds.includes(e.kind)).length,
    run: (ticks: number, inputs: (player: number, t: number) => Partial<InputState> = () => ({})) => {
      for (let t = 0; t < ticks; t++) {
        n.tick((p) => inputs(p, t));
        n.players.forEach((p, i) => told[i]!.push(...watchers[i]!.tick(p.shown, p.slot)));
      }
    },
  };
}

afterEach(() => useRooms(null));

describe('Effects in a group, 150 ms from the server', () => {
  it('Survival: every shot, hit and defeat is told once, and your shot at once', () => {
    const n = new FakeNetwork(2, delay, 'classic');
    n.start();
    const w = watching(n);
    const s = n.server;
    s.enemies = [];
    for (const m of s.players) m.invulnerableTicks = 1e6;
    w.run(60);
    for (const list of w.told) list.length = 0;
    const me = s.players[0]!;
    Object.assign(me, { x: 200, y: 300 });
    Object.assign(s.players[1]!, { x: 100, y: 300 });
    s.waveTicks = 0;
    s.enemies = [enemyAt(600, 300, 3), enemyAt(700, 300, 2), enemyAt(800, 300, 1)].map((e) => ({ ...e }));
    const from = me.shotsFired;
    w.run(20);
    const before = w.count(0, 'shot-gun');
    w.run(1, () => ({ aim: { x: 900, y: 300 } }));
    w.run(1, (p) => ({ fire: p === 0, aim: { x: 900, y: 300 } }));
    expect(w.count(0, 'shot-gun')).toBe(before + 1);
    w.run(149, (p) => ({ fire: p === 0, aim: { x: 900, y: 300 } }));
    w.run(60);
    const shots = s.players[0]!.shotsFired - from;
    expect(shots).toBeGreaterThan(8);
    expect(s.enemies.filter((e) => e.y === 300)).toHaveLength(0);
    for (const i of [0, 1]) {
      expect(w.count(i, 'shot-gun')).toBe(shots);
      expect(w.count(i, 'defeat')).toBe(3);
      expect(w.count(i, 'hit')).toBe(3);
    }
    expect(w.told[1]!.filter((e) => e.kind === 'shot-gun').every((e) => e.mate)).toBe(true);
  });

  it('an adventure: shots, defeats, finds, skills and lost lives are each told once', () => {
    useRooms({
      hall: roomFile(1920, 1280, [start(200, 600), item('speed', 400, 600), enemy('runner', 900, 600, 2), enemy('chaser', 1000, 560, 3), enemy('shooter', 1100, 620, 2), teleport('T1', 200, 1100, 'end/T1')]),
      end: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1'), exit(800, 500)]),
    });
    expect(theWorld()).not.toBeNull();
    const n = new FakeNetwork(2, delay, 'divide', 7, 'adventure');
    const w = watching(n);
    w.run(60);
    for (const list of w.told) list.length = 0;
    const s = n.server;
    const from = s.players[0]!.shotsFired;
    w.run(70, (p) => ({ right: p === 0 }));
    w.run(1, (p) => ({ skill: p === 0, aim: { x: 1600, y: 600 } }));
    w.run(400, (p) => ({ fire: p === 0, autoFire: p === 0 }));
    w.run(60);
    const shots = s.players[0]!.shotsFired - from;
    expect(shots).toBeGreaterThan(10);
    for (const i of [0, 1]) {
      expect(w.count(i, 'shot-gun')).toBe(shots);
      expect(w.count(i, 'skill')).toBe(1);
      expect(w.count(i, 'defeat')).toBe(3 - s.enemies.length - s.shooters.length);
    }
    expect(w.count(0, 'item', 'power')).toBe(1);
    expect(w.count(1, 'item', 'power')).toBe(0);

    const lives = s.players[0]!.lives;
    Object.assign(s.players[0]!, { lives: lives - 1, invulnerableTicks: 120 });
    w.run(60);
    expect(w.count(0, 'hurt')).toBe(1);
    expect(w.count(1, 'hurt')).toBe(0);
  });
});
