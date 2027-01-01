/** Going from a group's adventure and coming back into it. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { addMember, removeMember, returnMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { toSnapshot } from '../net/messages';
import { createAdventure, roomTitle, startAdventure } from './adventure';
import { awaitEveryone, AWAY_TICKS, giveUp, RESTORED_TICKS } from './away';
import { countOf, itemOf, type NumberedKind, powerUpNumber } from './carried';
import { open, useWallsOf } from './items';
import { ADVENTURE_LIVES, ARRIVAL_SAFETY_TICKS } from './lives';
import { block, door, enemy, exit, item, marked, puzzleDoor, roomFile, spot, start, teleport, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

beforeEach(() => {
  useRooms({
    hall: roomFile(1920, 1280, [start(200, 1000), exit(1700, 1100), teleport('T1', 150, 150, 'laser/T1'), teleport('T5', 1200, 150), teleport('T6', 1400, 150, 'cellar/T1'), door(1800, 0, 20, 200, 'Cellar key'), item('key', 700, 1000, 'Cellar key'), item('dynamite', 800, 1000), item('letter', 900, 1000, 'Note', 'x')], {}, 'The Hall'),
    laser: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), marked(teleport('T2', 150, 600, 'hall/T5')), wall(700, 500, 100, 100), enemy('laser-boss', 1400, 640, 1000)], {}, 'Observatory'),
    cellar: roomFile(960, 640, [teleport('T1', 100, 100, 'hall/T6'), block('P', 400, 320), spot('P', 560, 320), puzzleDoor('P', 900, 0, 20, 200)], {}, 'Cellar'),
  });
  expect(worldMistakes()).toEqual([]);
});
afterEach(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null, invulnerableTicks: 1e6 });
const run = (s: GameState, ticks = 1, keys: Partial<InputState> = {}) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map(() => input(keys)));
};
const group = (...names: string[]) => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const die = (s: GameState, i: number) => {
  const m = member(s, i);
  Object.assign(m, { lives: 1, invulnerableTicks: 0, shielded: false });
  s.shooterShots = [...s.shooterShots, { x: m.x, y: m.y, vx: 1, vy: 0 }];
  run(s);
  expect(m.out).toBe(true);
};
const n = (kind: NumberedKind) => powerUpNumber(kind);
const where = (m: Vec) => ({ x: m.x, y: m.y });
/** Ana with something of everything. */
const rich = (s: GameState): Member => {
  const ana = put(s, 0, at(300, 300, 'cellar'));
  s.taken = [0, 1, 2];
  return Object.assign(ana, { items: [0, 1, 2, n('speed'), n('speed'), n('heart'), n('ring-cannon' as NumberedKind), n('winged-boots' as NumberedKind)], crafted: ['winged-boots'], bought: { speed: 2 }, purse: 120, lives: 4, fullLives: 5 });
};
const kinds = (m: Member) => m.items.map((i) => itemOf(i)!.kind);

