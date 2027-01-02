import { afterEach, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { powerUpNumber } from '../adventure/carried';
import { DIFFICULTY_ORDER } from '../adventure/difficulty';
import { useGear } from '../adventure/gear';
import { buyFrom } from '../adventure/shop';
import { clearedDoor, craftsman, enemy, exit, ground, item, mapProps, plate, puzzleDoor, roomFile, shop, start, teleport, type TestObject, wall } from '../adventure/testRooms';
import { theWorld, useRooms, worldMistakes } from '../adventure/theWorld';
import { spawnWave } from '../game/enemies';
import { addMember } from '../game/group';
import { recordedRun } from '../game/recordedRun';
import { step } from '../game/step';
import { enemyAt, groupPlayingState, input, member, playingState } from '../game/testUtils';
import type { Difficulty, GameState, InputState, Member, PlayerRole, Vec } from '../game/types';
import { createWatcher, type Effect, type EffectKind, type Watcher } from './watch';

afterEach(() => useRooms(null));

/** `den` (1920 × 1280) with these things, and `hall` where the adventure starts. */
const inDen = (p: [number, number], things: TestObject[], { difficulty = 'easy' as Difficulty, role = 'hunter' as PlayerRole, hot = false, players = 1 } = {}): GameState => {
  useRooms({
    den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...things], mapProps({ hot })),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'den/T1')]),
  });
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(3, undefined, players > 1 ? 'group' : 'solo', difficulty, role);
  if (players > 1) for (let i = 0; i < players; i++) addMember(s, `P${i}`);
  put(s, 0, at(...p));
  return s;
};
const at = (x: number, y: number, id = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, glide: null, invulnerableTicks: 0 });
const safe = (s: GameState) => s.players.forEach((m) => (m.invulnerableTicks = 1e7));

/** Plays so many ticks and gives everything that was told, with its tick. */
function play(s: GameState, w: Watcher, ticks = 1, keys: Partial<InputState> | ((t: number) => Partial<InputState>) = {}, you?: number): (Effect & { t: number })[] {
  const all: (Effect & { t: number })[] = [];
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, i) => input(i === 0 ? (typeof keys === 'function' ? keys(t) : keys) : {})));
    for (const e of w.tick(s, you)) all.push({ ...e, t: s.runTicks });
  }
  return all;
}
const kinds = (all: Effect[]) => all.map((e) => e.kind);
const count = (all: Effect[], kind: EffectKind) => all.filter((e) => e.kind === kind).length;
/** A watcher that already knows this state. */
const knows = (s: GameState, you?: number): Watcher => {
  const w = createWatcher();
  expect(w.tick(s, you)).toEqual([]);
  return w;
};
/** A bullet that hits in the next tick. */
const shoot = (s: GameState, foe: Vec, damage = 1) => s.bullets.push({ x: foe.x - 24, y: foe.y, vx: 600, vy: 0, damage, owner: 1 });

