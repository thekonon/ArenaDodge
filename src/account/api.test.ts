import { describe, expect, it } from 'vitest';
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
