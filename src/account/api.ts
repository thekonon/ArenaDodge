/** The browser's calls to the game server's account API, and the saved sign-in. */
import { unpackAdventure } from '../adventure/save';
import type { GameState } from '../game/types';
import type { AccountView } from '../net/accountMessages';
import type { Refusal, SavedAdventures, SoloPut } from '../net/adventureMessages';
import type { ProgressStorage } from '../storage/progressStore';

export const SESSION_KEY = 'arena-dodge.session.v1';

/** What a call came back with. `offline`: the server could not be reached at all. */
export type ApiResult =
  | { kind: 'ok'; account: AccountView }
  | { kind: 'error'; status: number; message: string }
  | { kind: 'offline' };

/** What became of a save. `signedOut`: the sign-in isn't known any more. */
export type SaveResult = 'saved' | 'offline' | 'signedOut' | Refusal;

export interface AccountApi {
  readonly token: string | null;
  /** Forgets the saved sign-in (e.g. after the server said it has expired). */
  forget(): void;
  me(): Promise<ApiResult>;
  register(nickname: string, email: string, password: string): Promise<ApiResult>;
  signIn(login: string, password: string): Promise<ApiResult>;
  signOut(): Promise<void>;
  soloRun(score: number): Promise<ApiResult>;
  /** Your saved adventures, or null when they can't be had now. */
  adventures(): Promise<SavedAdventures | null>;
  /** `closing`: the page is being closed or hidden, and the request has to outlive it. */
  saveSolo(put: SoloPut, closing: boolean): Promise<SaveResult>;
  /** The saved solo adventure, with the ticket to save it on; or null. */
  continueSolo(): Promise<{ ticket: string; state: GameState } | null>;
  endSolo(ticket: string): Promise<void>;
}

function isAccount(raw: unknown): raw is AccountView {
  const a = raw as Partial<AccountView> | null;
  return !!a && typeof a.nickname === 'string' && typeof a.email === 'string' && typeof a.totalScore === 'number' && typeof a.rank === 'number';
}

/** With blocked storage the sign-in is kept in memory, until the tab closes. */
export function createAccountApi(storage: (ProgressStorage & Pick<Storage, 'removeItem'>) | null, fetchFn: typeof fetch = (...a) => fetch(...a)): AccountApi {
  let token: string | null = null;
  try {
    token = storage?.getItem(SESSION_KEY) ?? null;
  } catch {
    token = null;
  }
  const keep = (next: string | null) => {
    token = next;
    try {
      if (next) storage?.setItem(SESSION_KEY, next);
      else storage?.removeItem(SESSION_KEY);
    } catch {
      // Storage blocked: the sign-in lasts for this tab only.
    }
  };

  const call = async (path: string, body?: unknown): Promise<ApiResult> => {
    const headers: Record<string, string> = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    let res: Response;
    try {
      res = await fetchFn(path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      return { kind: 'offline' };
    }
    const data = (await res.json().catch(() => null)) as { account?: unknown; token?: unknown; error?: unknown } | null;
    // The page's own server answering without the API (e.g. a dev server with no game server behind it).
    if (!data) return res.status >= 500 || res.status === 404 ? { kind: 'offline' } : { kind: 'error', status: res.status, message: 'Something went wrong on the server.' };
    if (res.ok && isAccount(data.account)) {
      if (typeof data.token === 'string') keep(data.token);
      return { kind: 'ok', account: data.account };
    }
    if (res.status === 401 && token && path !== '/api/sign-in') keep(null);
    return { kind: 'error', status: res.status, message: typeof data.error === 'string' ? data.error : 'Something went wrong on the server.' };
  };

  /** The answer to a request about saved adventures, or null when the server can't be reached. */
  const request = async (method: string, path: string, body?: unknown, keepalive = false): Promise<Response | null> => {
    try {
      const headers = { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) };
      return await fetchFn(path, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }), ...(keepalive ? { keepalive } : {}) });
    } catch {
      return null;
    }
  };

  return {
    get token() {
      return token;
    },
    forget: () => keep(null),
    me: () => call('/api/me'),
    register: (nickname, email, password) => call('/api/register', { nickname, email, password }),
    signIn: (login, password) => call('/api/sign-in', { login, password }),
    async signOut() {
      const had = token;
      keep(null);
      if (!had) return;
      try {
        await fetchFn('/api/sign-out', { method: 'POST', headers: { authorization: `Bearer ${had}` } });
      } catch {
        // Signed out here anyway; the server forgets the token on a host reset.
      }
    },
    soloRun: (score) => call('/api/solo-run', { score }),
    async adventures() {
      const res = token ? await request('GET', '/api/adventures') : null;
      return res?.ok ? ((await res.json().catch(() => null)) as SavedAdventures | null) : null;
    },
    async saveSolo(put, closing) {
      if (!token) return 'signedOut';
      const res = await request('PUT', '/api/adventures/solo', put, closing);
      if (res?.ok) return 'saved';
      if (res?.status === 401) return 'signedOut';
      if (res?.status !== 409) return 'offline';
      const { why } = ((await res.json().catch(() => null)) ?? {}) as { why?: Refusal };
      return why === 'exists' ? 'exists' : 'elsewhere';
    },
    async continueSolo() {
      const res = await request('POST', '/api/adventures/solo/continue', {});
      const data = (res?.ok ? await res.json().catch(() => null) : null) as { ticket?: unknown; save?: unknown } | null;
      const state = unpackAdventure(data?.save);
      return state && typeof data?.ticket === 'string' ? { ticket: data.ticket, state } : null;
    },
    async endSolo(ticket) {
      await request('DELETE', '/api/adventures/solo', { ticket });
    },
  };
}

/** The browser's localStorage, or null where storage is blocked. */
export function accountStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