describe('What players do', () => {
  it('tells every shot once, with the sound of the weapon', () => {
    const s = playingState();
    s.enemies = [];
    const w = knows(s);
    expect(count(play(s, w, 60, { fire: true }), 'shot-gun')).toBe(member(s, 0).shotsFired);
    expect(member(s, 0).shotsFired).toBeGreaterThan(4);
  });

  it.each([['hunter', 'shot-gun'], ['mage', 'shot-staff'], ['warrior', 'shot-blade']] as const)('a %s has a %s', (role, kind) => {
    const s = inDen([900, 600], [], { role });
    const all = play(s, knows(s), 60, { fire: true });
    expect(count(all, kind)).toBe(member(s, 0).shotsFired);
    expect(new Set(kinds(all))).toEqual(new Set([kind]));
  });

  it.each(['hunter', 'mage', 'warrior'] as const)('tells the skill of a %s, and then that the mana is missing', (role) => {
    const s = inDen([900, 600], [], { role });
    const w = knows(s);
    expect(kinds(play(s, w, 70, (t) => ({ skill: t === 0 })))).toEqual(['skill']);
    member(s, 0).mana = 0;
    expect(kinds(play(s, w, 30, (t) => ({ skill: t === 0 })))).toEqual(['denied']);
  });

  it('tells grenades and their explosion, and lasers', () => {
    const s = playingState();
    Object.assign(member(s, 0), { grenades: 2, lasers: 1, invulnerableTicks: 1e6 });
    s.enemies = [];
    const w = knows(s);
    expect(kinds(play(s, w, 90, (t) => ({ grenade: t === 0 })))).toEqual(['throw', 'explosion']);
    s.enemies = [enemyAt(member(s, 0).x + 200, member(s, 0).y)];
    play(s, w);
    const all = play(s, w, 60, (t) => ({ laser: t === 0 }));
    expect(count(all, 'laser')).toBe(1);
    expect(count(all, 'defeat')).toBe(1);
  });

  it('tells potions that are drunk, but not ones that are dropped', () => {
    const s = inDen([900, 600], [], { players: 2 });
    const potion = powerUpNumber('mana-potion');
    const m = member(s, 0);
    m.items = [potion, potion];
    m.mana = 0;
    const w = knows(s, 1);
    useGear(m, ['drink:mana'], s);
    expect(kinds(play(s, w, 1, {}, 1))).toEqual(['potion']);
    expect(kinds(play(s, w, 60, (t) => (t === 0 ? { drop: [potion] } : {}), 1))).toEqual([]);
    expect(m.items).toEqual([]);
  });

  it('marks what teammates do', () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    const all = play(s, knows(s, 2), 30, { fire: true }, 2);
    expect(all.length).toBeGreaterThan(1);
    expect(all.every((e) => e.kind === 'shot-gun' && e.mate)).toBe(true);
  });
});

describe('Hits and defeats', () => {
  it('a yellow enemy that is hit twice: a hit, then only its defeat', () => {
    const s = playingState();
    const m = member(s, 0);
    m.invulnerableTicks = 1e6;
    s.enemies = [enemyAt(m.x + 300, m.y, 2)];
    const w = knows(s);
    shoot(s, s.enemies[0]!);
    expect(kinds(play(s, w, 5))).toEqual(['hit']);
    shoot(s, s.enemies[0]!);
    expect(kinds(play(s, w, 5))).toEqual(['defeat']);
  });

  it('tells a crowd of enemies apart: one defeat for each, and no hit', () => {
    const s = playingState();
    const m = member(s, 0);
    m.invulnerableTicks = 1e6;
    s.enemies = Array.from({ length: 60 }, (_, i) => enemyAt(m.x + 200 + (i % 10) * 9, m.y - 100 + Math.floor(i / 10) * 12, ((i % 4) + 1) as 1));
    const w = knows(s);
    let gone = 0;
    for (let k = 0; k < 20; k++) {
      s.enemies.splice((k * 7) % s.enemies.length, 1);
      gone += count(play(s, w, 1), 'defeat');
    }
    expect(gone).toBe(20);
  });

  it('also when the objects are new ones each tick, as in a group', () => {
    const s = playingState();
    const m = member(s, 0);
    m.invulnerableTicks = 1e6;
    s.enemies = Array.from({ length: 30 }, (_, i) => enemyAt(m.x + 150 + (i % 6) * 40, m.y - 120 + Math.floor(i / 6) * 40, ((i % 4) + 1) as 1));
    const w = knows(s);
    const told: EffectKind[] = [];
    for (let k = 0; k < 30; k++) {
      step(s, input());
      if (k % 3 === 0) s.enemies.splice((k * 5) % s.enemies.length, 1);
      s.enemies = s.enemies.map((e) => ({ ...e }));
      told.push(...kinds(w.tick(s)));
    }
    expect(told).toEqual(Array(10).fill('defeat'));
  });

  it('an enemy that a correction brings back for a moment is defeated only once', () => {
    const s = playingState();
    s.players[0]!.invulnerableTicks = 1e6;
    const foe = enemyAt(700, 300);
    s.enemies = [foe];
    const w = knows(s);
    const told: EffectKind[] = [];
    for (const there of [false, false, true, true, true, true, true, true, false, false]) {
      s.enemies = there ? [{ ...foe }] : [];
      s.runTicks++;
      told.push(...kinds(w.tick(s)));
    }
    expect(told).toEqual(['defeat']);
  });

  it('leaving a room with five living enemies tells only the teleport', () => {
    const s = inDen([300, 150], [0, 1, 2, 3, 4].map((i) => enemy('chaser', 1000 + 60 * i, 900)));
    const w = knows(s);
    Object.assign(member(s, 0), at(155, 150));
    expect(kinds(play(s, w, 30))).toEqual(['teleport']);
    expect(s.enemies).toHaveLength(5);
  });

  it('a bomber that explodes is an explosion, and one that is shot a defeat', () => {
    const s = inDen([900, 600], [enemy('bomber', 1000, 600)]);
    safe(s);
    const all = play(s, knows(s), 200);
    expect([count(all, 'warning'), count(all, 'explosion'), count(all, 'defeat')]).toEqual([1, 1, 0]);

    const t = inDen([300, 600], [enemy('bomber', 900, 600, 1)]);
    const w = knows(t);
    shoot(t, t.shooters[0]!);
    const shot = play(t, w, 5);
    expect([count(shot, 'explosion'), count(shot, 'defeat')]).toEqual([0, 1]);
  });

  it('a snowball that splits is one defeat', () => {
    const s = inDen([300, 600], [enemy('snowball', 900, 600, 1)]);
    safe(s);
    const w = knows(s);
    shoot(s, s.enemies[0]!, 9);
    const all = play(s, w, 5);
    expect(count(all, 'defeat')).toBe(1);
    expect(s.enemies.length).toBe(2);
  });

  it("tells a boss that wakes, its hits and its defeat", () => {
    const s = inDen([900, 600], [enemy('boss', 1300, 600, 20)]);
    safe(s);
    const w = createWatcher();
    const first = play(s, w, 3);
    expect(count(first, 'boss')).toBeLessThanOrEqual(1);
    shoot(s, s.bosses[0]!, 5);
    expect(count(play(s, w, 5), 'boss-hit')).toBe(1);
    shoot(s, s.bosses[0]!, 50);
    expect(count(play(s, w, 5), 'boss-defeat')).toBe(1);
  });

  it("tells Survival's boss when it comes", () => {
    const s = playingState();
    s.players[0]!.invulnerableTicks = 1e6;
    s.enemies = [];
    const w = knows(s);
    s.wave = 5;
    spawnWave(s);
    expect(s.boss).not.toBeNull();
    const all = play(s, w, 2);
    expect(count(all, 'boss')).toBe(1);
    expect(count(all, 'wave')).toBe(1);
  });
});

