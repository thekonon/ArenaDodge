import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { roomOf } from '../src/adventure/enemies';
import { enemy, exit, roomFile, start, teleport, wall } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import { nextRandom } from '../src/game/rng';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { NO_INPUT, type GameState } from '../src/game/types';
import { toSnapshot } from '../src/net/messages';
import { createPrediction } from '../src/net/prediction';
import { FakeNetwork } from './fakeNetwork';
import { GroupSession } from './session';

beforeEach(() => useRooms(null));
afterAll(() => useRooms(null));

const foesOf = (s: GameState) => [...s.enemies, ...s.shooters].sort((a, b) => a.id! - b.id!);

describe('Enemies in rooms without players are sent as their hits only', () => {
  it('a browser has the same enemies as the server after 1000 random updates of a played adventure', () => {
    const s = new GroupSession('q', 'Quest', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'ruins', false, 'adventure', 'medium');
    for (const name of ['Ana', 'Ben', 'Cy']) s.addMember(name);
    const { state } = s;
    const world = theWorld()!;
    const random = { rng: 5 } as GameState;
    const any = (n: number) => Math.floor(nextRandom(random) * n);
    const prediction = createPrediction();
    let [waited, moved, hurt] = [0, 0, 0];
    const strong = new Set<string>();
    for (let update = 1; update <= 1000; update++) {
      const m = state.players[any(3)]!;
      if (any(25) === 0) {
        const pad = world.teleports[any(world.teleports.length)]!;
        Object.assign(m, { x: pad.x, y: pad.y, arrivedOn: pad.key });
      }
      // Someone wakes, loses hits, or is defeated.
      const list = any(2) ? state.enemies : state.shooters;
      const foe = list[any(list.length)];
      if (foe && any(4) === 0) {
        if (['hound', 'spitter', 'golem'].includes(foe.kind ?? '')) strong.add(foe.kind!);
        if ('tier' in foe && foe.tier > 1) foe.tier--;
        else if ('hp' in foe && foe.hp > 1) foe.hp -= Math.min(foe.hp - 1, 1 + any(60));
        else list.splice(list.indexOf(foe as never), 1);
      }
      for (const p of state.players) Object.assign(p, { invulnerableTicks: 100, out: false });
      for (let t = 0; t < 3; t++) s.tick();
      const sent = toSnapshot(state);
      waited += foesOf(state).length - sent.enemies.length - sent.shooters.length;
      moved += sent.enemies.length + sent.shooters.length;
      prediction.receive({ t: 'snap', you: 1, ack: 1e9, at: update, state: JSON.parse(JSON.stringify(sent)) });
      prediction.tick(NO_INPUT);
      expect(foesOf(prediction.state!)).toEqual(JSON.parse(JSON.stringify(foesOf(state))));
      hurt = foesOf(state).filter((f) => (f as { tier?: number; hp?: number }).tier !== world.enemies[f.id!]?.hits && (f as { hp?: number }).hp !== world.enemies[f.id!]?.hits).length;
    }
    expect(waited / 1000).toBeGreaterThan(50);
    expect(moved).toBeGreaterThan(1000);
    expect(hurt).toBeGreaterThan(5);
    // Those of the volcano too, whose hits don't fit in a digit.
    expect(strong).toEqual(new Set(['hound', 'spitter', 'golem']));
  }, 20_000);

  it('whoever teleports 200 ms ahead of the server sees the enemies of the next room at once', () => {
    useRooms({
      hall: roomFile(960, 640, [start(150, 320), exit(800, 100), teleport('T1', 500, 320, 'pit/T1')]),
      pit: roomFile(1920, 1280, [teleport('T1', 150, 640, 'hall/T1'), wall(400, 0, 20, 1280 - 100), ...[800, 1000, 1200].map((x, i) => enemy('chaser', x, 400, i + 1)), enemy('shooter', 1500, 900, 3)]),
    });
    const n = new FakeNetwork(1, () => 6, 'divide', 7, 'adventure');
    n.run(30);
    const pit = theWorld()!.rooms.findIndex((r) => r.id === 'pit');
    const inPit = (s: GameState) => foesOf(s).filter((f) => roomOf(theWorld()!, f) === pit);
    let ahead = 0;
    for (let t = 0; t < 300; t++) {
      n.tick(() => ({ right: n.players[0]!.me().x < theWorld()!.rooms[0]!.w }));
      expect(inPit(n.players[0]!.prediction.state!)).toHaveLength(4);
      const there = (s: GameState) => s.players[0]!.x > theWorld()!.rooms[pit]!.x;
      if (there(n.players[0]!.prediction.state!) && !there(n.server)) ahead++;
    }
    expect(ahead).toBeGreaterThan(3);
    expect(inPit(n.players[0]!.shown!).map((f) => ('tier' in f ? f.tier : (f as { hp: number }).hp))).toEqual([1, 2, 3, 3]);
  });
});
