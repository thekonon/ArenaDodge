import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { resume, unpackAdventure } from '../adventure/save';
import { ARRIVAL_SAFETY_TICKS } from '../adventure/lives';
import { enemy, exit, marked, roomFile, start, teleport } from '../adventure/testRooms';
import { theWorld, useRooms, worldMistakes } from '../adventure/theWorld';
import type { GameState } from '../game/types';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { SoloPut } from '../net/adventureMessages';
import type { SaveResult } from './api';
import { createSoloSaver, SAVE_EVERY_TICKS, SAVED_TEXT, UNSAVED_TEXT } from './soloSaver';

let puts: (SoloPut & { closing: boolean })[];
let ended: string[];
let answer: SaveResult;
let waiting: (() => void)[] | null;
let s: GameState;
beforeEach(() => {
  useRooms({
    hall: roomFile(1920, 1280, [start(200, 1000), exit(1700, 1100), teleport('T1', 150, 150, 'laser/T1'), teleport('T5', 1200, 150)], {}, 'Hall'),
    laser: roomFile(1920, 1280, [marked(teleport('T1', 150, 150, 'hall/T5')), enemy('laser-boss', 1400, 640, 100)], {}, 'Observatory'),
  });
  expect(worldMistakes()).toEqual([]);
  [puts, ended, answer, waiting] = [[], [], 'saved', null];
  s = createAdventure(1, undefined, 'solo', 'hard');
});
afterEach(() => useRooms(null));

const saver = () =>
  createSoloSaver({
    async saveSolo(put, closing) {
      puts.push(JSON.parse(JSON.stringify({ ...put, closing })) as (typeof puts)[number]);
      if (waiting) await new Promise<void>((r) => waiting!.push(r));
      return answer;
    },
    endSolo: (ticket) => (ended.push(ticket), Promise.resolve()),
  });
const settle = () => new Promise((r) => setTimeout(r, 0));
const play = async (one: ReturnType<typeof saver>, ticks: number) => {
  for (let t = 0; t < ticks; t++) one.tick(s);
  await settle();
};

describe('The solo adventure is saved', () => {
  it('at once, every 5 seconds, and when its phase changes', async () => {
    const one = saver();
    one.begin(true, false);
    await play(one, 1);
    expect(puts.map((p) => [p.n, p.begins])).toEqual([[1, 'new']]);
    for (let i = 0; i < 3; i++) await play(one, SAVE_EVERY_TICKS);
    expect(puts.map((p) => [p.n, p.begins])).toEqual([[1, 'new'], [2, undefined], [3, undefined], [4, undefined]]);
    expect(new Set(puts.map((p) => p.ticket)).size).toBe(1);
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'laser')];
    s.phase = 'lost';
    await play(one, 1);
    await play(one, 5 * SAVE_EVERY_TICKS);
    expect(puts.map((p) => (p.save.state as GameState).phase)).toEqual(['playing', 'playing', 'playing', 'playing', 'lost']);
    expect([puts[4]!.summary.difficulty, one.note]).toEqual(['hard', SAVED_TEXT]);
  });

  it('never twice at a time, and then the newest state', async () => {
    const one = saver();
    waiting = [];
    one.begin(true, false);
    await play(one, 3 * SAVE_EVERY_TICKS);
    expect(puts).toHaveLength(1);
    s.runTicks = 999;
    waiting.shift()!();
    await settle();
    await play(one, 1);
    expect((puts[1]!.save.state as GameState).runTicks).toBe(999);
  });

  it('once more on closing the page, whatever is on its way', async () => {
    const one = saver();
    waiting = [];
    one.begin(true, true);
    await play(one, 1);
    void one.now(s, true);
    expect(puts.map((p) => [p.n, p.begins, p.closing])).toEqual([[1, 'replace', false], [2, 'replace', true]]);
  });

  it('not for a guest', async () => {
    const one = saver();
    one.begin(false, false);
    await play(one, 2 * SAVE_EVERY_TICKS);
    await one.now(s, true);
    expect([puts, one.note]).toEqual([[], UNSAVED_TEXT.guest]);
  });

  it('again once the server is back', async () => {
    const one = saver();
    answer = 'offline';
    one.begin(true, false);
    for (let i = 0; i < 12; i++) await play(one, SAVE_EVERY_TICKS);
    expect([one.note, puts.every((p) => p.begins === 'new')]).toEqual([UNSAVED_TEXT.offline, true]);
    answer = 'saved';
    await play(one, SAVE_EVERY_TICKS);
    await play(one, SAVE_EVERY_TICKS);
    expect([one.note, puts.at(-1)!.begins]).toEqual([SAVED_TEXT, undefined]);
  });

  it.each(['elsewhere', 'exists', 'signedOut'] as const)('no more when the server says %s', async (why) => {
    const one = saver();
    answer = why;
    one.goOn('t');
    await play(one, 3 * SAVE_EVERY_TICKS);
    await play(one, 3 * SAVE_EVERY_TICKS);
    expect([puts.length, one.note]).toEqual([1, UNSAVED_TEXT[why]]);
  });

  it.each(['complete', 'lost'] as const)('until it is %s for good; starting again is a new one', async (phase) => {
    const one = saver();
    one.begin(true, false);
    await play(one, 1);
    s.phase = phase;
    await play(one, 2 * SAVE_EVERY_TICKS);
    expect([ended, puts.length]).toEqual([[puts[0]!.ticket], 1]);
    s.phase = 'playing';
    await play(one, 1);
    expect(puts[1]).toMatchObject({ n: 1, begins: 'new' });
    expect(puts[1]!.ticket).not.toBe(puts[0]!.ticket);
  });
});

describe('Continuing a solo adventure', () => {
  const again = async (rank = 3) => {
    const one = saver();
    one.begin(true, false);
    await play(one, 1);
    return resume(unpackAdventure(puts[0]!.save)!, rank);
  };

  it('has everything as it was, with the rank of now', async () => {
    Object.assign(member(s, 0), { x: 700, y: 700, lives: 3, fullLives: 5, purse: 120, items: [1003], invulnerableTicks: 0 });
    s.runTicks = 750 * 60;
    const before = structuredClone(s);
    const t = await again();
    expect(t.players[0]).toEqual({ ...before.players[0], rank: 3, invulnerableTicks: ARRIVAL_SAFETY_TICKS });
    expect({ ...t, players: [], shooters: [] }).toEqual({ ...before, players: [], shooters: [] });
  });

  it('in a boss fight: with the boss as it was, and no hit in the first second', async () => {
    const room = theWorld()!.rooms.find((r) => r.id === 'laser')!;
    Object.assign(member(s, 0), { x: room.x + 300, y: 640, lives: 2, invulnerableTicks: 0 });
    for (let t = 0; t < 60; t++) step(s, input());
    s.bosses[0]!.hp = 50;
    const t = await again();
    expect(t.bosses).toEqual(s.bosses);
    for (let i = 0; i < ARRIVAL_SAFETY_TICKS - 1; i++) {
      t.shooterShots = [{ x: t.players[0]!.x, y: t.players[0]!.y, vx: 1, vy: 0 }];
      step(t, input());
    }
    expect(t.players[0]!.lives).toBe(2);
  });

  it('on the lost screen: shows it again with the same continues', async () => {
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'laser')];
    Object.assign(s, { phase: 'lost', continues: 0 });
    Object.assign(member(s, 0), { out: true, lives: 0 });
    const t = await again();
    step(t, input());
    expect([t.phase, t.continues, t.players[0]!.out]).toEqual(['lost', 0, true]);
  });
});