describe('Yourself', () => {
  const touched = (change: Partial<Member>) => {
    const s = playingState();
    const m = Object.assign(member(s, 0), { lives: 3 }, change);
    s.enemies = [];
    const w = knows(s);
    s.enemies = [enemyAt(m.x, m.y)];
    return kinds(play(s, w, 3)).filter((k) => k !== 'defeat');
  };
  it('loses a shield, or a life, or dies', () => {
    expect(touched({ shielded: true })).toEqual(['shield']);
    expect(touched({})).toEqual(['hurt']);
    expect(touched({ lives: 1 })).toEqual(['died', 'lost']);
  });

  it('hears that a teammate died in another room, and not that they lost a life', () => {
    const s = inDen([900, 600], [], { players: 2 });
    put(s, 1, at(400, 300, 'hall'));
    const w = knows(s, 1);
    member(s, 1).lives--;
    member(s, 1).invulnerableTicks = 100;
    expect(play(s, w, 5, {}, 1)).toEqual([]);
    member(s, 1).out = true;
    expect(kinds(play(s, w, 5, {}, 1))).toEqual(['mate-died']);
  });

  it('is brought back, also by a heart of their own', () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    member(s, 0).out = true;
    const w = knows(s, 1);
    member(s, 0).out = false;
    expect(kinds(play(s, w, 3, {}, 1))).toEqual(['back']);

    const t = inDen([900, 600], [item('heart', 300, 300), enemy('chaser', 940, 600)]);
    const m = member(t, 0);
    m.items = [0];
    m.lives = 1;
    expect(kinds(play(t, knows(t), 30))).toEqual(expect.arrayContaining(['hurt', 'back']));
    expect(m.out).toBe(false);
  });

  it('gets a life', () => {
    const s = playingState();
    s.enemies = [];
    const w = knows(s);
    member(s, 0).lives++;
    expect(kinds(play(s, w, 3))).toEqual(['life']);
  });
});

