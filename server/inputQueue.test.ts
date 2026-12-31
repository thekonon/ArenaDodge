import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../src/game/constants';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { NO_INPUT, type InputState } from '../src/game/types';
import { GroupSession, MAX_WAITING_INPUTS } from './session';

/** A lone member in a run without enemies, and a way to send numbered inputs. */
function running() {
  const s = new GroupSession('g', 'Q', { ...DEFAULT_PROGRESS, cannons: [] }, 7);
  const slot = s.addMember('Ana')!;
  for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) s.tick();
  let n = 0;
  const send = (keys: Partial<InputState> = {}) => s.setInput(slot, { ...NO_INPUT, ...keys }, ++n);
  send({ action: true });
  s.tick();
  expect(s.inRun).toBe(true);
  s.state.enemies = [];
  return { s, slot, send, me: s.state.players[0]!, sent: () => n };
}

describe('Inputs are used in order', () => {
  it('three that arrive together are used on three ticks', () => {
    const { s, slot, send, me } = running();
    const { x, y } = me;
    send({ right: true });
    send({ down: true });
    send({ right: true });
    s.tick();
    expect([me.x, me.y, s.ack(slot)]).toEqual([x + 4, y, 2]);
    s.tick();
    expect([me.x, me.y, s.ack(slot)]).toEqual([x + 4, y + 4, 3]);
    s.tick();
    expect([me.x, me.y, s.ack(slot)]).toEqual([x + 8, y + 4, 4]);
  });

  it('while none arrives held keys stay held, and a press is not repeated', () => {
    const { s, send, me } = running();
    me.grenades = 2;
    const x = me.x;
    send({ right: true, grenade: true });
    for (let i = 0; i < 5; i++) s.tick();
    expect(me.x).toBe(x + 20);
    expect(me.grenades).toBe(1);
    send();
    s.tick();
    expect(me.x).toBe(x + 20);
  });

  it('sending twice as fast moves no further', () => {
    const { s, send, me } = running();
    const x = me.x;
    for (let i = 0; i < 60; i++) {
      send({ left: true });
      send({ left: true });
      s.tick();
    }
    expect(x - me.x).toBeLessThanOrEqual(240);
  });

  it('numbers that repeat or fall are ignored', () => {
    const { s, slot, me, sent } = running();
    const x = me.x;
    s.setInput(slot, { ...NO_INPUT, right: true }, sent());
    s.setInput(slot, { ...NO_INPUT, right: true }, 1);
    s.tick();
    expect(me.x).toBe(x);
    expect(s.waitingInputs(slot)).toBe(0);
  });

  it('a member who leaves and joins again counts from 1 again', () => {
    const { s, slot, send } = running();
    for (let i = 0; i < 4; i++) send();
    s.removeMember(slot);
    const again = s.addMember('Ana')!;
    expect(again).toBe(slot);
    expect([s.ack(again), s.waitingInputs(again)]).toEqual([0, 0]);
    s.setInput(again, NO_INPUT, 1);
    s.tick();
    expect(s.ack(again)).toBe(1);
  });
});

describe('Late inputs do not pile up', () => {
  it('after a stall at most a tenth of a second waits, and no press is lost', () => {
    const { s, slot, send, me, sent } = running();
    me.grenades = 2;
    for (let i = 0; i < 60; i++) send({ grenade: i === 10, right: true });
    expect(s.waitingInputs(slot)).toBe(MAX_WAITING_INPUTS);
    for (let i = 0; i < MAX_WAITING_INPUTS; i++) s.tick();
    expect(me.grenades).toBe(1);
    expect(s.ack(slot)).toBe(sent());
  });

  it('two steady seconds later inputs are used as soon as before', () => {
    const { s, slot, send } = running();
    for (let i = 0; i < 60; i++) send();
    for (let i = 0; i < 120; i++) {
      send();
      s.tick();
    }
    // At most one stays in hand for the next uneven moment.
    expect(s.waitingInputs(slot)).toBeLessThanOrEqual(1);
  });
});
