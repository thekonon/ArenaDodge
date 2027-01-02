import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input } from '../game/testUtils';
import { type GameState, type Vec } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { createAdventure, exitThere } from './adventure';
import { isClosed } from './arena';
import { countOf } from './carried';
import { itemsOnGround, missingKey } from './items';
import { groundAt } from './ground';
import { openAtFirst } from './puzzles';
import { stockOf } from './recipes';
import { ENEMY_KINDS, GROUND_KINDS, isBossKind, isMaterial, ITEM_KINDS } from './room';
import { coinsOf } from './shop';
import { theWorld, worldMistakes } from './theWorld';
import { roomAt, roomWallsWith } from './world';

it('the rooms in the world folder have no mistakes', () => {
  expect(worldMistakes()).toEqual([]);
  expect(theWorld()!.rooms.length).toBeGreaterThan(0);
  for (const room of theWorld()!.rooms) expect(room.w * room.h).toBeGreaterThanOrEqual(SCREEN_WIDTH * SCREEN_HEIGHT);
});

const world = theWorld()!;
const room = (id: string) => world.rooms.findIndex((r) => r.id === id);
const idAt = (p: Vec) => roomAt(world, p)!.id;
const letter = (id: string) => world.items.find((i) => i.kind === 'letter' && idAt(i) === id)?.text ?? '';
const pad = (key: string) => world.teleports.find((t) => t.key === key)!;
/** The rooms players can get to from the start on foot, without portals, and without going through these. (Inside of a room, everything can be reached: the check sees to that.) */
const without = (...ids: string[]) => {
  const avoid = new Set(ids);
  const seen = new Set([idAt(world.start)]);
  for (const id of seen) {
    for (const t of world.teleports) {
      const to = world.teleports.find((o) => o.key === t.to);
      if (idAt(t) === id && to && t.portal === undefined && !avoid.has(idAt(to))) seen.add(idAt(to));
    }
  }
  return seen;
};

/** Each kingdom: its own enemy, its boss, its key, and the part of level 3 that players come through before the shop. */
const KINGDOMS = [
  { name: 'laser', foe: 'sentry', boss: 'laser-boss', key: 'Laser key', before: (p: Vec) => p.y < 640 },
  { name: 'blast', foe: 'bomber', boss: 'wave-boss', key: 'Blast key', before: (p: Vec) => p.x > 960 },
  { name: 'grass', foe: 'runner', boss: 'charge-boss', key: 'Grass key', before: (p: Vec) => p.x < 460 },
] as const;
const levels = (name: string) => [1, 2, 3, 4].map((n) => `${name}-${n}`);
const FORT = [1, 2, 3, 4, 5, 6].map((n) => `fort-${n}`);
const OWN = [...FORT, 'workshop', 'start', 'training', 'ice-trial', 'crossroads', 'throne', ...KINGDOMS.flatMap(({ name }) => [...levels(name), `${name}-arena`]), ...levels('ice'), 'ice-arena', ...levels('lava'), 'lava-arena'];