describe('Finding and opening', () => {
  it('tells what you pick up, each once', () => {
    const s = inDen([300, 600], [item('speed', 500, 600), item('letter', 700, 600, 'Hello', 'Text'), item('steel', 900, 600), item('dash', 1100, 600), craftsman(300, 1100), ...Array.from({ length: 9 }, (_, i) => (['steel', 'crystal', 'feather'] as const).map((k, j) => item(k, 100 + 60 * i, 900 + 60 * j))).flat()]);
    s.coins = [{ ...at(1300, 600), value: 5 }];
    const all = play(s, knows(s), 360, { right: true });
    expect(kinds(all)).toEqual(['item', 'letter', 'item', 'item', 'coin']);
  });

  it('tells purchases and levels', () => {
    const s = inDen([300, 600], [shop(300, 640)]);
    const m = member(s, 0);
    m.purse = 5000;
    const w = knows(s);
    const told: EffectKind[][] = [];
    for (const key of ['buy1', 'buy2', 'buy3', 'buy4'] as const) {
      buyFrom(s, input({ [key]: true }), m);
      told.push(kinds(w.tick(s)));
    }
    expect(m.purse).toBeLessThan(5000);
    expect(told.flat().every((k) => k === 'buy' || k === 'level')).toBe(true);
    expect(told.flat()).toContain('level');
    expect(told.flat()).toContain('buy');
  });

  it('tells doors, solved puzzles and a cleared room', () => {
    const s = inDen([300, 600], [plate('p', 1, 400, 600), plate('p', 2, 500, 600), puzzleDoor('p', 1000, 0, 20, 1280), clearedDoor(1500, 0, 20, 1280), enemy('chaser', 700, 100, 1)]);
    safe(s);
    const w = knows(s);
    const all = play(s, w, 70, { right: true });
    expect(count(all, 'solved')).toBe(1);
    s.enemies = [];
    expect(count(play(s, w, 5), 'door')).toBe(1);
  });

  it('tells new waves and the end of a run', () => {
    const s = playingState();
    s.players[0]!.invulnerableTicks = 1e6;
    const w = knows(s);
    const all = play(s, w, 16 * 60);
    expect(count(all, 'wave')).toBe(s.wave - 1);
    // Those of the first wave were replaced, not defeated.
    expect(count(all, 'defeat')).toBe(0);
    expect(s.wave).toBeGreaterThan(1);
  });

  it('tells a completed adventure', () => {
    const s = inDen([300, 600], []);
    const w = knows(s);
    put(s, 0, at(860, 500, 'hall'));
    expect(kinds(play(s, w, 3))).toContain('complete');
  });
});