describe('Coming back', () => {
  it('in time: everything as it was, and safe for a moment', () => {
    const s = group('Ana', 'Ben');
    const ana = rich(s);
    const before = structuredClone({ ...ana, invulnerableTicks: 0 });
    Object.assign(ana, { invulnerableTicks: 0 });
    const mark = removeMember(s, 1, true)!;
    run(s, 20 * 60);
    expect([s.players.length, s.dropped, s.coins]).toEqual([1, [], []]);
    const back = returnMember(s, mark, 'Ana')!;
    expect(back).toEqual({ ...before, invulnerableTicks: ARRIVAL_SAFETY_TICKS });
    expect([roomTitle(back), s.away]).toEqual(['Cellar', []]);
  });

  it('after Leave: the key, dynamite and letter lie there, and are picked up at once', () => {
    const s = group('Ana', 'Ben');
    const ana = rich(s);
    const mark = removeMember(s, 1)!;
    expect(s.dropped).toEqual([0, 1, 2].map((i) => ({ item: i, ...where(ana) })));
    returnMember(s, mark, 'Ana');
    expect(kinds(ana)).not.toContain('key');
    run(s);
    expect(ana.items).toHaveLength(8);
    expect(s.dropped).toEqual([]);
  });

  it('2 minutes after a lost connection the same three lie there, the rest stays', () => {
    const s = group('Ana', 'Ben');
    const ana = rich(s);
    const mark = removeMember(s, 1, true)!;
    run(s, AWAY_TICKS - 1);
    expect(s.dropped).toEqual([]);
    run(s);
    expect(s.dropped.map((d) => d.item)).toEqual([0, 1, 2]);
    run(s, 1000);
    expect(s.dropped).toHaveLength(3);
    returnMember(s, mark, 'Ana');
    expect([countOf(ana, 'heart'), countOf(ana, 'speed'), ana.purse, ana.lives]).toEqual([1, 2, 120, 4]);
  });

  it('into another slot, with what lies at the body still theirs', () => {
    const s = group('Ana', 'Ben');
    const ana = rich(s);
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'laser')];
    die(s, 0);
    const mark = removeMember(s, 1, true)!;
    const cleo = addMember(s, 'Cleo')!;
    expect(cleo.slot).toBe(1);
    expect(returnMember(s, mark, 'Ana')).toMatchObject({ slot: 3, out: true });
    for (const i of [0, 1]) die(s, i);
    expect(s.phase).toBe('lost');
    run(s, SHOP_INPUT_GUARD_TICKS);
    run(s, 1, { action: true });
    expect([s.players.map((m) => m.purse), ana.items.length]).toEqual([[0, 0, 120], 8]);
  });

  it('dead: still dead, until a teammate brings a heart', () => {
    const s = group('Ana', 'Ben');
    const ana = put(s, 0, at(600, 600));
    die(s, 0);
    returnMember(s, removeMember(s, 1, true)!, 'Ana');
    expect(ana).toMatchObject({ out: true, lives: 0, ...where(at(600, 600)) });
    put(s, 0, at(600, 600)).items = [n('heart')];
    run(s);
    expect(ana).toMatchObject({ out: false, lives: ADVENTURE_LIVES });
  });

  it('where something stands now: at the nearest free place', () => {
    const s = group('Ana', 'Ben');
    const ana = put(s, 0, at(460, 340, 'cellar'));
    const mark = removeMember(s, 1, true)!;
    const p = at(440, 320, 'cellar');
    s.puzzles = [{ puzzle: 0, blocks: [p] }];
    useWallsOf(s);
    expect(distanceToRect(ana, { ...p, w: 40, h: 40 })).toBe(0);
    returnMember(s, mark, 'Ana');
    expect(s.walls.every((w) => distanceToRect(ana, w) >= PLAYER_RADIUS - 1e-6)).toBe(true);
    expect(Math.hypot(ana.x - at(460, 340, 'cellar').x, ana.y - 340)).toBeLessThan(80);
  });

  it('after the group has continued: at the checkpoint with 2 lives and everything', () => {
    const s = group('Ana', 'Ben');
    const ana = rich(s);
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'laser')];
    const mark = removeMember(s, 1, true)!;
    die(s, 0);
    run(s, AWAY_TICKS);
    expect(s.phase).toBe('lost');
    run(s, SHOP_INPUT_GUARD_TICKS);
    run(s, 1, { action: true });
    returnMember(s, mark, 'Ana');
    expect(ana).toMatchObject({ lives: 2, purse: 120, ...where(at(1200, 150)) });
    expect(ana.items).toHaveLength(5);
  });

  it('after it was started again: nobody is known any more', () => {
    const s = group('Ana', 'Ben');
    rich(s);
    const mark = removeMember(s, 1, true)!;
    startAdventure(s);
    expect([returnMember(s, mark, 'Ana'), s.away]).toEqual([null, []]);
  });

  it('not into a full group, and they are kept', () => {
    const s = group('Ana', 'Ben');
    const mark = removeMember(s, 1, true)!;
    for (const name of ['C', 'D', 'E']) addMember(s, name);
    expect([returnMember(s, mark, 'Ana'), s.away.length]).toEqual([null, 1]);
  });
});