// Only for the world that comes with the game: someone may well make their own.
describe.skipIf(OWN.some((id) => room(id) < 0))('the sample world', () => {
  const enemiesIn = (id: string) => world.enemies.filter((e) => world.rooms[e.room]!.id === id);
  const coins = (list: typeof world.enemies) => list.reduce((n, e) => n + coinsOf(e), 0);

  it('each of the five arenas before the last is a checkpoint: three lead to the crossroads, one to the frozen kingdom, one to the volcano', () => {
    for (const [id, to] of [['laser-arena', 'crossroads/T2'], ['blast-arena', 'crossroads/T3'], ['grass-arena', 'crossroads/T4'], ['throne', 'ice-1/T1'], ['ice-arena', 'lava-1/T1']] as const) {
      const s = createAdventure(1);
      s.beaten = [room(id)];
      const m = s.players[0]!;
      Object.assign(m, { ...pad('laser-1/T1'), out: true, lives: 0, outTick: 0 });
      for (let t = 0; t < 40 && (s.phase as string) !== 'lost'; t++) step(s, input());
      for (let t = 0; t < 40; t++) step(s, input({ action: t === 35 }));
      expect([id, s.phase, s.continues, idAt(m), Math.round(m.x - pad(to).x), m.lives]).toEqual([id, 'playing', 1, to.split('/')[0], 0, 2]);
    }
  });

  it.each([['laser-arena', 'laser-4/T2', 'start/laser'], ['blast-arena', 'blast-4/T2', 'start/blast'], ['grass-arena', 'grass-4/T2', 'start/grass'], ['throne', 'workshop/T2', 'start/throne'], ['ice-arena', 'ice-4/T2', 'start/ice'], ['lava-arena', 'lava-4/T2', 'start/lava']])(
    'who dies in %s continues before it, on %s, and can go in again, whether they came on foot or through the yard', (id, before, portal) => {
      for (const way of [before, portal]) {
        const s = createAdventure(1);
        // All fights on the way are won, and the portal is open.
        s.beaten = world.rooms.flatMap((r, i) => (r.waves > 0 ? [i] : []));
        s.explored[room(id)] = '1'.repeat(s.explored[room(id)]?.length ?? 9);
        const m = s.players[0]!;
        Object.assign(m, pad(way), { arrivedOn: null });
        step(s, input());
        expect([way, idAt(m)]).toEqual([way, id]);
        Object.assign(m, { out: true, lives: 0, outTick: 0 });
        for (let t = 0; t < 40 && (s.phase as string) !== 'lost'; t++) step(s, input());
        for (let t = 0; t < 40; t++) step(s, input({ action: t === 35 }));
        expect([s.phase, m.arrivedOn, m.x, m.y, m.lives]).toEqual(['playing', before, pad(before).x, pad(before).y, 2]);
        Object.assign(m, { x: m.x, y: m.y + (m.y > 200 ? -80 : 80) });
        step(s, input());
        Object.assign(m, pad(before));
        step(s, input());
        expect(idAt(m)).toBe(id);
      }
    });

  it('has 37 rooms, and every kind of item, enemy, ground, door and cracked wall', () => {
    expect(world.rooms.map((r) => r.id).sort()).toEqual([...OWN].sort());
    expect(ITEM_KINDS.filter((k) => !world.items.some((i) => i.kind === k))).toEqual([]);
    expect(GROUND_KINDS.filter((k) => !world.ground.some((g) => g.kind === k))).toEqual([]);
    expect(ENEMY_KINDS.filter((k) => !world.enemies.some((e) => e.kind === k))).toEqual([]);
    expect([world.gates.some((g) => g.key), world.gates.some((g) => g.opens === 'cleared'), world.gates.some((g) => !g.key && g.opens !== 'cleared')]).toEqual([true, true, true]);
  });

  it('starts in a room of two screens without enemies, whose signs name every control', () => {
    expect(world.rooms[room('start')]).toMatchObject({ w: 2 * SCREEN_WIDTH, h: SCREEN_HEIGHT });
    expect(idAt(world.start)).toBe('start');
    // So far left that the screen shows exactly the first half, where all these signs are.
    expect(world.start.x - world.rooms[room('start')]!.x).toBeLessThanOrEqual(SCREEN_WIDTH / 2);
    expect(enemiesIn('start')).toEqual([]);
    const text = world.signs.filter((p) => idAt(p) === 'start' && p.x + p.w / 2 <= world.rooms[room('start')]!.x + SCREEN_WIDTH).map((p) => p.text).join(' ');
    for (const control of ['move', 'aim', 'shoot', 'bag', 'map', 'shop', 'menu', 'dynamite', 'turret', 'blast']) expect(text).toContain(`{${control}}`);
    expect(world.teleports.filter((t) => idAt(t) === 'start' && t.portal === undefined).map((t) => t.to).sort()).toEqual(['crossroads/T1', 'training/T1']);
    expect([pad('crossroads/T1').to, pad('training/T1').to]).toEqual(['start/T1', 'start/T2']);
  });

  it('has a combat guide that nobody needs, for practice, with chasers of all colours and shooters', () => {
    expect(world.rooms.filter((r) => r.practice).map((r) => r.id).sort()).toEqual(['ice-trial', 'training']);
    expect(without('training').size).toBe(35);
    const kinds = enemiesIn('training').map((e) => `${e.kind} ${e.hits}`);
    expect(kinds).toEqual(expect.arrayContaining(['chaser 1', 'chaser 2', 'chaser 3', 'chaser 4', 'shooter 1']));
    // One after another: red chasers first, shooters last.
    const [red, strong, shooters] = [(e: { kind: string; hits: number }) => e.kind === 'chaser' && e.hits === 1, (e: { kind: string; hits: number }) => e.hits > 1 && e.kind === 'chaser', (e: { kind: string }) => e.kind === 'shooter'].map((f) => enemiesIn('training').filter(f).map((e) => e.x));
    expect(Math.max(...red!)).toBeLessThan(Math.min(...strong!));
    expect(Math.max(...strong!)).toBeLessThan(Math.min(...shooters!));
  });

  it('has an Ice Trial behind the combat guide, where hits cost nothing and every ground can be tried one after another', () => {
    const trial = world.rooms[room('ice-trial')]!;
    expect(trial).toMatchObject({ w: 3 * SCREEN_WIDTH, h: SCREEN_HEIGHT, theme: 'frost', practice: true });
    expect(pad('training/T3').to).toBe('ice-trial/T1');
    expect([pad('ice-trial/T1').to, pad('ice-trial/T2').to]).toEqual(['training/T3', 'training/T3']);
    expect(world.signs.some((p) => idAt(p) === 'training' && p.text.includes('Ice Trial'))).toBe(true);
    for (const word of ['DEEP SNOW', 'SLIDING ICE', 'BREAKING ICE']) expect(world.signs.some((p) => idAt(p) === 'ice-trial' && p.text === word)).toBe(true);
    expect(new Set(enemiesIn('ice-trial').map((e) => e.kind))).toEqual(new Set(['chaser']));
    expect(new Set(enemiesIn('ice-trial').map((e) => groundAt({ frost: [], bosses: [] }, e)))).toEqual(new Set(['snow', 'ice', 'thin-ice']));
    // Walking to the right, past the chasers: over all three, and no life is lost.
    const s = createAdventure(1);
    const m = s.players[0]!;
    Object.assign(m, pad('ice-trial/T1'), { arrivedOn: 'ice-trial/T1' });
    const walked: string[] = [];
    for (let t = 0; t < 1800 && idAt(m) === 'ice-trial'; t++) {
      // Down at first, below the wall with the signs.
      step(s, input({ right: true, down: t < 40, up: m.x - trial.x > 2600 && m.y > 322 }));
      const g = groundAt(s, m);
      if (g && walked.at(-1) !== g) walked.push(g);
    }
    expect(walked.slice(0, 3)).toEqual(['snow', 'ice', 'thin-ice']);
    expect(m.sparedTick).not.toBeNull();
    expect([m.lives, idAt(m)]).toEqual([2, 'training']);
  });

  it('has two weapons for every class where nobody can miss them, gear for each slot, and the Google blaster behind the Frost King', () => {
    const places = (kind: string) => world.items.filter((i) => i.kind === kind).map(idAt);
    const weapons = { shotgun: 0, 'storm-staff': 0, sword: 0 };
    for (const kind of Object.keys(weapons)) expect(places(kind).sort(), kind).toEqual(['blast-3', 'grass-3', 'laser-3']);
    for (const kind of ['sniper-rifle', 'fire-staff', 'spear']) expect(places(kind), kind).toEqual(['workshop']);
    expect(['leather-boots', 'leather-cap', 'shoulder-pads', 'leather-vest'].map(places)).toEqual([['start'], ['laser-2'], ['blast-2'], ['grass-2']]);
    expect(places('google-blaster')).toEqual(['ice-arena']);
    expect(world.items.find((i) => i.kind === 'google-blaster')!.guard).not.toBeNull();
    const signs = world.signs.filter((p) => idAt(p) === 'start').map((p) => p.text).join(' ');
    for (const control of ['upgrade', 'swap']) expect(signs).toContain(`{${control}}`);
  });

  it('has a crossroads without enemies, with a shop, and all three kingdoms open from the start', () => {
    expect(enemiesIn('crossroads')).toEqual([]);
    expect(world.shops.map(idAt).sort()).toEqual(['blast-3', 'crossroads', 'grass-3', 'ice-3', 'laser-3', 'lava-3', 'workshop']);
    for (const { name } of KINGDOMS) {
      const others = KINGDOMS.filter((k) => k.name !== name).map((k) => `${k.name}-1`);
      expect(without(...others).has(`${name}-arena`)).toBe(true);
    }
  });

  it.each(KINGDOMS)('leads to the boss of the $name kingdom only through its 4 levels', ({ name, foe, boss, key }) => {
    for (const id of levels(name)) expect(without(id).has(`${name}-arena`), id).toBe(false);
    expect(levels(name).map((id) => world.rooms[room(id)]!.waves)).toEqual([0, 2, 0, 3]);
    for (const id of [...levels(name), `${name}-arena`]) expect(world.rooms[room(id)]!.theme).toBe(name);
    expect(enemiesIn(`${name}-arena`).find((e) => isBossKind(e.kind))).toMatchObject({ kind: boss, hits: 1000 });
    expect(pad(`${name}-arena/T2`).to).toMatch(/^crossroads/);
    expect(world.items.filter((i) => i.name === key).map((i) => [idAt(i), i.guard !== null])).toEqual([[`${name}-arena`, true]]);
    expect(world.items.filter((i) => i.kind === 'heavy-rounds' && idAt(i) === `${name}-arena`)).toHaveLength(1);
    expect(world.items.some((i) => i.kind === 'heart' && !i.guard && idAt(i).startsWith(name))).toBe(true);
    // Its own enemy from level 1 on, with a letter about it; nowhere in the other kingdoms. All of them are in the fortress behind them, and runners in the volcano.
    for (const id of levels(name)) expect(enemiesIn(id).some((e) => e.kind === foe), id).toBe(true);
    expect(world.enemies.filter((e) => e.kind === foe && !FORT.includes(world.rooms[e.room]!.id) && !world.rooms[e.room]!.hot).every((e) => world.rooms[e.room]!.id.startsWith(name))).toBe(true);
    expect(letter(`${name}-1`).toLowerCase().startsWith(foe === 'sentry' ? 'sentries' : foe)).toBe(true);
  });

  // Medium and Hard leave exactly half, so at least 150.
  it.each(KINGDOMS)('has at least 300 coins on the way to the shop of the $name kingdom', ({ name, before }) => {
    const third = enemiesIn(`${name}-3`).filter((e) => before({ x: e.x - world.rooms[e.room]!.x, y: e.y }));
    const shop = world.shops.find((p) => idAt(p) === `${name}-3`)!;
    expect(before({ x: shop.x - roomAt(world, shop)!.x, y: shop.y })).toBe(false);
    expect(coins([...enemiesIn(`${name}-1`), ...enemiesIn(`${name}-2`), ...third])).toBeGreaterThanOrEqual(300);
  });

  it('pays for everything in the shops with any two kingdoms', () => {
    const sums = KINGDOMS.map(({ name }) => coins(world.enemies.filter((e) => world.rooms[e.room]!.id.startsWith(name))));
    expect(sums.sort((a, b) => a - b).slice(0, 2).reduce((a, b) => a + b)).toBeGreaterThanOrEqual(540);
  });

  it('has the Volcano King in the room with the exit, the Frost King in the Ice Throne and the main boss in the Throne Room, all with a way back', () => {
    expect(idAt(world.exit)).toBe('lava-arena');
    expect(enemiesIn('lava-arena').find((e) => isBossKind(e.kind))).toMatchObject({ kind: 'volcano-king', hits: 25000 });
    expect(pad('lava-arena/T1').to).toBe('lava-4/T2');
    expect(enemiesIn('ice-arena').find((e) => isBossKind(e.kind))).toMatchObject({ kind: 'frost-king', hits: 20000 });
    expect(pad('ice-arena/T1').to).toBe('ice-4/T2');
    expect(enemiesIn('throne').find((e) => isBossKind(e.kind))).toMatchObject({ kind: 'main-boss', hits: 20000 });
    expect(pad('throne/T1').to).toBe('workshop/T2');
  });

  describe('the weapon cells and the way to the main boss', () => {
    const CELLS = [['Laser key', 'laser-bot', 720], ['Blast key', 'blast-wave', 900], ['Grass key', 'ring-cannon', 1080]] as const;
    const keyNumber = (name: string) => world.items.findIndex((i) => i.name === name);
    const at = (x: number, y: number) => ({ x: world.rooms[room('crossroads')]!.x + x, y });
    /** Up to the door at x and into the cell. */
    const visit = (s: GameState, i: number, x: number) => {
      Object.assign(s.players[i]!, at(x, 300));
      for (let t = 0; t < 60; t++) step(s, s.players.map((_, k) => input({ up: k === i })));
    };

    it.each(CELLS)('the %s opens the cell with the %s, and only that one', (key, kind, x) => {
      const s = createAdventure(1);
      const first = s.opened.length;
      const m = s.players[0]!;
      m.items = [keyNumber(key)];
      for (const [other, , there] of CELLS) {
        if (other === key) continue;
        visit(s, 0, there);
        expect(missingKey(s, m)).toBe(other);
      }
      expect([m.items.length, s.opened.length - first]).toEqual([1, 0]);
      visit(s, 0, x);
      expect([countOf(m, kind), s.opened.length - first]).toEqual([1, 1]);
      expect(world.items.filter((i) => i.kind === kind).map(idAt)).toEqual(['crossroads']);
    });

    it('a teammate can take the weapon from a cell that someone else opened', () => {
      const s = createAdventure(1, undefined, 'group');
      addMember(s, 'Ana');
      addMember(s, 'Ben');
      const first = s.opened.length;
      s.players[0]!.items = [keyNumber('Blast key')];
      Object.assign(s.players[0]!, at(900, 278));
      step(s, [input(), input()]);
      expect(s.opened).toHaveLength(first + 1);
      Object.assign(s.players[0]!, at(300, 600));
      visit(s, 1, 900);
      expect(s.players.map((m) => countOf(m, 'blast-wave'))).toEqual([0, 1]);
    });

    it.each(['easy', 'hard'] as const)('the portal to the fortress works from the start on %s, the cells are locked', (difficulty) => {
      const s = createAdventure(1, undefined, 'solo', difficulty);
      const m = s.players[0]!;
      step(s, input());
      expect(s.opened.map((i) => world.gates[i]!.key)).not.toContain('Laser key');
      Object.assign(m, at(1330, 400));
      for (let t = 0; t < 90; t++) step(s, input({ up: true }));
      expect(idAt(m)).toBe('fort-1');
      expect(letter('crossroads')).toMatch(/Old Fortress.*stronger.*until it is defeated.*weapons.*vaults/);
      Object.assign(m, pad('workshop/T2'), { arrivedOn: null });
      step(s, input());
      expect([idAt(m), isClosed(s, pad('throne/T1'))]).toEqual(['throne', true]);
    });
  });

  describe('the Old Fortress', () => {
    const inside = (id: string) => ({ r: world.rooms[room(id)]!, index: room(id) });
    /** Where a player gets to from the room's T1 with these gates open, on a grid of 20. */
    const walkable = (id: string, opened: number[]) => {
      const { r, index } = inside(id);
      const walls = roomWallsWith(world, index, opened);
      const from = pad(`${id}/T1`);
      const seen = new Set<string>([`${from.x},${from.y}`]);
      for (const key of seen) {
        const [x, y] = key.split(',').map(Number) as [number, number];
        for (const [dx, dy] of [[20, 0], [-20, 0], [0, 20], [0, -20]] as const) {
          const p = { x: x + dx, y: y + dy };
          if (p.x < r.x + 20 || p.x > r.x + r.w - 20 || p.y < 20 || p.y > r.h - 20 || seen.has(`${p.x},${p.y}`) || walls.some((w) => distanceToRect(p, w) < PLAYER_RADIUS)) continue;
          seen.add(`${p.x},${p.y}`);
        }
      }
      return (p: Vec) => [...seen].some((key) => Math.hypot(Number(key.split(',')[0]) - p.x, Number(key.split(',')[1]) - p.y) < 30);
    };
    const materialsIn = (id: string) => world.items.filter((i) => isMaterial(i.kind) && idAt(i) === id);

    it('is 6 levels in a row of 9 screens each, the only way to the main boss, with fights in the second and fifth', () => {
      for (const [i, id] of [...FORT, 'workshop'].entries()) {
        const there = without(id);
        for (const other of [...FORT, 'workshop', 'throne'].slice(i)) expect([id, other, there.has(other)]).toEqual([id, other, false]);
        expect(world.rooms[room(id)]!.theme).toBe('fort');
      }
      for (const id of FORT) expect(world.rooms[room(id)]).toMatchObject({ w: 2880, h: 1920 });
      expect(FORT.map((id) => world.rooms[room(id)]!.waves)).toEqual([0, 3, 0, 0, 4, 0]);
      expect(without('laser-1', 'blast-1', 'grass-1').has('throne')).toBe(true);
    });

    it('has 24 to 32 enemies in a level and 36 to 44 in a fight, of all kinds but those of the ice', () => {
      for (const [i, id] of FORT.entries()) {
        const n = enemiesIn(id).length;
        expect([id, n >= (i % 3 === 1 ? 36 : 24), n <= (i % 3 === 1 ? 44 : 32)]).toEqual([id, true, true]);
        expect([id, [...new Set(enemiesIn(id).map((e) => e.kind))].sort()]).toEqual([id, ['bomber', 'chaser', 'runner', 'sentry', 'shooter']]);
      }
    });

    it('can be passed without solving a puzzle, but then no material can be had', () => {
      for (const id of FORT) {
        const reached = walkable(id, openAtFirst());
        expect([id, reached(pad(`${id}/T2`))]).toEqual([id, true]);
        for (const m of materialsIn(id)) expect([id, m.kind, reached(m)]).toEqual([id, m.kind, false]);
      }
    });

    it('has 8 vaults with 2 pieces each: 6 steel, 5 crystals and 5 feathers', () => {
      // A vault is known by what opens it: two pieces close to each other.
      expect(FORT.map((id) => materialsIn(id).map((m) => m.kind))).toEqual([['steel', 'steel'], ['crystal', 'feather'], ['steel', 'crystal', 'feather', 'feather'], ['steel', 'crystal'], ['crystal', 'feather'], ['steel', 'crystal', 'steel', 'feather']]);
      expect(stockOf(world.items.filter((i) => FORT.includes(idAt(i))))).toEqual({ steel: 6, crystal: 5, feather: 5, hide: 0, iron: 0, gem: 0 });
      const parts = (id: string) => world.puzzles.filter((p) => p.room === room(id)).map((p) => [p.plates.length, p.targets.length, p.targets.length ? p.seconds : 0, p.spots.length]);
      expect(FORT.map(parts)).toEqual([[[3, 0, 0, 0]], [[0, 3, 5, 0]], [[5, 0, 0, 0], [0, 0, 0, 1]], [], [[0, 4, 6, 0]], [[0, 2, 5, 2]]]);
      expect(FORT.map((id) => world.levers.filter((l) => l.room === room(id)).length)).toEqual([0, 0, 0, 3, 0, 4]);
    });

    it('explains each kind of puzzle in the letter where it first comes', () => {
      for (const [id, word] of [['fort-1', 'floor plates'], ['fort-2', 'target'], ['fort-3', 'Blocks'], ['fort-4', 'lever']]) expect(letter(id!)).toContain(word);
    });

    it("the watchman's note names the plates of level 3 in their order and where each lies, and the letter of level 1 those there", () => {
      const plates = world.puzzles.find((p) => p.plates.length === 5)!.plates;
      const mean = (axis: 'x' | 'y') => plates.reduce((sum, p) => sum + p[axis], 0) / plates.length;
      const where = (p: Vec) => (Math.hypot(p.x - mean('x'), p.y - mean('y')) < 100 ? 'middle' : `${p.y < mean('y') ? 'north' : 'south'}-${p.x < mean('x') ? 'west' : 'east'}`);
      expect([...letter('fort-3').matchAll(/[A-Z]{4,} in the ([a-z-]+)/g)].map((m) => m[1])).toEqual(plates.map(where));
      const [left, right, middle] = world.puzzles.find((p) => p.room === room('fort-1'))!.plates;
      expect([left!.x < middle!.x, middle!.x < right!.x]).toEqual([true, true]);
      expect(letter('fort-1')).toContain('left, right, middle');
    });

    it('ends in the Workshop, without enemies, with the craftsman, a shop and a letter, and hearts lie in levels 3 and 6', () => {
      expect([enemiesIn('workshop'), world.craftsmen.filter((p) => p.role === null).map(idAt).sort(), world.shops.filter((p) => idAt(p) === 'workshop').length]).toEqual([[], ['lava-3', 'start', 'workshop'], 1]);
      expect(letter('workshop')).toMatch(/steel, crystals and feathers/);
      expect(FORT.filter((id) => world.items.some((i) => i.kind === 'heart' && idAt(i) === id))).toEqual(['fort-3', 'fort-6']);
    });

    it.each([['the Throne Room', 'workshop/T1', 'throne'], ['level 6', 'fort-4/T1', 'fort-6']])('who dies in %s continues at %s', (_, checkpoint, id) => {
      const s = createAdventure(1);
      const m = s.players[0]!;
      // On foot through the teleport before it.
      const before = world.teleports.find((t) => t.to === checkpoint && idAt(t) !== 'throne')!;
      Object.assign(m, { x: before.x, y: before.y, arrivedOn: null });
      step(s, input());
      expect([idAt(m), s.reached]).toEqual([checkpoint.split('/')[0], [room(checkpoint.split('/')[0]!)]]);
      Object.assign(m, { ...pad(`${id}/T1`), out: true, lives: 0, outTick: 0 });
      for (let t = 0; t < 40 && (s.phase as string) !== 'lost'; t++) step(s, input());
      for (let t = 0; t < 40; t++) step(s, input({ action: t === 35 }));
      expect([s.phase, m.x, m.y, m.lives]).toEqual(['playing', pad(checkpoint).x, pad(checkpoint).y, 2]);
    });
  });

  describe('the frozen kingdom', () => {
    const ice = levels('ice');
    const lying = (s: GameState) => itemsOnGround(s).filter((i) => idAt(i) === 'throne').map((i) => world.items[i.item]!.kind);
    const inThrone = (x: number, y: number) => ({ x: world.rooms[room('throne')]!.x + x, y, arrivedOn: null });

    it('its teleport in the Throne Room is closed and there is no Dash until the main boss is defeated; then it leads there and back', () => {
      const s = createAdventure(1);
      const m = s.players[0]!;
      Object.assign(m, pad('throne/T2'), { arrivedOn: null });
      step(s, input());
      expect([idAt(m), isClosed(s, pad('throne/T2')), lying(s).includes('dash')]).toEqual(['throne', true, false]);
      expect(letter('throne')).toContain('Frozen Kingdom');
      Object.assign(m, inThrone(1400, 1000));
      const boss = s.bosses.find((b) => world.enemies[b.id!]!.kind === 'main-boss')!;
      boss.hp = 1;
      s.bullets = [{ x: boss.x - 30, y: boss.y, vx: 600, vy: 0, damage: 1, owner: 1 }];
      for (let t = 0; t < 5; t++) step(s, input());
      expect(lying(s)).toContain('dash');
      const dash = world.items.find((i) => i.kind === 'dash')!;
      expect(Math.hypot(dash.x - pad('throne/T2').x, dash.y - pad('throne/T2').y)).toBeLessThan(200);
      Object.assign(m, { x: dash.x, y: dash.y, invulnerableTicks: 100 });
      step(s, input());
      expect(countOf(m, 'dash')).toBe(1);
      Object.assign(m, pad('throne/T2'));
      step(s, input());
      expect(idAt(m)).toBe('ice-1');
      Object.assign(m, { arrivedOn: null });
      step(s, input());
      expect(idAt(m)).toBe('throne');
      // The adventure goes on: there is no exit before the Volcano King is defeated.
      expect(letter('throne')).toMatch(/goes on through the ice.*Frost King/);
      Object.assign(m, { x: world.exit.x, y: world.exit.y, invulnerableTicks: 1e6 });
      step(s, input());
      expect([exitThere(s), s.phase]).toEqual([false, 'playing']);
    });

    it('is 4 rooms in a row, each reached only through the one before, with fights in the second and fourth, and a shop, a heart and Frost rounds in the third', () => {
      for (const [i, id] of ice.entries()) {
        const there = without(id);
        for (const other of ice.slice(i)) expect([id, other, there.has(other)]).toEqual([id, other, false]);
        expect(world.rooms[room(id)]!.theme).toBe('frost');
      }
      expect(ice.map((id) => world.rooms[room(id)]!.waves)).toEqual([0, 2, 0, 3]);
      const things = (id: string) => world.items.filter((i) => idAt(i) === id && i.kind !== 'letter').map((i) => i.kind).sort();
      expect(ice.map(things)).toEqual([[], ['ricochet'], ['frost-rounds', 'heart'], []]);
    });

    it('ends in the Ice Throne, an arena with cover, snow with usual floor between, a heart, and at half the king\'s health breaking ice and four helpers', () => {
      for (const id of ice) expect([id, without(id).has('ice-arena')]).toEqual([id, false]);
      const r = world.rooms[room('ice-arena')]!;
      expect([r.theme, r.walls.length]).toEqual(['frost', 6]);
      const heart = world.items.find((i) => idAt(i) === 'ice-arena' && i.kind === 'heart' && !i.guard)!;
      expect(Math.hypot(heart.x - pad('ice-arena/T1').x, heart.y - pad('ice-arena/T1').y)).toBeLessThan(300);
      const s = createAdventure(1);
      const m = s.players[0]!;
      const middle = { x: r.x + 960, y: 640 };
      Object.assign(m, { ...middle, arrivedOn: null, invulnerableTicks: 1e6 });
      step(s, input());
      const king = s.bosses.find((b) => world.enemies[b.id!]!.kind === 'frost-king')!;
      expect([groundAt(s, middle), isClosed(s, pad('ice-arena/T1'))]).toEqual(['snow', true]);
      king.hp = king.maxHp / 2;
      step(s, input());
      expect([groundAt(s, middle), s.cracks]).toEqual(['thin-ice', []]);
      for (let t = 0; t < 61; t++) step(s, input());
      expect(s.shooters.filter((e) => world.enemies[e.id!]?.room === room('ice-arena')).map((e) => e.kind).sort()).toEqual(['guard', 'guard', 'mage', 'mage']);
      // Defeated, the way back and the one into the volcano are open. The exit isn't here.
      king.hp = 1;
      Object.assign(m, { x: r.x + 200, y: 200 });
      s.bullets = [{ x: king.x + 48, y: king.y, vx: -600, vy: 0, damage: 1, owner: 1 }, { x: king.x - 48, y: king.y, vx: 600, vy: 0, damage: 1, owner: 1 }];
      step(s, input());
      expect([exitThere(s), isClosed(s, pad('ice-arena/T1')), s.phase]).toEqual([false, false, 'playing']);
      Object.assign(m, pad('ice-arena/T2'), { arrivedOn: null });
      step(s, input());
      expect([idAt(m), s.reached.at(-1) === room('lava-1') || s.beaten.includes(room('ice-arena'))]).toEqual(['lava-1', true]);
    });

    it('the signs in the starting area name the three great bosses and the exit', () => {
      const text = world.signs.filter((p) => idAt(p) === 'start').map((p) => p.text).join(' ');
      expect(text).toMatch(/main boss guards the way into the ice, the Frost King the way into the volcano, the Volcano King the exit/);
    });

    it('each room has its ground and enemies, and a letter where an enemy first appears', () => {
      const grounds = (id: string) => [...new Set(world.ground.filter((g) => idAt(g) === id).map((g) => g.kind))].sort();
      expect(ice.map(grounds)).toEqual([['ice'], ['thin-ice'], ['snow'], ['ice', 'snow', 'thin-ice']]);
      for (const [kind, first, word] of [['snowball', 'ice-1', 'Snowballs'], ['guard', 'ice-2', 'ice guards'], ['mage', 'ice-3', 'Frost mages']] as const) {
        const where = ice.filter((id) => enemiesIn(id).some((e) => e.kind === kind));
        expect([where[0], where.at(-1)]).toEqual([first, 'ice-4']);
        expect(world.enemies.filter((e) => e.kind === kind).every((e) => world.rooms[e.room]!.id.startsWith('ice'))).toBe(true);
        expect(letter(first)).toContain(word);
      }
      expect(world.enemies.filter((e) => e.kind === 'guard').every((e) => e.hits >= 2)).toBe(true);
    });

    it('begins on the usual floor, with nobody on the ice nearest to it', () => {
      const from = pad('ice-1/T1');
      for (let a = 0; a < 360; a += 10) expect(groundAt({ frost: [], bosses: [] }, { x: from.x + 90 * Math.cos(a), y: from.y + 90 * Math.sin(a) })).toBeNull();
      const [nearest] = world.ground.filter((g) => idAt(g) === 'ice-1').sort((a, b) => distanceToRect(from, a) - distanceToRect(from, b));
      expect(enemiesIn('ice-1').filter((e) => distanceToRect(e, nearest!) === 0)).toEqual([]);
    });

    it('has usual floor beside every field of ground, and around every teleport', () => {
      // Ground that appears in a fight isn't there yet; beside it there is usual floor once it is.
      const { bosses } = createAdventure(1);
      for (const g of world.ground.filter((f) => idAt(f).startsWith('ice-') && idAt(f) !== 'ice-trial')) {
        const sides = [[g.x - 50, g.y + g.h / 2], [g.x + g.w + 50, g.y + g.h / 2], [g.x + g.w / 2, g.y - 50], [g.x + g.w / 2, g.y + g.h + 50]].map(([x, y]) => ({ x: x!, y: y! }));
        const r = roomAt(world, g)!;
        expect(sides.some((p) => roomAt(world, p) === r && groundAt({ frost: [], bosses: g.appears ? [] : bosses }, p) === null && r.walls.every((w) => distanceToRect(p, w) >= 50))).toBe(true);
      }
      for (const t of world.teleports.filter((p) => idAt(p).startsWith('ice-'))) expect(groundAt({ frost: [], bosses: [] }, t)).toBeNull();
    });
  });

  it.each(world.rooms.flatMap((r) => (r.waves > 0 ? [r.id] : [])))('every wave of %s comes to the player and can be defeated', (id) => {
    const s = createAdventure(1);
    const [index, r] = [room(id), world.rooms[room(id)]!];
    const m = s.players[0]!;
    const { x, y, key } = pad(`${id}/T1`);
    Object.assign(m, { x, y, arrivedOn: key });
    for (let t = 0; t < 180 * 60 && !s.beaten.includes(index); t++) {
      // Chasers, runners and bombers come to the player; shooters and sentries only have to be where a player can see them.
      m.lives = 9;
      if (t % 10 === 0) s.shooters = s.shooters.filter((e) => e.kind !== 'sentry' && (e.kind === 'bomber' || !clearLine(r.walls, m, e) || Math.hypot(e.x - m.x, e.y - m.y) > 600));
      step(s, input());
    }
    expect(s.beaten).toEqual([index]);
  });
});
