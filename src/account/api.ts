/** The browser's calls to the game server's account API, and the saved sign-in. */
import type { AccountView } from '../net/accountMessages';
import type { ProgressStorage } from '../storage/progressStore';

export const SESSION_KEY = 'arena-dodge.session.v1';

/** What a call came back with. `offline`: the server could not be reached at all. */
export type ApiResult =
  | { kind: 'ok'; account: AccountView }
  | { kind: 'error'; status: number; message: string }
  | { kind: 'offline' };

export interface AccountApi {
  readonly token: string | null;
  /** Forgets the saved sign-in (e.g. after the server said it has expired). */
  forget(): void;
  me(): Promise<ApiResult>;
  register(nickname: string, email: string, password: string): Promise<ApiResult>;
  signIn(login: string, password: string): Promise<ApiResult>;
  signOut(): Promise<void>;
  soloRun(score: number): Promise<ApiResult>;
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
