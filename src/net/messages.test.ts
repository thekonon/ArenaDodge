import { describe, expect, it } from 'vitest';
import { createInitialState } from '../game/state';
import { NO_INPUT } from '../game/types';
import { cleanName, GROUP_NAME_MAX, parseClientMessage, parseServerMessage, PLAYER_NAME_MAX, sanitizeInput, toSnapshot } from './messages';

describe('cleanName', () => {
  it('trims and squeezes spaces', () => {
    expect(cleanName('  Ana   B  ', 16)).toBe('Ana B');
  });
  it('strips control characters', () => {
    expect(cleanName('A\u0000n\u0007a\u202e', 16)).toBe('Ana');
  });
  it('rejects empty, too long and non-strings', () => {
    expect(cleanName('   ', 16)).toBeNull();
    expect(cleanName('x'.repeat(17), 16)).toBeNull();
    expect(cleanName('x'.repeat(16), 16)).toBe('x'.repeat(16));
    expect(cleanName(42, 16)).toBeNull();
  });
});

describe('parseClientMessage', () => {
  it('accepts well-formed messages', () => {
    expect(parseClientMessage('{"t":"hello","name":"Ana"}')).toEqual({ t: 'hello', name: 'Ana' });
    expect(parseClientMessage('{"t":"create","name":"Friday"}')).toEqual({ t: 'create', name: 'Friday' });
    expect(parseClientMessage('{"t":"join","groupId":"0b7e-12ab"}')).toEqual({ t: 'join', groupId: '0b7e-12ab' });
    expect(parseClientMessage('{"t":"leave"}')).toEqual({ t: 'leave' });
    expect(parseClientMessage('{"t":"input","input":{"up":true}}')).toEqual({ t: 'input', input: { ...NO_INPUT, up: true } });
  });

  it('rejects invalid JSON, unknown types and wrong field types', () => {
    expect(parseClientMessage('not json')).toBeNull();
    expect(parseClientMessage('[1,2]')).toBeNull();
    expect(parseClientMessage('null')).toBeNull();
    expect(parseClientMessage('{"t":"explode"}')).toBeNull();
    expect(parseClientMessage('{"t":"hello","name":7}')).toBeNull();
    expect(parseClientMessage('{"t":"join","groupId":"../../etc"}')).toBeNull();
    expect(parseClientMessage('{"t":"join"}')).toBeNull();
  });

  it('enforces the name limits', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'hello', name: 'x'.repeat(PLAYER_NAME_MAX + 1) }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'create', name: 'x'.repeat(GROUP_NAME_MAX) }))).not.toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'create', name: 'x'.repeat(GROUP_NAME_MAX + 1) }))).toBeNull();
  });

  it('rejects oversized messages', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'leave', pad: 'x'.repeat(5000) }))).toBeNull();
  });
});

describe('sanitizeInput', () => {
  it('clamps an aim outside the arena', () => {
    expect(sanitizeInput({ aim: { x: -50, y: 9999 } }).aim).toEqual({ x: 0, y: 640 });
  });
  it('drops a non-finite or wrongly typed aim', () => {
    expect(sanitizeInput({ aim: { x: 'a', y: 1 } }).aim).toBeNull();
    expect(sanitizeInput({ aim: { x: Infinity, y: 1 } }).aim).toBeNull();
  });
  it('treats wrongly typed flags as not pressed and ignores unknown fields', () => {
    const input = sanitizeInput({ fire: 'yes', up: 1, left: true, extra: { evil: true } });
    expect(input).toEqual({ ...NO_INPUT, left: true });
  });
  it('gives no input for non-objects', () => {
    expect(sanitizeInput(null)).toEqual(NO_INPUT);
    expect(sanitizeInput('up')).toEqual(NO_INPUT);
  });
});

describe('server messages', () => {
  it('parses known messages and rejects others', () => {
    expect(parseServerMessage('{"t":"error","message":"full"}')).toEqual({ t: 'error', message: 'full' });
    expect(parseServerMessage('{"t":"nope"}')).toBeNull();
    expect(parseServerMessage('{')).toBeNull();
  });
  it('snapshots leave out the RNG state', () => {
    const snap = toSnapshot(createInitialState(5));
    expect('rng' in snap).toBe(false);
    expect(snap.players).toHaveLength(1);
  });
});
