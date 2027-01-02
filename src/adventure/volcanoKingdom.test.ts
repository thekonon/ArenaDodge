/** The sample world's volcano kingdom, portal yard and early vaults. */
import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, PLAYER_SPEED } from '../game/constants';
import { step } from '../game/step';
import { input } from '../game/testUtils';
import type { GameState, Member, Vec } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { createAdventure, exitThere } from './adventure';
import { isClosed } from './arena';
import { blocksOf } from './blocks';
import { openAtFirst } from './puzzles';
import { DIFFICULTIES } from './difficulty';
import { groundAt } from './ground';
import { enoughFor, leftAfter, RECIPES, stockOf } from './recipes';
import { theWorld } from './theWorld';
import { roomAt, roomWallsWith } from './world';

const world = theWorld()!;
const room = (id: string) => world.rooms.findIndex((r) => r.id === id);
const idAt = (p: Vec) => roomAt(world, p)?.id;
const pad = (key: string) => world.teleports.find((t) => t.key === key)!;
const letter = (id: string) => world.items.find((i) => i.kind === 'letter' && idAt(i) === id)!.text;
const enemiesIn = (id: string) => world.enemies.filter((e) => world.rooms[e.room]!.id === id);
const LEVELS = ['lava-1', 'lava-2', 'lava-3', 'lava-4'];
const KINGDOMS = ['laser', 'blast', 'grass'];
const ARENAS = [...KINGDOMS.map((k) => `${k}-arena`), 'throne', 'ice-arena', 'lava-arena'];
const VAULTS = KINGDOMS.flatMap((k) => [1, 2, 3].map((n) => `${k}-${n}`));

/** How far every place of a room is from the nearest of some, on a grid of 20 in 8 directions, where a player may walk. */
function distances(id: string, opened: number[], from: (p: Vec) => boolean, walkable: (p: Vec) => boolean): Map<string, { p: Vec; far: number }> {
  const r = world.rooms[room(id)]!;
  const walls = roomWallsWith(world, room(id), opened);
  const places = new Map<string, { p: Vec; far: number }>();
  for (let x = 20; x < r.w; x += 20) for (let y = 20; y < r.h; y += 20) {
    const p = { x: r.x + x, y: r.y + y };
    if (walls.every((w) => distanceToRect(p, w) >= PLAYER_RADIUS) && walkable(p)) places.set(`${x},${y}`, { p, far: from(p) ? 0 : Infinity });
  }
  const todo = [...places].filter(([, v]) => v.far === 0).map(([k]) => k);
  for (const key of todo) {
    const here = places.get(key)!;
    const [x, y] = key.split(',').map(Number) as [number, number];
    for (const dx of [-20, 0, 20]) for (const dy of [-20, 0, 20]) {
      const next = `${x + dx},${y + dy}`;
      const there = places.get(next);
      const far = here.far + Math.hypot(dx, dy);
      if (!there || there.far <= far + 1e-6) continue;
      there.far = far;
      todo.push(next);
    }
  }
  return places;
}

