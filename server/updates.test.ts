import { describe, expect, it } from 'vitest';
import type { Boss, Shooter } from '../src/game/types';
import { noteSeen, shouldSend, UpdateClock, type Received } from './updates';

const run = { phase: 'playing', paused: false, bosses: [], shooters: [], frost: [], iceWalls: [] } satisfies Parameters<UpdateClock['due']>[0];
const pause = { ...run, paused: true };
const shop = { ...run, phase: 'shop' as const };

describe('When updates go out', () => {
  it('20 a second in a run and 60 in the shop and pause shop', () => {
    const count = (state: Parameters<UpdateClock['due']>[0]) => {
      const c = new UpdateClock();
      return Array.from({ length: 60 }, () => c.due(state, 1)).filter(Boolean).length;
    };
    expect([count(run), count(pause), count(shop)]).toEqual([20, 60, 60]);
  });

  it('at once when the shop opens or closes, and after several ticks in one go', () => {
    const c = new UpdateClock();
    expect([c.due(run, 1), c.due(run, 1), c.due(pause, 1), c.due(run, 1), c.due(run, 1), c.due(run, 5)]).toEqual([true, false, true, true, false, true]);
  });
});

it('sends an update at once when a boss begins an attack, and none more while it goes on', () => {
  const boss = (id: number, attack: boolean): Boss => ({ id, x: 0, y: 0, hp: 9, maxHp: 9, shotTicks: 9, attack: attack ? { ticks: 90, angle: 0 } : null });
  const c = new UpdateClock();
  const due = (...attacks: boolean[]) => c.due({ ...run, bosses: attacks.map((a, id) => boss(id, a)) }, 1);
  expect([due(false, false), due(true, false), due(true, false), due(true, true), due(true, true), due(true, true), due(true, true)]).toEqual([true, true, false, true, false, false, true]);
});

it('sends an update at once for each charge in a row, and for lasers beside another attack', () => {
  const c = new UpdateClock();
  const due = (attack: Boss['attack'], lasers: Boss['lasers'] = null) => c.due({ ...run, bosses: [{ id: 1, x: 0, y: 0, hp: 9, maxHp: 9, shotTicks: 9, attack, lasers }] }, 1);
  const charge = (left?: number, stage: 'marked' | 'stunned' = 'marked') => ({ ticks: 60, angle: 0, what: 'charge', stage, ...(left ? { left } : {}) }) as const;
  expect([due(null), due(charge(2)), due(charge(2)), due(charge(1)), due(charge(1)), due(charge()), due(charge()), due(charge(0, 'stunned'), charge()), due(charge(0, 'stunned'), charge())]).toEqual([true, true, false, true, false, true, false, true, false]);
  const wave = (left: number) => ({ ticks: 60, angle: 0, what: 'wave', left }) as const;
  expect([due(null), due(wave(1)), due(wave(0)), due(wave(0))]).toEqual([false, true, false, false]);
});

it('sends an update at once when a sentry or bomber begins an attack', () => {
  const sentry = (id: number, attack: boolean): Shooter => ({ id, kind: 'sentry', x: 0, y: 0, hp: 1, shotTicks: 9, attack: attack ? { ticks: 90, angle: 0 } : null });
  const c = new UpdateClock();
  const due = (...attacks: boolean[]) => c.due({ ...run, shooters: attacks.map((a, id) => sentry(id, a)) }, 1);
  expect([due(false, false), due(false, true), due(false, true), due(true, true), due(true, true)]).toEqual([true, true, false, true, false]);
});

describe('Slow connections', () => {
  /** Sends 20 updates a second for 10 s; the browser reports each one `lag(at)` ms after it was sent. */
  function send(lag: (at: number) => number): number[] {
    const r: Received = { sentAt: 0, seen: null };
    const reports: { due: number; at: number }[] = [];
    const sent: number[] = [];
    for (let at = 1000; at <= 11_000; at += 50) {
      while (reports[0] && reports[0].due <= at) noteSeen(r, reports.shift()!.at);
      if (!shouldSend(r, at)) continue;
      r.sentAt = at;
      sent.push(at);
      reports.push({ due: at + lag(at), at });
    }
    return sent;
  }

  it('a fast member gets every update', () => {
    expect(send(() => 200)).toHaveLength(201);
  });

  it('a member seconds behind gets about one a second, and all again once caught up', () => {
    const sent = send((at) => (at < 6000 ? 3000 : 50));
    const between = (a: number, b: number) => sent.filter((t) => t >= a && t < b).length;
    expect(between(5000, 9000)).toBeLessThanOrEqual(6);
    expect(between(10_000, 11_000)).toBe(20);
  });

  it('nothing is held back from an old page, which reports nothing', () => {
    expect(shouldSend({ sentAt: 5000, seen: null }, 5050)).toBe(true);
  });

  it('a report never goes back, and one from the future is refused', () => {
    const r: Received = { sentAt: 500, seen: 400 };
    expect([noteSeen(r, 300), r.seen, noteSeen(r, 501), r.seen, noteSeen(r, 500), r.seen]).toEqual([true, 400, false, 400, true, 500]);
  });
});

it('sends an update at once when a mage marks a circle, and none more for it', () => {
  const c = new UpdateClock();
  const due = (...frost: { x: number; y: number; ticks: number }[]) => c.due({ ...run, frost }, 1);
  expect([due(), due(), due({ x: 5, y: 5, ticks: 0 }), due({ x: 5, y: 5, ticks: 1 }), due({ x: 5, y: 5, ticks: 2 })]).toEqual([true, false, true, false, false]);
});