describe('Warnings', () => {
  const bosses = ['laser-boss', 'wave-boss', 'charge-boss', 'main-boss', 'frost-king', 'volcano-king'] as const;
  it.each(bosses.flatMap((b) => DIFFICULTY_ORDER.map((d) => [b, d] as const)))('%s on %s warns for each mark', (kind, difficulty) => {
    const s = inDen([300, 640], [enemy(kind, 960, 640), wall(600, 200, 20, 200), wall(1300, 800, 20, 200), ground('water', 40, 1100, 200, 100)], { difficulty, hot: kind === 'volcano-king' });
    safe(s);
    const w = knows(s);
    // What its room shows: every attack that begins, and every further round of it.
    let marks = 0;
    let was = '';
    let lasers = false;
    let volcanoes = new Set<string>();
    let told = 0;
    let bossSounds = 0;
    for (let t = 0; t < 40 * 60; t++) {
      if (t === 20 * 60) s.bosses[0]!.hp = Math.floor(s.bosses[0]!.maxHp / 2);
      step(s, input());
      const b = s.bosses[0]!;
      const a = b.attack;
      const is = a && (a.stage ?? 'marked') === 'marked' ? `${a.what ?? 'lasers'} ${a.left ?? 0} ${a.what === 'charge' ? Math.round(a.to!.x + a.to!.y) : ''}` : '';
      const now = new Set(s.frost.filter((c) => c.volcano && c.ticks < 60).map((c) => `${c.x} ${c.y}`));
      const more = [...now].some((c) => !volcanoes.has(c)) && a?.what === undefined;
      if ((is && is !== was) || (b.lasers && !lasers) || more) marks++;
      was = is;
      lasers = !!b.lasers;
      volcanoes = now;
      const effects = w.tick(s);
      told += count(effects, 'boss-warning');
      bossSounds += count(effects, 'boss');
      // On the others he brings enemies that warn for themselves.
      if (difficulty === 'easy') expect(count(effects, 'warning')).toBe(0);
    }
    expect(marks).toBeGreaterThan(5);
    expect(told).toBe(marks);
    expect(bossSounds).toBe(1);
  });

  it.each([['sentry', 700], ['spitter', 600], ['mage', 600]] as const)('a %s warns each time it aims', (kind, x) => {
    const s = inDen([300, 640], [enemy(kind, x, 640, 4)]);
    safe(s);
    const w = knows(s);
    let marks = 0;
    let busy = false;
    let circles = 0;
    let told = 0;
    for (let t = 0; t < 900; t++) {
      step(s, input());
      if (s.shooters[0]!.attack && !busy) marks++;
      busy = !!s.shooters[0]!.attack;
      const marked = s.frost.filter((c) => c.ticks < 60).length;
      if (marked > circles) marks++;
      circles = marked;
      told += count(w.tick(s), 'warning');
    }
    expect(marks).toBeGreaterThan(2);
    expect(told).toBe(marks);
  });

  it("a boss fought in another room isn't heard", () => {
    const s = inDen([300, 640], [enemy('laser-boss', 960, 640)], { players: 2 });
    put(s, 1, at(400, 300, 'hall'));
    safe(s);
    const w = knows(s, 2);
    expect(play(s, w, 900, { fire: true }, 2)).toEqual([]);
  });
});

describe('No news', () => {
  it('what is there when a game is joined, continued or begun again', () => {
    const s = inDen([900, 600], [item('speed', 300, 300), enemy('chaser', 400, 900)]);
    Object.assign(member(s, 0), { items: [0], purse: 90, level: 5, shotsFired: 40 });
    const w = knows(s);
    s.continues++;
    s.enemies = [];
    member(s, 0).purse = 400;
    expect(play(s, w, 1)).toEqual([]);
    s.runTicks += 2000;
    member(s, 0).purse = 800;
    expect(play(s, w, 1)).toEqual([]);
  });

  it('joining a paused run', () => {
    const s = groupPlayingState(2);
    s.wave = 7;
    s.paused = true;
    const w = knows(s, 1);
    s.paused = false;
    expect(w.tick(s, 1)).toEqual([]);
  });

  it('no state, and a screen without a game', () => {
    const w = createWatcher();
    expect(w.tick(null)).toEqual([]);
  });
});

describe('The run itself', () => {
  it.each(['solo', 'group'] as const)('a recorded %s run is the same while it is watched', (kind) => {
    const w = createWatcher();
    const plain: string[] = [];
    const watched: string[] = [];
    recordedRun(kind, 1500, (s, t) => t % 50 === 0 && plain.push(JSON.stringify(s)));
    recordedRun(kind, 1500, (s, t) => {
      w.tick(s, 1);
      if (t % 50 === 0) watched.push(JSON.stringify(s));
    });
    expect(watched).toEqual(plain);
  });

  it('takes little time in a very large wave', () => {
    const s = playingState(1, 'canyon');
    s.players[0]!.invulnerableTicks = 1e6;
    s.enemies = Array.from({ length: 300 }, (_, i) => enemyAt(100 + (i % 30) * 60, 100 + Math.floor(i / 30) * 60, ((i % 4) + 1) as 1));
    const w = knows(s);
    let best = Infinity;
    for (let k = 0; k < 10; k++) {
      const from = performance.now();
      for (let t = 0; t < 30; t++) {
        s.runTicks++;
        s.enemies = s.enemies.map((e) => ({ ...e, x: e.x + 1 }));
        w.tick(s);
      }
      best = Math.min(best, (performance.now() - from) / 30);
    }
    expect(best).toBeLessThan(0.5);
  });
});