describe.skipIf([...LEVELS, ...ARENAS, ...VAULTS, 'start'].some((id) => room(id) < 0))('the sample world', () => {
  describe('the volcano kingdom', () => {
    const weakened = (s: GameState) => ({ ...s, bosses: s.bosses.map((b) => ({ ...b, weakened: true })) });

    it('is 4 hot rooms in a row, with fights in the second and fourth, and a shop, a craftsman and a heart in the third', () => {
      const way = [...LEVELS, 'lava-arena'];
      for (const [i, id] of way.entries()) {
        expect(world.rooms[room(id)]).toMatchObject({ hot: true, theme: 'lava', waves: [0, 3, 0, 4, 0][i] });
        // The only ways in on foot are from the room before and the one behind.
        const ins = world.teleports.filter((t) => t.portal === undefined && t.to?.startsWith(`${id}/`)).map(idAt);
        expect([id, ins.sort()]).toEqual([id, [way[i - 1] ?? 'ice-arena', way[i + 1]].filter(Boolean).sort()]);
      }
      expect([world.shops, world.craftsmen].map((list) => list.filter((p) => LEVELS.includes(idAt(p)!)).map(idAt))).toEqual([['lava-3'], ['lava-3']]);
      expect(world.items.filter((i) => i.kind === 'heart' && idAt(i)!.startsWith('lava')).map(idAt).sort()).toEqual(['lava-1', 'lava-3', 'lava-arena']);
    });

    it('begins with water in sight, nobody near, and a letter about heat', () => {
      const from = pad('lava-1/T1');
      const water = world.ground.filter((g) => g.kind === 'water' && idAt(g) === 'lava-1').map((g) => ({ x: g.x + g.w / 2, y: g.y + g.h / 2 }));
      expect(water.some((p) => Math.abs(p.x - from.x) < 480 && Math.abs(p.y - from.y) < 320 && clearLine(world.rooms[room('lava-1')]!.walls, from, p))).toBe(true);
      expect(enemiesIn('lava-1').every((e) => Math.hypot(e.x - from.x, e.y - from.y) > 480)).toBe(true);
      expect(letter('lava-1')).toMatch(/how hot you are.*lose a life.*Water cools/);
    });

    it('explains each enemy and volcanoes where they first appear', () => {
      for (const [kind, first, word] of [['hound', 'lava-1', 'Fire hounds'], ['spitter', 'lava-2', 'Fire spitters'], ['golem', 'lava-3', 'Magma golems']] as const) {
        expect(LEVELS.filter((id) => enemiesIn(id).some((e) => e.kind === kind))[0]).toBe(first);
        expect(letter(first)).toContain(word);
        expect(enemiesIn('lava-4').some((e) => e.kind === kind)).toBe(true);
        expect(world.enemies.filter((e) => e.kind === kind).every((e) => e.hits >= 100)).toBe(true);
      }
      expect([...new Set(world.volcanoes.map((v) => world.rooms[v.room]!.id))]).toEqual(['lava-3', 'lava-4']);
      expect(letter('lava-3')).toContain('Volcanoes');
    });

    it.each([...LEVELS, 'lava-arena'])('from everywhere in %s, water is within 900 units without crossing lava, also once more has melted', (id) => {
      const s = createAdventure(1);
      for (const view of id === 'lava-arena' ? [s, weakened(s)] : [s]) {
        const far = distances(id, [], (p) => groundAt(view, p) === 'water', (p) => groundAt(view, p) !== 'lava');
        const most = Math.max(...[...far.values()].map((v) => v.far));
        expect(most).toBeLessThan(900);
        // Without buffs on Hard, in an arena that isn't awake.
        expect((most / PLAYER_SPEED) * 60 * (100 / DIFFICULTIES.hard.heatTicks)).toBeLessThan(15);
      }
    });

    it('nobody arrives on lava or next to an enemy', () => {
      const s = weakened(createAdventure(1));
      for (const t of world.teleports.filter((p) => world.rooms[room(idAt(p)!)]!.hot)) {
        for (let a = 0; a < 360; a += 15) expect([t.key, groundAt(s, { x: t.x + 60 * Math.cos(a), y: t.y + 60 * Math.sin(a) })]).toEqual([t.key, null]);
        expect([t.key, enemiesIn(idAt(t)!).every((e) => Math.hypot(e.x - t.x, e.y - t.y) >= 200)]).toEqual([t.key, true]);
      }
    });

    it('who dies in the Caldera continues in the Ember Pass', () => {
      const s = createAdventure(1);
      const m = s.players[0]!;
      Object.assign(m, pad('ice-arena/T2'), { arrivedOn: null });
      s.beaten = [room('ice-arena')];
      s.bosses = s.bosses.filter((b) => idAt(b) !== 'ice-arena');
      step(s, input());
      expect(idAt(m)).toBe('lava-1');
      Object.assign(m, { ...pad('lava-4/T1'), out: true, lives: 0, outTick: 0 });
      for (let t = 0; t < 40 && (s.phase as string) !== 'lost'; t++) step(s, input());
      for (let t = 0; t < 40; t++) step(s, input({ action: t === 35 }));
      expect([s.phase, idAt(m), m.heat < 5]).toEqual(['playing', 'lava-1', true]);
    });
  });

  it("the Volcano's Heart has cover, a pool near each corner and a heart near the way in; at half the king's health the edges melt and six come; the exit appears when he is defeated", () => {
    const r = world.rooms[room('lava-arena')]!;
    expect(r.walls.length).toBeGreaterThanOrEqual(4);
    const pools = world.ground.filter((g) => idAt(g) === 'lava-arena' && g.kind === 'water');
    expect(pools.map((g) => `${g.x - r.x < 960 ? 'left' : 'right'} ${g.y < 640 ? 'top' : 'bottom'}`).sort()).toEqual(['left bottom', 'left top', 'right bottom', 'right top']);
    const heart = world.items.find((i) => idAt(i) === 'lava-arena' && i.kind === 'heart')!;
    expect(Math.hypot(heart.x - pad('lava-arena/T1').x, heart.y - pad('lava-arena/T1').y)).toBeLessThan(300);

    const s = createAdventure(1);
    const m = s.players[0]!;
    Object.assign(m, { x: r.x + 300, y: 640, arrivedOn: null, invulnerableTicks: 1e6 });
    step(s, input());
    const king = s.bosses.find((b) => world.enemies[b.id!]!.kind === 'volcano-king')!;
    const edges = [{ x: r.x + 960, y: 60 }, { x: r.x + 1300, y: 1220 }, { x: r.x + 1850, y: 640 }];
    expect([king.maxHp, edges.map((p) => groundAt(s, p)), isClosed(s, pad('lava-arena/T1')), exitThere(s)]).toEqual([25000, [null, null, null], true, false]);
    king.hp = king.maxHp / 2;
    for (let t = 0; t < 62; t++) step(s, input());
    expect(edges.map((p) => groundAt(s, p))).toEqual(['lava', 'lava', 'lava']);
    expect(s.shooters.filter((e) => idAt(e) === 'lava-arena').map((e) => e.kind).sort()).toEqual(['golem', 'golem', 'hound', 'hound', 'hound', 'hound']);
    king.hp = 1;
    s.bullets = [{ x: king.x + 48, y: king.y, vx: -600, vy: 0, damage: 1, owner: 1 }, { x: king.x - 48, y: king.y, vx: 600, vy: 0, damage: 1, owner: 1 }];
    step(s, input());
    expect([exitThere(s), isClosed(s, pad('lava-arena/T1')), s.phase]).toEqual([true, false, 'playing']);
    Object.assign(m, { x: world.exit.x, y: world.exit.y });
    for (let t = 0; t < 5; t++) step(s, input());
    expect(s.phase).not.toBe('playing');
  });

  it('the Ice Throne names the way into the volcano', () => {
    expect(letter('ice-arena')).toContain('Volcano Kingdom');
  });

  describe('the portal yard', () => {
    it('has the craftsman and a portal to each of the six arenas, named in a letter in their order, and one back', () => {
      const middle = world.rooms[room('start')]!.x + 960;
      const portals = world.teleports.filter((t) => t.portal !== undefined && idAt(t) === 'start');
      expect(portals.map((t) => world.rooms[t.portal!]!.id).sort()).toEqual([...ARENAS].sort());
      expect([...portals, world.craftsmen.find((p) => idAt(p) === 'start')!].every((p) => p.x > middle)).toBe(true);
      for (const t of portals) {
        expect(pad(t.to!).to).toBe(t.key);
        const title = world.rooms[t.portal!]!.title;
        expect(letter('start')).toContain(title);
      }
      const inOrder = [...portals].sort((a, b) => a.y - b.y || a.x - b.x).map((t) => letter('start').indexOf(world.rooms[t.portal!]!.title));
      expect(inOrder).toEqual([...inOrder].sort((a, b) => a - b));
    });

    it('takes a group straight back to a boss they have met, and after the fight to the yard', () => {
      const s = createAdventure(1);
      const m = s.players[0]!;
      const yard = world.teleports.find((t) => t.to === 'ice-arena/yard')!;
      const take = (t: Vec) => { Object.assign(m, { x: t.x, y: t.y, arrivedOn: null, invulnerableTicks: 100 }); step(s, input()); };
      take(yard);
      expect(idAt(m)).toBe('start');
      s.beaten = [room('ice-4')];
      take(pad('ice-4/T2'));
      expect(idAt(m)).toBe('ice-arena');
      Object.assign(m, { ...world.start, arrivedOn: null });
      step(s, input());
      take(yard);
      expect([idAt(m), isClosed(s, pad('ice-arena/yard'))]).toEqual(['ice-arena', true]);
      s.bosses = s.bosses.filter((b) => idAt(b) !== 'ice-arena');
      s.beaten = [...s.beaten, room('ice-arena')];
      take(pad('ice-arena/yard'));
      expect(idAt(m)).toBe('start');
    });
  });

  describe('the early vaults', () => {
    const materialIn = (id: string) => world.items.filter((i) => NEEDS.includes(i.kind) && idAt(i) === id);
    const NEEDS = ['steel', 'crystal', 'feather'];

    it('are one in each of levels 1, 2 and 3: steel, a crystal and a feather, and nobody needs them to get on', () => {
      for (const id of VAULTS) {
        expect([id, materialIn(id).map((i) => i.kind)]).toEqual([id, [NEEDS[Number(id.slice(-1)) - 1]]]);
        // Everything else of the room can be had without it: where a door needs a key or a clear room, that is another matter.
        const puzzles = world.puzzles.filter((p) => p.room === room(id)).flatMap((p) => p.doors);
        const levers = world.levers.filter((l) => l.room === room(id)).flatMap((l) => l.gates);
        const shut = new Set([...puzzles, ...levers]);
        expect([id, shut.size > 0]).toEqual([id, true]);
        const others = world.gates.flatMap((_, i) => (shut.has(i) ? [] : [i]));
        const from = pad(`${id}/T1`);
        const reached = (open: number[]) => {
          const seen = distances(id, open, (p) => Math.hypot(p.x - from.x, p.y - from.y) < 20, () => true);
          return (p: Vec) => [...seen.values()].some((v) => v.far < Infinity && Math.hypot(v.p.x - p.x, v.p.y - p.y) < 30);
        };
        const closed = reached([...others, ...openAtFirst()]);
        const [material] = materialIn(id);
        expect([id, closed(material!), closed(pad(`${id}/T2`))]).toEqual([id, false, true]);
        expect(world.items.filter((i) => idAt(i) === id && i !== material).every(closed)).toBe(true);
      }
    });

    /** Puts a player alone into the room with nobody else, as after a fight. */
    const visit = (s: GameState, id: string): Member => {
      const m = s.players[0]!;
      s.enemies = s.enemies.filter((e) => idAt(e) !== id);
      s.shooters = s.shooters.filter((e) => idAt(e) !== id);
      if (world.rooms[room(id)]!.waves > 0) s.beaten = [...s.beaten, room(id)];
      Object.assign(m, pad(`${id}/T1`), { arrivedOn: pad(`${id}/T1`).key, invulnerableTicks: 1e6 });
      step(s, input());
      return m;
    };
    const stepOn = (s: GameState, m: Member, p: Vec) => {
      Object.assign(m, { x: p.x - 60, y: p.y });
      for (let t = 0; t < 30 && Math.hypot(m.x - p.x, m.y - p.y) > 5; t++) step(s, input({ right: true }));
      Object.assign(m, { x: p.x - 60, y: p.y });
      step(s, input());
    };
    const solve = (s: GameState, id: string) => {
      const m = visit(s, id);
      world.puzzles.forEach((puzzle, i) => {
        if (puzzle.room !== room(id)) return;
        for (const plate of puzzle.plates) stepOn(s, m, plate);
        for (const target of puzzle.targets) {
          s.bullets = [{ x: target.x - 40, y: target.y, vx: 600, vy: 0, damage: 1, owner: 1 }];
          for (let t = 0; t < 8; t++) step(s, input());
        }
        puzzle.spots.forEach((spot, n) => {
          // First sideways, then up or down.
          const at = () => blocksOf(s, i)[n]!;
          for (const [axis, key] of [['x', 'right'], ['y', at().y > spot.y ? 'up' : 'down']] as const) {
            if (at()[axis] === spot[axis]) continue;
            const back = axis === 'x' ? { x: at().x - 15, y: at().y + 20 } : { x: at().x + 20, y: at().y + (key === 'up' ? 55 : -15) };
            Object.assign(m, back);
            for (let t = 0; t < 600 && at()[axis] !== spot[axis]; t++) step(s, input({ [key]: true }));
            for (let t = 0; t < 20; t++) step(s, input());
          }
        });
      });
      const levers = world.levers.filter((l) => l.room === room(id));
      if (levers.length > 0) {
        // The first lever opens the front and shuts the back; the one between lets the player on.
        stepOn(s, m, levers[0]!);
        expect(s.opened).toContain(levers[0]!.gates[0]);
      }
      for (let t = 0; t < 5; t++) step(s, input());
      const shut = world.puzzles.filter((p) => p.room === room(id)).flatMap((p) => p.doors);
      expect([id, shut.every((g) => s.opened.includes(g))]).toEqual([id, true]);
      const [material] = materialIn(id);
      if (levers.length === 0) {
        const reach = distances(id, s.opened, (p) => Math.hypot(p.x - pad(`${id}/T1`).x, p.y - pad(`${id}/T1`).y) < 20, () => true);
        expect([...reach.values()].some((v) => v.far < Infinity && Math.hypot(v.p.x - material!.x, v.p.y - material!.y) < 30)).toBe(true);
      }
      Object.assign(m, { x: material!.x, y: material!.y });
      step(s, input());
    };
    it.each(KINGDOMS)('those of the %s kingdom, solved as their letters say, give enough for one of several items', (kingdom) => {
      const s = createAdventure(1);
      for (const n of [1, 2, 3]) solve(s, `${kingdom}-${n}`);
      const { stock } = s;
      expect(stock).toEqual({ steel: 1, crystal: 1, feather: 1, hide: 0, iron: 0, gem: 0 });
      expect(RECIPES.filter((r) => enoughFor(stock, r.needs)).length).toBeGreaterThan(1);
    });

    it.each(KINGDOMS)('without those of the %s kingdom, all eight items can still be made', (kingdom) => {
      const stock = stockOf(world.items.filter((i) => !idAt(i)!.startsWith(kingdom)));
      expect(Object.values(leftAfter(stock, RECIPES.map((r) => r.kind))).every((n) => n >= 0)).toBe(true);
      expect(RECIPES).toHaveLength(8);
      expect(stockOf(world.items)).toEqual({ steel: 9, crystal: 8, feather: 8, hide: 6, iron: 6, gem: 6 });
    });
  });
});
