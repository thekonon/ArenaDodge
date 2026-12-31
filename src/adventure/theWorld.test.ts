import { describe, expect, it } from 'vitest';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import { step } from '../game/step';
import { input } from '../game/testUtils';
import { clearLine } from '../game/walls';
import { ENEMY_KINDS, isBossKind, ITEM_KINDS } from './room';
import { createAdventure } from './adventure';
import { theWorld, worldMistakes } from './theWorld';
import { roomAt } from './world';

it('the rooms in the world folder have no mistakes', () => {
  expect(worldMistakes()).toEqual([]);
  expect(theWorld()!.rooms.length).toBeGreaterThan(0);
  for (const room of theWorld()!.rooms) expect(room.w * room.h).toBeGreaterThanOrEqual(SCREEN_WIDTH * SCREEN_HEIGHT);
});

const world = theWorld()!;
const room = (id: string) => world.rooms.findIndex((r) => r.id === id);
/** The rooms players can get to from the start without going through these. */
const without = (...ids: string[]) => {
  // Not through the garden: a hedge without a gap parts its lower half, by the hall, from its upper one.
  const avoid = new Set([...ids, 'garden'].map(room));
  const seen = new Set([world.rooms.indexOf(roomAt(world, world.start)!)]);
  for (const r of seen) {
    for (const t of world.teleports) {
      const to = world.teleports.find((o) => o.key === t.to);
      const next = to ? world.rooms.indexOf(roomAt(world, to)!) : r;
      if (roomAt(world, t) === world.rooms[r] && !avoid.has(next)) seen.add(next);
    }
  }
  return seen;
};
const coinsIn = (ids: string[]) =>
  world.enemies.filter((e) => ids.includes(world.rooms[e.room]!.id) && !isBossKind(e.kind)).reduce((n, e) => n + (e.kind === 'chaser' ? 5 : 10) * e.hits, 0);

// Only for the world that comes with the game: someone may well make their own.
describe.skipIf(['guardroom', 'cellar', 'barracks', 'crossroads', 'gatehouse', 'observatory', 'foundry'].some((id) => room(id) < 0))('the sample world', () => {
  it('has every kind of item and enemy, 3 fight rooms, 2 shops, both kinds of door and a cracked wall', () => {
    expect(ITEM_KINDS.filter((k) => !world.items.some((i) => i.kind === k))).toEqual([]);
    expect(ENEMY_KINDS.filter((k) => !world.enemies.some((e) => e.kind === k))).toEqual([]);
    expect(world.rooms.filter((r) => r.waves > 0)).toHaveLength(3);
    expect(world.shops).toHaveLength(2);
    expect([world.gates.some((g) => g.key), world.gates.some((g) => g.opens === 'cleared'), world.gates.some((g) => !g.key && g.opens !== 'cleared')]).toEqual([true, true, true]);
  });

  it('leads to each boss only through 2 fight rooms and past both shops, and to the other boss without the first', () => {
    for (const boss of ['observatory', 'foundry']) {
      const other = boss === 'foundry' ? 'observatory' : 'foundry';
      expect(without(other).has(room(boss))).toBe(true);
      for (const id of ['guardroom', 'cellar', 'barracks', 'crossroads']) expect(without(id).has(room(boss)), `${boss} without ${id}`).toBe(false);
    }
    const shops = world.shops.map((p) => roomAt(world, p)!.id);
    expect(shops).toEqual(['cellar', 'crossroads']);
  });

  it('has a key of each boss between the start and the exit', () => {
    for (const [id, key] of [['observatory', 'Sun key'], ['foundry', 'Storm key']] as const) {
      const keys = world.items.filter((i) => i.name === key);
      expect(keys.map((k) => [roomAt(world, k)!.id, k.guard !== null])).toEqual([[id, true]]);
      expect(world.gates.some((g) => g.key === key)).toBe(true);
    }
    expect(world.items.filter((i) => i.kind === 'heavy-rounds').map((i) => roomAt(world, i)!.id).sort()).toEqual(['foundry', 'observatory']);
  });

  it.each(world.rooms.flatMap((r) => (r.waves > 0 ? [r.id] : [])))('every wave of the %s comes to the player and can be defeated', (id) => {
    const s = createAdventure(1);
    const [index, r] = [room(id), world.rooms[room(id)]!];
    const m = s.players[0]!;
    const pad = world.teleports.find((t) => t.key === `${id}/T1`)!;
    Object.assign(m, { x: pad.x, y: pad.y, arrivedOn: pad.key });
    for (let t = 0; t < 180 * 60 && !s.beaten.includes(index); t++) {
      // Chasers run into the player; shooters only have to come into sight.
      m.lives = 9;
      if (t % 10 === 0) s.shooters = s.shooters.filter((e) => !clearLine(r.walls, m, e) || Math.hypot(e.x - m.x, e.y - m.y) > 600);
      step(s, input());
    }
    expect(s.beaten).toEqual([index]);
  });

  it('has enough coins: 100 before the first shop, and 540 for all levels before the second', () => {
    expect(coinsIn(['hall', 'guardroom'])).toBeGreaterThanOrEqual(100);
    expect(coinsIn(['hall', 'garden', 'guardroom', 'cellar', 'barracks'])).toBeGreaterThanOrEqual(540);
  });
});