describe('While someone is gone', () => {
  it('the adventure is not lost for 2 minutes when the last one alive reloads', () => {
    const s = group('Ana', 'Ben');
    die(s, 1);
    const mark = removeMember(s, 1, true)!;
    run(s, 20 * 60);
    expect(s.phase).toBe('playing');
    returnMember(s, mark, 'Ana');
    run(s);
    expect(s.phase).toBe('playing');
    removeMember(s, 1, true);
    run(s, AWAY_TICKS - 1);
    expect(s.phase).toBe('playing');
    run(s);
    expect(s.phase).toBe('lost');
  });

  it('is never complete while only the dead are here, also at the exit', () => {
    const s = group('Ana', 'Ben');
    put(s, 1, theWorld()!.exit);
    die(s, 1);
    removeMember(s, 1, true);
    run(s, 600);
    expect(s.phase).toBe('playing');
  });

  it('is lost at once after Leave, and goes on when the living one joins again', () => {
    const s = group('Ana', 'Ben');
    die(s, 1);
    const mark = removeMember(s, 1)!;
    expect(s.phase).toBe('lost');
    returnMember(s, mark, 'Ana');
    run(s);
    expect([s.phase, s.players.map((m) => m.out)]).toEqual(['playing', [true, false]]);
  });

  it('nobody waits for them at the exit', () => {
    const s = group('Ana', 'Ben');
    removeMember(s, 1, true);
    put(s, 0, theWorld()!.exit);
    run(s);
    expect(s.phase).toBe('complete');
  });

  it('the last one to go keeps everything, and time stands still', () => {
    const s = group('Ana');
    const ana = rich(s);
    const mark = removeMember(s, 1)!;
    const { runTicks } = s;
    for (let i = 0; i < 100; i++) step(s, []);
    expect([s.runTicks, s.dropped, s.away[0]!.ticks]).toEqual([runTicks, [], AWAY_TICKS]);
    expect(returnMember(s, mark, 'Ana')!.items).toBe(ana.items);
  });

  it('someone new begins at the start point, in the adventure as it is', () => {
    const s = group('Ana', 'Ben');
    put(s, 0, at(600, 600));
    run(s, 100);
    open(s, [0]);
    for (const slot of [1, 2]) removeMember(s, slot, true);
    addMember(s, 'Cleo');
    expect(s).toMatchObject({ runTicks: 100, opened: [0] });
    expect(member(s, 0)).toMatchObject({ lives: 2, items: [] });
    expect(Math.hypot(member(s, 0).x - theWorld()!.start.x, member(s, 0).y - theWorld()!.start.y)).toBeLessThan(61);
  });

  it.each(['lost', 'complete'] as const)('someone new sees the %s screen', (phase) => {
    const s = group('Ana');
    s.phase = phase;
    removeMember(s, 1, true);
    addMember(s, 'Cleo');
    expect(s.phase).toBe(phase);
  });

  it('browsers hear only the names, and only for the first 2 minutes', () => {
    const s = group('Ana', 'Ben', 'Cy');
    removeMember(s, 3);
    expect(toSnapshot(s).awayNames).toBeUndefined();
    removeMember(s, 1, true);
    expect(toSnapshot(s)).toMatchObject({ awayNames: ['Ana'] });
    expect(toSnapshot(s)).not.toHaveProperty('away');
    run(s, AWAY_TICKS);
    expect(toSnapshot(s).awayNames).toBeUndefined();
  });
});

it('giving someone up leaves all but buffs and crafted things on the ground', () => {
  const s = group('Ana', 'Ben');
  rich(s);
  giveUp(s, removeMember(s, 1, true)!);
  expect([s.away, s.coins.map((c) => c.value), s.dropped.map((d) => itemOf(d.item)!.kind)]).toEqual([[], [120], ['key', 'dynamite', 'letter', 'heart', 'ring-cannon']]);
});

it('everyone has 5 minutes to join an adventure that was saved', () => {
  const s = group('Ana', 'Ben', 'Cy');
  const key = rich(s);
  removeMember(s, 3);
  const marks = awaitEveryone(s);
  expect([s.players, [...marks.keys()], s.away.map((a) => a.ticks)]).toEqual([[], [1, 2], [0, RESTORED_TICKS, RESTORED_TICKS]]);
  expect(returnMember(s, marks.get(1)!, 'Ana')!.items).toBe(key.items);
});
