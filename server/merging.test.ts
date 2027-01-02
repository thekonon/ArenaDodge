/** Merging gear in groups, over a slow connection. */
import { afterEach, beforeEach, expect, it } from 'vitest';
import { powerUpNumber } from '../src/adventure/carried';
import { craftsman, exit, item, roomFile, start } from '../src/adventure/testRooms';
import { useRooms } from '../src/adventure/theWorld';
import type { GameState, InputState } from '../src/game/types';
import { createWatcher } from '../src/effects/watch';
import { FakeNetwork } from './fakeNetwork';

/** 6 ticks each way: 200 ms. */
const DELAY = 6;
beforeEach(() => useRooms({ hall: roomFile(1920, 1280, [start(300, 640), exit(1700, 1200), craftsman(600, 600, 'hunter'), ...[...Array(5).fill('hide'), ...Array(4).fill('iron')].map((k: string, i) => item(k, 100 + i * 55, 100))]) }));
afterEach(() => useRooms(null));

it('200 ms from the server it is merged and paid once, at once, heard once, and never undone', () => {
  const n = new FakeNetwork(2, () => DELAY, 'divide', 7, 'adventure');
  n.run(40);
  n.server.players.forEach((m, i) => Object.assign(m, { x: 600 + 900 * i, y: 600, arrivedOn: null, role: 'hunter' }));
  Object.assign(n.server.players[0]!, { items: (['plate-armour', 'hunter-coat'] as const).map(powerUpNumber), purse: 450, lives: 1, fullLives: 2 });
  n.run(40);
  for (const p of n.players) p.worst = 0;
  const ana = () => n.players[0]!.prediction.state!.players[0]!;
  const now = ({ items, worn, merged, purse, lives, fullLives }: GameState['players'][number]) => ({ items, worn, merged, purse, lives, fullLives });
  const after = { items: [powerUpNumber('hunter-coat')], worn: { body: 'hunter-coat' }, merged: { 'hunter-coat': 'plate-armour' }, purse: 250, lives: 4, fullLives: 5 };
  const watcher = createWatcher();
  const heard: string[] = [];
  const listen = () => heard.push(...watcher.tick(n.players[0]!.prediction.state!, 1).map((e) => e.kind));
  for (let t = 0; t < 30; t++) {
    n.tick();
    listen();
  }
  heard.length = 0;
  // Pressed again before the server has answered.
  for (let t = 0; t < 60; t++) {
    n.tick((i): Partial<InputState> => (i === 0 && (t === 0 || t === 3) ? { gear: ['merge:plate-armour'] } : {}));
    listen();
    expect(now(ana()), `tick ${t}`).toEqual(after);
  }
  expect([now(n.server.players[0]!), now(n.players[1]!.prediction.state!.players[0]!), n.players[0]!.worst, heard]).toEqual([after, after, 0, ['craft']]);
});
