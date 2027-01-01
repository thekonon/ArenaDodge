import { describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { packAdventure, summaryOf } from '../adventure/save';
import { createAccountApi, SESSION_KEY } from './api';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const ana = { nickname: 'Ana', email: 'ana@example.com', totalScore: 0, rank: 0 };

describe('account api', () => {
  it('keeps the token from a sign-in and sends it after', async () => {
    const storage = memoryStorage();
    const seen: (string | null)[] = [];
    const fetchFn = (async (_path: string, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get('authorization'));
      return seen.length === 1 ? json(200, { token: 'tok_1', account: ana }) : json(200, { account: { ...ana, totalScore: 900 } });
    }) as typeof fetch;
    const api = createAccountApi(storage, fetchFn);
    expect(await api.signIn('Ana', 'correct horse')).toEqual({ kind: 'ok', account: ana });
    expect(storage.m.get(SESSION_KEY)).toBe('tok_1');
    const run = await api.soloRun(900);
    expect(run.kind === 'ok' && run.account.totalScore).toBe(900);
    expect(seen).toEqual([null, 'Bearer tok_1']);
  });

  it('reports an unreachable server as offline', async () => {
    const api = createAccountApi(null, (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch);
    expect(await api.me()).toEqual({ kind: 'offline' });
  });

  it('forgets a sign-in the server no longer knows, and passes on error messages', async () => {
    const storage = memoryStorage();
    storage.setItem(SESSION_KEY, 'old');
    const api = createAccountApi(storage, (async () => json(401, { error: 'Please sign in.' })) as typeof fetch);
    expect(await api.me()).toEqual({ kind: 'error', status: 401, message: 'Please sign in.' });
    expect(api.token).toBeNull();
    expect(storage.m.has(SESSION_KEY)).toBe(false);
  });

  it('signs out here even when the server cannot be reached', async () => {
    const storage = memoryStorage();
    storage.setItem(SESSION_KEY, 'tok');
    const api = createAccountApi(storage, (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch);
    await api.signOut();
    expect(api.token).toBeNull();
  });
});

describe('saved adventures', () => {
  const state = createAdventure(1);
  const put = { ticket: 't', n: 1, begins: 'new' as const, summary: summaryOf(state), save: { ...packAdventure(state) } };
  const answering = (...answers: (Response | null)[]) => {
    const storage = memoryStorage();
    storage.setItem(SESSION_KEY, 'tok');
    const seen: { path: string; method?: string; keepalive?: boolean }[] = [];
    const api = createAccountApi(storage, (async (path: string, init?: RequestInit) => {
      seen.push({ path, method: init?.method, keepalive: init?.keepalive });
      const answer = answers.shift();
      if (!answer) throw new TypeError('fetch failed');
      return answer;
    }) as typeof fetch);
    return { api, seen };
  };

  it('says what became of a save', async () => {
    const { api, seen } = answering(new Response(null, { status: 204 }), json(409, { why: 'exists' }), json(409, { why: 'elsewhere' }), json(401, {}), json(500, {}), null);
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await api.saveSolo(put, i === 0));
    expect(results).toEqual(['saved', 'exists', 'elsewhere', 'signedOut', 'offline', 'offline']);
    expect(seen.slice(0, 2)).toEqual([{ path: '/api/adventures/solo', method: 'PUT', keepalive: true }, { path: '/api/adventures/solo', method: 'PUT', keepalive: undefined }]);
  });

  it('asks nothing for a guest', async () => {
    const api = createAccountApi(null, (async () => expect.fail('asked')) as typeof fetch);
    expect([await api.adventures(), await api.saveSolo(put, false)]).toEqual([null, 'signedOut']);
  });

  it('gives back the saved state, and nothing for one that is damaged or not there', async () => {
    const save = JSON.parse(JSON.stringify(put.save)) as object;
    const { api } = answering(json(200, { ticket: 'u', save }), json(200, { ticket: 'u', save: {} }), json(404, {}), null);
    expect(await api.continueSolo()).toMatchObject({ ticket: 'u', state: { game: 'adventure' } });
    for (let i = 0; i < 3; i++) expect(await api.continueSolo()).toBeNull();
  });
});
