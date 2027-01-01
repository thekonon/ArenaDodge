/// <reference types="node" />
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../src/adventure/save';
import { worldPrint } from '../src/adventure/theWorld';
import type { SavedAdventures } from '../src/net/adventureMessages';
import { ERRORS } from '../src/net/accountMessages';
import { FailureLimiter, FAILURE_WINDOW_MS, MAX_FAILURES } from './api';
import { startServer, type RunningServer } from './app';

let root: string;
let server: RunningServer;
const url = (path: string) => `http://127.0.0.1:${server.port}${path}`;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'arena-api-'));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist', 'index.html'), '<!doctype html><title>game</title>');
  server = await startServer({ port: 0, host: '127.0.0.1', distDir: join(root, 'dist'), dataDir: join(root, 'data'), log: () => {}, saveDebounceMs: 1 });
});
afterEach(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
});

async function call(path: string, body?: unknown, token?: string, method = 'POST') {
  const res = await fetch(url(path), {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const ana = { nickname: 'Ana', email: 'ana@example.com', password: 'correct horse' };

describe('account API', () => {
  it('register, me, solo run, sign out, sign in', async () => {
    const reg = await call('/api/register', ana);
    expect(reg.status).toBe(201);
    expect(reg.body.account).toEqual({ nickname: 'Ana', email: 'ana@example.com', totalScore: 0, rank: 0 });
    const token = reg.body.token as string;
    expect((await call('/api/me', undefined, token, 'GET')).body.account.nickname).toBe('Ana');
    const run = await call('/api/solo-run', { score: 45_600 }, token);
    expect(run.body.account).toMatchObject({ totalScore: 45_600, rank: 2 });
    expect((await call('/api/sign-out', undefined, token)).status).toBe(204);
    expect((await call('/api/me', undefined, token, 'GET')).status).toBe(401);
    const back = await call('/api/sign-in', { login: 'ANA@example.com', password: 'correct horse' });
    expect(back.status).toBe(200);
    expect(back.body.account.totalScore).toBe(45_600);
  });

  it('error codes', async () => {
    await call('/api/register', ana);
    expect(await call('/api/register', { ...ana, email: 'x@y.zz' })).toEqual({ status: 409, body: { error: ERRORS.nicknameTaken } });
    expect(await call('/api/register', { ...ana, nickname: 'Bea', password: 'short' })).toEqual({ status: 400, body: { error: ERRORS.passwordShort } });
    expect(await call('/api/sign-in', { login: 'Ana', password: 'nope nope' })).toEqual({ status: 401, body: { error: ERRORS.wrongLogin } });
    expect((await call('/api/me', undefined, undefined, 'GET')).status).toBe(401);
    expect((await call('/api/solo-run', { score: 5 })).status).toBe(401);
    expect((await call('/api/nothing', {})).status).toBe(404);
  });

  it('refuses bodies that are too big or not JSON', async () => {
    expect((await call('/api/register', { ...ana, nickname: 'x'.repeat(5000) })).status).toBe(400);
    expect((await call('/api/register', '{nope')).status).toBe(400);
    expect((await call('/api/register', '[1,2]')).status).toBe(400);
  });

  it.each([[-1], [1.5], [10_000_001], ['100']])('a solo score of %s is refused', async (score) => {
    const { body } = await call('/api/register', ana);
    expect((await call('/api/solo-run', { score }, body.token)).status).toBe(400);
  });

  it('the 11th failed sign-in is refused, even with the right password', async () => {
    await call('/api/register', ana);
    for (let i = 0; i < MAX_FAILURES; i++) expect((await call('/api/sign-in', { login: 'Ana', password: `wrong ${i}x` })).status).toBe(401);
    expect(await call('/api/sign-in', { login: 'Ana', password: 'correct horse' })).toEqual({ status: 429, body: { error: ERRORS.tooMany } });
  }, 20_000);

  it('never serves the accounts file', async () => {
    await call('/api/register', ana);
    server.accounts.flush();
    expect(existsSync(join(root, 'data', 'accounts.json'))).toBe(true);
    for (const path of ['/accounts.json', '/data/accounts.json', '/../data/accounts.json', '/%2e%2e/data/accounts.json']) {
      const res = await fetch(url(path));
      expect(await res.text()).not.toContain('ana@example.com');
    }
  });
});

describe('failure limiter', () => {
  it('forgets failures after 10 minutes', () => {
    let now = 0;
    const limiter = new FailureLimiter(() => now);
    for (let i = 0; i < MAX_FAILURES; i++) limiter.fail('1.2.3.4');
    expect(limiter.blocked('1.2.3.4')).toBe(true);
    expect(limiter.blocked('5.6.7.8')).toBe(false);
    now = FAILURE_WINDOW_MS + 1;
    expect(limiter.blocked('1.2.3.4')).toBe(false);
  });
});

describe('saved adventures', () => {
  const T = (c: string) => c.repeat(32);
  const put = (ticket: string, n: number, more: object = {}, size = 10) => ({
    ticket, n, summary: { version: SAVE_VERSION, world: worldPrint(), difficulty: 'hard', room: 'Cellar', seconds: 750 }, save: { n, x: 'x'.repeat(size) }, ...more,
  });
  const solo = '/api/adventures/solo';
  const save = (token: string | undefined, body: unknown) => call(solo, body, token, 'PUT');
  const list = async (token: string) => (await call('/api/adventures', undefined, token, 'GET')).body as SavedAdventures;
  const user = async (nickname = 'Ana') => (await call('/api/register', { ...ana, nickname, email: `${nickname}@example.com` })).body.token as string;

  it('are saved, listed, continued and ended, each account its own', async () => {
    const token = await user();
    const other = await user('Ben');
    expect(await list(token)).toEqual({ solo: null, group: null });
    expect((await save(token, put(T('a'), 1, { begins: 'new' }))).status).toBe(204);
    expect((await list(token)).solo).toMatchObject({ difficulty: 'hard', room: 'Cellar', seconds: 750 });
    expect(await list(other)).toEqual({ solo: null, group: null });
    expect((await call(`${solo}/continue`, {}, other)).status).toBe(404);
    const went = (await call(`${solo}/continue`, {}, token)).body;
    expect(went.save.n).toBe(1);
    // Only who continued it last can save and end it.
    expect(await save(token, put(T('a'), 2))).toEqual({ status: 409, body: { why: 'elsewhere' } });
    expect((await save(token, put(went.ticket, 1))).status).toBe(204);
    await call(solo, { ticket: T('a') }, token, 'DELETE');
    expect((await list(token)).solo).not.toBeNull();
    await call(solo, { ticket: went.ticket }, token, 'DELETE');
    expect((await list(token)).solo).toBeNull();
    expect((await save(token, put(went.ticket, 2))).body).toEqual({ why: 'elsewhere' });
  });

  it('need a sign-in', async () => {
    for (const [path, method, body] of [['/api/adventures', 'GET', undefined], [solo, 'PUT', put(T('a'), 1)], [solo, 'DELETE', {}], [`${solo}/continue`, 'POST', {}]] as const) {
      expect((await call(path, body, undefined, method)).status).toBe(401);
      expect((await call(path, body, 'nonsense', method)).status).toBe(401);
    }
  });

  it('are replaced only by one that says so, or when they can not be used', async () => {
    const token = await user();
    await save(token, put(T('a'), 5, { begins: 'new' }));
    expect((await save(token, put(T('b'), 1, { begins: 'new' }))).body).toEqual({ why: 'exists' });
    expect((await save(token, put(T('b'), 1, { begins: 'replace' }))).status).toBe(204);
    expect((await save(token, put(T('a'), 6))).body).toEqual({ why: 'elsewhere' });
    const old = put(T('b'), 2);
    await save(token, { ...old, summary: { ...old.summary, version: 0 } });
    expect((await list(token)).solo!.version).toBe(0);
    expect((await save(token, put(T('c'), 1, { begins: 'new' }))).status).toBe(204);
  });

  it('a slow earlier save does not undo a later one', async () => {
    const token = await user();
    await save(token, put(T('a'), 3, { begins: 'new' }));
    expect((await save(token, put(T('a'), 2))).status).toBe(204);
    expect((await call(`${solo}/continue`, {}, token)).body.save.n).toBe(3);
  });

  it('may be up to 256 KB, other bodies still 4 KB, and nonsense is refused', async () => {
    const token = await user();
    expect((await save(token, put(T('a'), 1, { begins: 'new' }, 200_000))).status).toBe(204);
    expect((await save(token, put(T('a'), 2, {}, 300_000))).status).toBe(400);
    expect((await call('/api/solo-run', { score: 5, x: 'x'.repeat(5000) }, token)).status).toBe(400);
    for (const bad of [{}, [], '{', put('short', 1), put(T('a'), 0), put(T('a'), 2, { summary: {} }), put(T('a'), 2, { save: 'x' })]) expect((await save(token, bad)).status).toBe(400);
  });
});
