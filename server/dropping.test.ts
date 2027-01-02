/** Dropping things in groups, over a slow connection. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { countOf, powerUpNumber } from '../src/adventure/carried';
import { exit, item, roomFile, start } from '../src/adventure/testRooms';
import { useRooms } from '../src/adventure/theWorld';
import { type Drop, type GameState, type InputState, NO_INPUT } from '../src/game/types';
import { createPickupNotices } from '../src/render/pickupNotices';
import { FakeNetwork } from './fakeNetwork';

/** 6 ticks each way: 200 ms. */
const DELAY = 6;
const KEY = 0;
const HEART = powerUpNumber('heart');
beforeEach(() => useRooms({ hall: roomFile(1920, 1280, [start(300, 640), exit(1700, 1200), item('key', 100, 100, 'Cellar key')]) }));
afterEach(() => useRooms(null));

/** Everyone at these places, the first with these things, and everyone has heard of it. */
const net = (items: number[], purse: number, ...places: [number, number][]) => {
  const n = new FakeNetwork(places.length, () => DELAY, 'divide', 7, 'adventure');
  n.run(40);
  places.forEach(([x, y], i) => Object.assign(n.server.players[i]!, { x, y, arrivedOn: null }));
  n.server.taken = [KEY];
  Object.assign(n.server.players[0]!, { items, purse });
  n.run(40);
  for (const p of n.players) p.worst = 0;
  return n;
};
const own = (n: FakeNetwork, i: number) => n.players[i]!.prediction.state!.players[i]!;
const only = (i: number, more: Partial<InputState>) => (p: number) => (p === i ? more : {});
const dropping = (...drop: Drop[]) => only(0, { drop });

describe('Dropping, 200 ms from the server', () => {
  it('a key lies there at once and never jumps back', () => {
    const n = net([KEY], 0, [600, 600], [1500, 300]);
    n.tick(dropping(KEY));
    for (let t = 0; t < 60; t++) {
      expect([own(n, 0).items, n.players[0]!.prediction.state!.dropped.map((d) => d.item)], `tick ${t}`).toEqual([[], [KEY]]);
      n.tick();
    }
    expect(n.players[1]!.prediction.state!.dropped).toEqual([{ item: KEY, x: 600, y: 600, by: 1 }]);
    expect(n.players[0]!.worst).toBe(0);
  });

  it('worn gear and the weapon in hand are gone at once, and never jump back into their places', () => {
    const [mail, shotgun, damage] = (['plate-armour', 'shotgun', 'damage'] as const).map(powerUpNumber) as [number, number, number];
    const n = net([mail, shotgun], 0, [600, 600], [1500, 300]);
    Object.assign(n.server.players[0]!, { worn: { body: 'plate-armour' }, weapon: 'shotgun', fitted: { shotgun: [damage] }, lives: 4, fullLives: 4 });
    n.run(40);
    for (const p of n.players) p.worst = 0;
    n.tick(dropping(mail, shotgun));
    const now = ({ items, worn, weapon, fitted, lives, fullLives, shed }: GameState['players'][number]) => ({ items, worn, weapon, fitted, lives, fullLives, shed });
    const after = { items: [damage], worn: {}, weapon: 'pistol', fitted: {}, lives: 2, fullLives: 2, shed: ['plate-armour'] };
    for (let t = 0; t < 60; t++) {
      expect(now(own(n, 0)), `tick ${t}`).toEqual(after);
      n.tick();
    }
    expect([now(n.server.players[0]!), n.players[1]!.prediction.state!.dropped.map((d) => d.item), n.players[0]!.worst]).toEqual([after, [mail, shotgun], 0]);
  });

  it('two quick presses drop two of three hearts, also when they reach the server together', () => {
    for (const gap of [0, 1, 5]) {
      const n = net([HEART, HEART, HEART], 0, [600, 600], [1500, 300]);
      n.tick(dropping(HEART));
      n.run(gap);
      n.tick(dropping(HEART));
      for (let t = 0; t < 60; t++) {
        expect([gap, countOf(own(n, 0), 'heart')]).toEqual([gap, 1]);
        n.tick();
      }
      expect([countOf(n.server.players[0]!, 'heart'), n.server.dropped.length]).toEqual([1, 2]);
    }
    // A stall: many inputs arrive at once and are merged.
    const n = net([HEART, HEART, HEART], 0, [600, 600], [1500, 300]);
    for (const input of [{ drop: [HEART] }, {}, { drop: [HEART] }, {}, {}]) n.session.setInput(1, { ...NO_INPUT, ...input });
    n.session.tick();
    expect(countOf(n.server.players[0]!, 'heart')).toBe(1);
  });

  it('coins lie there at once, and their number never jumps back', () => {
    const n = net([], 130, [600, 600], [1500, 300]);
    n.tick(dropping('coins'));
    for (let t = 0; t < 60; t++) {
      const s: GameState = n.players[0]!.prediction.state!;
      expect([own(n, 0).purse, s.coins.map((c) => c.value)], `tick ${t}`).toEqual([80, [50]]);
      n.tick();
    }
    expect(n.server.players[0]!.purse).toBe(80);
  });

  it('exactly one of two teammates gets it, and everyone is told who', () => {
    const n = net([KEY], 0, [600, 600], [560, 600], [640, 600]);
    const notices = n.players.map(() => createPickupNotices());
    const told = n.players.map(() => new Set<string>());
    n.run(60, (i) => {
      n.players.forEach((p, k) => notices[k]!.update(p.prediction.state!, p.me() as never).forEach((x) => told[k]!.add(x.text)));
      return i === 0 && n.now === 81 ? { drop: [KEY] } : i === 1 ? { right: n.now > 90 && n.now < 100 } : i === 2 ? { left: n.now > 90 && n.now < 100 } : {};
    });
    const owners = n.server.players.filter((m) => m.items.includes(KEY));
    expect([owners.length, n.server.dropped]).toEqual([1, []]);
    for (const p of n.players) expect(p.prediction.state!.players.filter((m) => m.items.includes(KEY)).map((m) => m.slot)).toEqual([owners[0]!.slot]);
    expect([...told[0]!]).toEqual([`${owners[0]!.name} has the Cellar key`]);
  });
});
