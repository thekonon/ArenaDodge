import { theWorld } from '../adventure/theWorld';
import { maxMapSize } from '../game/maps';
import { describe, expect, it } from 'vitest';
import { createInitialState } from '../game/state';
import { spawnWave } from '../game/enemies';
import { groupPlayingState } from '../game/testUtils';
import { NO_INPUT } from '../game/types';
import { heldInput, mergeInputs } from './inputs';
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
    expect(parseClientMessage('{"t":"hello","name":"Ana","role":"mage"}')).toEqual({ t: 'hello', name: 'Ana', role: 'mage' });
    for (const role of ['wizard', 'constructor', 3, null]) expect(parseClientMessage(JSON.stringify({ t: 'hello', name: 'Ana', role }))).toEqual({ t: 'hello', name: 'Ana', role: 'hunter' });
    expect(parseClientMessage('{"t":"create","name":"Friday"}')).toEqual({ t: 'create', name: 'Friday', map: 'divide', game: 'survival', difficulty: 'easy' });
    expect(parseClientMessage('{"t":"create","name":"Friday","map":"ruins"}')).toEqual({ t: 'create', name: 'Friday', map: 'ruins', game: 'survival', difficulty: 'easy' });
    expect(parseClientMessage('{"t":"create","name":"Friday","game":"adventure"}')).toMatchObject({ game: 'adventure' });
    // An unknown mode is Survival.
    expect(parseClientMessage('{"t":"create","name":"Friday","game":7}')).toMatchObject({ game: 'survival' });
    for (const [sent, got] of [['medium', 'medium'], ['hard', 'hard'], ['easy', 'easy'], ['HARD', 'easy'], ['constructor', 'easy'], [3, 'easy'], [null, 'easy']]) {
      expect(parseClientMessage(JSON.stringify({ t: 'create', name: 'Friday', game: 'adventure', difficulty: sent }))).toMatchObject({ difficulty: got });
    }
    // An unknown map is not an error: the group gets Divide.
    expect(parseClientMessage('{"t":"create","name":"Friday","map":"__proto__"}')).toEqual({ t: 'create', name: 'Friday', map: 'divide', game: 'survival', difficulty: 'easy' });
    expect(parseClientMessage('{"t":"join","groupId":"0b7e-12ab"}')).toEqual({ t: 'join', groupId: '0b7e-12ab' });
    expect(parseClientMessage('{"t":"leave"}')).toEqual({ t: 'leave' });
    expect(parseClientMessage('{"t":"input","input":{"up":true}}')).toEqual({ t: 'input', input: { ...NO_INPUT, up: true } });
  });

  it('an input carries its number and the newest update seen; nonsense in either drops it', () => {
    const parse = (extra: string) => parseClientMessage(`{"t":"input","input":{}${extra}}`);
    expect(parse(',"n":3,"seen":120.5')).toEqual({ t: 'input', input: { ...NO_INPUT }, n: 3, seen: 120.5 });
    expect(parse('')).toEqual({ t: 'input', input: { ...NO_INPUT } });
    for (const n of ['0', '-1', '1.5', '"3"', 'null', '1e300']) expect(parse(`,"n":${n}`), n).toBeNull();
    for (const seen of ['"3"', 'null', '1e999', '{}']) expect(parse(`,"n":1,"seen":${seen}`), seen).toBeNull();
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
  it('takes item numbers and coins to drop, at most 8, and nothing else', () => {
    expect(sanitizeInput({ drop: [3, 'coins', 1005, 0, 3] }).drop).toEqual([3, 'coins', 1005, 0, 3]);
    expect(sanitizeInput({ drop: [-1, 1.5, '3', null, NaN, 'Coins', [3], {}] })).not.toHaveProperty('drop');
    for (const drop of [3, 'coins', { 0: 3 }, null, []]) expect(sanitizeInput({ drop })).not.toHaveProperty('drop');
    expect(sanitizeInput({ drop: Array(5000).fill(1) }).drop).toHaveLength(8);
  });

  it('takes words for gear, at most 8, and nothing else', () => {
    expect(sanitizeInput({ gear: ['fit', 'next', 'wear:leather-cap', 'out:pistol'] }).gear).toEqual(['fit', 'next', 'wear:leather-cap', 'out:pistol']);
    expect(sanitizeInput({ gear: [3, null, '', 'wear:', 'WEAR:x', 'wear:' + 'x'.repeat(21), 'wear:a b', ['fit'], {}] })).not.toHaveProperty('gear');
    for (const gear of ['fit', 3, null, [], { 0: 'fit' }]) expect(sanitizeInput({ gear })).not.toHaveProperty('gear');
    expect(sanitizeInput({ gear: Array(5000).fill('fit') }).gear).toHaveLength(8);
    const [one, two] = [sanitizeInput({ gear: ['fit'] }), sanitizeInput({ gear: ['next'], right: true })];
    expect(mergeInputs(one, two).gear).toEqual(['fit', 'next']);
    expect(heldInput(two)).not.toHaveProperty('gear');
  });

  it('merged inputs keep every drop in order, and a held one none', () => {
    const one = sanitizeInput({ drop: [1] });
    const two = sanitizeInput({ drop: [1, 'coins'], right: true });
    const none = sanitizeInput({});
    expect(mergeInputs(one, two).drop).toEqual([1, 1, 'coins']);
    expect([mergeInputs(one, none).drop, mergeInputs(none, one).drop, mergeInputs(none, none).drop]).toEqual([[1], [1], undefined]);
    expect(heldInput(two)).toEqual({ ...none, right: true });
  });

  it.each(['teleport', 'buy6', 'buy7', 'buy9', 'buy0', 'turret', 'turretTap', 'rotate', 'place'] as const)('keeps the %s press only when exactly true', (flag) => {
    expect(sanitizeInput({ [flag]: true })[flag]).toBe(true);
    expect(sanitizeInput({ [flag]: 1 })[flag]).toBe(false);
    expect(sanitizeInput({})[flag]).toBe(false);
  });

  it('keeps the pause press only when exactly true', () => {
    expect(sanitizeInput({ pause: true }).pause).toBe(true);
    expect(sanitizeInput({ pause: 'yes' }).pause).toBe(false);
    expect(sanitizeInput({}).pause).toBe(false);
  });

  it('keeps the grenade press only when exactly true', () => {
    expect(sanitizeInput({ grenade: true }).grenade).toBe(true);
    expect(sanitizeInput({ grenade: 1 }).grenade).toBe(false);
    expect(sanitizeInput({}).grenade).toBe(false);
  });

  it('keeps the laser press only when exactly true', () => {
    expect(sanitizeInput({ laser: true }).laser).toBe(true);
    expect(sanitizeInput({ laser: 'yes' }).laser).toBe(false);
    expect(sanitizeInput({}).laser).toBe(false);
  });

  it('accepts auto-fire only when exactly true', () => {
    expect(sanitizeInput({ autoFire: true }).autoFire).toBe(true);
    expect(sanitizeInput({ autoFire: 1 }).autoFire).toBe(false);
    expect(sanitizeInput({ autoFire: 'yes' }).autoFire).toBe(false);
    expect(sanitizeInput({}).autoFire).toBe(false);
  });

  it('clamps an aim outside the largest map', () => {
    expect(sanitizeInput({ aim: { x: -50, y: 9999 } }).aim).toEqual({ x: 0, y: maxMapSize().height });
    expect(sanitizeInput({ aim: { x: 2500, y: 1700 } }).aim).toEqual({ x: 2500, y: 1700 });
    expect(sanitizeInput({ aim: { x: 1e9, y: -1 } }).aim).toEqual({ x: maxMapSize().width, y: 0 });
    // At least Canyon's width and Ruins' height, or more in a larger adventure world.
    expect(maxMapSize().width).toBeGreaterThanOrEqual(4800);
    expect(maxMapSize().height).toBeGreaterThanOrEqual(2560);
    expect(maxMapSize().width).toBeGreaterThanOrEqual(theWorld()!.width);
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
  it('a wave-3 group snapshot carries the shooters and their shots to the client', () => {
    const state = groupPlayingState(2);
    state.wave = 3;
    spawnWave(state);
    state.shooterShots = [{ x: 300, y: 200, vx: 150, vy: 0 }];
    const parsed = parseServerMessage(JSON.stringify({ t: 'snap', you: 1, ack: 0, at: 0, state: toSnapshot(state) }));
    if (parsed?.t !== 'snap') throw new Error('not a snapshot');
    expect(parsed.state.shooters).toEqual(state.shooters);
    expect(parsed.state.shooters.length).toBeGreaterThan(0);
    expect(parsed.state.shooterShots).toEqual([{ x: 300, y: 200, vx: 150, vy: 0 }]);
  });

  it('snapshots leave out the RNG state', () => {
    const snap = toSnapshot(createInitialState(5));
    expect('rng' in snap).toBe(false);
    expect(snap.players).toHaveLength(1);
  });
});

describe('touch sticks in inputs', () => {
  it('keeps a movement stick up to full strength and rescales a longer one', () => {
    expect(sanitizeInput({ move: { x: 0.3, y: -0.4 } }).move).toEqual({ x: 0.3, y: -0.4 });
    const long = sanitizeInput({ move: { x: 30, y: 40 } }).move!;
    expect(long.x).toBeCloseTo(0.6, 9);
    expect(long.y).toBeCloseTo(0.8, 9);
  });

  it('drops a non-finite or wrongly typed movement stick', () => {
    expect(sanitizeInput({ move: { x: NaN, y: 0 } }).move).toBeNull();
    expect(sanitizeInput({ move: { x: '1', y: 0 } }).move).toBeNull();
    expect(sanitizeInput({ move: [1, 0] }).move).toBeNull();
  });

  it('drops an aim stick that points nowhere', () => {
    expect(sanitizeInput({ aimDir: { x: 0, y: 0 } }).aimDir).toBeNull();
    expect(sanitizeInput({ aimDir: { x: Infinity, y: 0 } }).aimDir).toBeNull();
    // Huge but finite is still a direction (the rules normalise it).
    expect(sanitizeInput({ aimDir: { x: 1e308, y: 1e308 } }).aimDir).toEqual({ x: 1e308, y: 1e308 });
    expect(sanitizeInput({ aimDir: { x: 0, y: -2 } }).aimDir).toEqual({ x: 0, y: -2 });
  });

  it('an input without the sticks has them null, as before', () => {
    expect(sanitizeInput({ up: true })).toEqual({ ...NO_INPUT, up: true });
  });
});

describe('sign-ins in messages', () => {
  it('reads a browser key, restoring and replacing, and drops malformed keys', () => {
    const key = '0123456789abcdef'.repeat(2);
    expect(parseClientMessage(JSON.stringify({ t: 'hello', name: 'Ana', browser: key }))).toEqual({ t: 'hello', name: 'Ana', browser: key });
    for (const browser of ['short', key.toUpperCase(), `${key}0`, 5, null, {}]) expect(parseClientMessage(JSON.stringify({ t: 'hello', name: 'Ana', browser }))).toEqual({ t: 'hello', name: 'Ana' });
    expect(parseClientMessage('{"t":"restore","id":"x"}')).toEqual({ t: 'restore' });
    expect(parseClientMessage('{"t":"create","name":"Q","game":"adventure","replace":true}')).toMatchObject({ replace: true });
    expect(parseClientMessage('{"t":"create","name":"Q","game":"adventure","replace":1}')).not.toHaveProperty('replace');
  });

  it('keeps a well-formed token on hello and drops a malformed one', () => {
    expect(parseClientMessage('{"t":"hello","name":"Ana","token":"abc_DEF-123"}')).toEqual({ t: 'hello', name: 'Ana', token: 'abc_DEF-123' });
    expect(parseClientMessage('{"t":"hello","name":"Ana","token":"no spaces!"}')).toEqual({ t: 'hello', name: 'Ana' });
    expect(parseClientMessage(JSON.stringify({ t: 'hello', name: 'Ana', token: 'a'.repeat(101) }))).toEqual({ t: 'hello', name: 'Ana' });
  });

  it('reads the account message', () => {
    const account = { nickname: 'Ana', email: 'ana@example.com', totalScore: 45_600, rank: 2 };
    expect(parseServerMessage(JSON.stringify({ t: 'account', account }))).toEqual({ t: 'account', account });
  });
});
