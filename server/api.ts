/// <reference types="node" />
/**
 * The account API under /api/: register, sign in and out, your own account, crediting a solo run, and your saved adventures.
 * Bodies are JSON of at most 4 KB (256 KB for a saved adventure), checked by src/net/accountMessages.ts and adventureMessages.ts. Answers are JSON, never cached.
 */
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isUsable } from '../src/adventure/save';
import {
  API_BODY_MAX_BYTES,
  ERRORS,
  parseRegister,
  parseSignIn,
  parseSoloRun,
  type AccountView,
} from '../src/net/accountMessages';
import { parseSoloPut, parseTicket, SAVE_MAX_BYTES, type Refusal, type SavedAdventures, type SoloPut } from '../src/net/adventureMessages';
import type { AdventureStore } from './adventures';
import { viewOf, type Account, type AccountStore } from './accounts';

/** Failed sign-ins (and refused registrations) allowed per address within the window. */
export const MAX_FAILURES = 10;
export const FAILURE_WINDOW_MS = 10 * 60 * 1000;

/** Counts failures per address in a sliding window. */
export class FailureLimiter {
  private readonly failures = new Map<string, number[]>();
  constructor(private readonly now: () => number = Date.now) {}

  private recent(address: string): number[] {
    const since = this.now() - FAILURE_WINDOW_MS;
    const list = (this.failures.get(address) ?? []).filter((t) => t > since);
    if (list.length) this.failures.set(address, list);
    else this.failures.delete(address);
    return list;
  }

  blocked(address: string): boolean {
    return this.recent(address).length >= MAX_FAILURES;
  }

  fail(address: string): void {
    this.failures.set(address, [...this.recent(address), this.now()]);
  }
}

export interface ApiHooks {
  /** Where the accounts' adventures are saved. */
  adventures?: AdventureStore;
  /** A solo run was credited to this account (so the server can update anything else that shows it). */
  onCredit?(account: Account): void;
  /** Reports a request that failed on the server (never the request body, so no passwords). */
  log?(msg: string): void;
}

type Reply = { status: number; body?: unknown };

function send(res: ServerResponse, { status, body }: Reply): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

/** The JSON body, or undefined when it is too big or not JSON. */
function readJson(req: IncomingMessage, maxBytes = API_BODY_MAX_BYTES): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let done = false;
    const finish = (value: unknown) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    // Past the limit the rest is read and thrown away (not kept), so the reply can still be sent.
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= maxBytes) chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > maxBytes) return finish(undefined);
      try {
        finish(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        finish(undefined);
      }
    });
    req.on('error', () => finish(undefined));
  });
}

const bearer = (req: IncomingMessage): string | null => {
  const header = req.headers.authorization;
  const match = typeof header === 'string' ? /^Bearer ([A-Za-z0-9_-]{1,100})$/.exec(header) : null;
  return match ? match[1]! : null;
};

const accountReply = (status: number, account: AccountView, token?: string): Reply => ({
  status,
  body: token ? { token, account } : { account },
});

/** Keeps a solo adventure, unless another browser has gone on with it or it would replace one without the player knowing. */
function keepSolo(store: AdventureStore, accountId: string, { ticket, n, begins, summary, save }: SoloPut): Refusal | null {
  const there = store.get('solo', accountId);
  if (there?.ticket === ticket) {
    if (n <= there.n) return null;
  } else if (!begins) return 'elsewhere';
  else if (there && begins === 'new' && isUsable(there.summary)) return 'exists';
  store.put('solo', accountId, { ticket, n, summary, save });
  return null;
}

/** /api/adventures: what is saved, and saving, continuing and ending the solo adventure. (A group's is saved by the server itself, and restored over the WebSocket.) */
async function adventureRoute(store: AdventureStore, accountId: string, req: IncomingMessage, path: string): Promise<Reply> {
  if (path === '/api/adventures' && req.method === 'GET') {
    const [solo, group] = [store.get('solo', accountId), store.get('group', accountId)];
    const body: SavedAdventures = { solo: solo?.summary ?? null, group: group && { ...group.summary, name: group.name, players: group.players } };
    return { status: 200, body };
  }
  if (path === '/api/adventures/solo/continue' && req.method === 'POST') {
    const there = store.get('solo', accountId);
    if (!there) return { status: 404, body: { error: 'There is no saved adventure.' } };
    const ticket = randomBytes(16).toString('hex');
    store.put('solo', accountId, { ...there, ticket, n: 0 });
    return { status: 200, body: { ticket, save: there.save } };
  }
  if (path === '/api/adventures/solo' && req.method === 'PUT') {
    const put = parseSoloPut(await readJson(req, SAVE_MAX_BYTES));
    if (!put) return { status: 400, body: { error: ERRORS.badRequest } };
    const why = keepSolo(store, accountId, put);
    return why ? { status: 409, body: { why } } : { status: 204 };
  }
  if (path === '/api/adventures/solo' && req.method === 'DELETE') {
    const ticket = parseTicket(await readJson(req));
    if (ticket !== null && store.get('solo', accountId)?.ticket === ticket) store.remove('solo', accountId);
    return { status: 204 };
  }
  return { status: 404, body: { error: 'Not found.' } };
}

/**
 * Returns a handler for /api/ requests; it answers and returns true for those, false for anything else.
 */
export function createApi(accounts: AccountStore, hooks: ApiHooks = {}, limiter = new FailureLimiter()) {
  const route = async (req: IncomingMessage): Promise<Reply> => {
    const path = (req.url ?? '').split('?')[0]!;
    const address = req.socket.remoteAddress ?? 'unknown';
    const signedIn = () => {
      const token = bearer(req);
      const account = token ? accounts.byToken(token) : null;
      return token && account ? { token, account } : null;
    };

    if (path === '/api/me' && req.method === 'GET') {
      const me = signedIn();
      return me ? accountReply(200, viewOf(me.account)) : { status: 401, body: { error: ERRORS.signedOut } };
    }
    if (hooks.adventures && path.startsWith('/api/adventures')) {
      const me = signedIn();
      return me ? adventureRoute(hooks.adventures, me.account.id, req, path) : { status: 401, body: { error: ERRORS.signedOut } };
    }
    if (req.method !== 'POST') return { status: 404, body: { error: 'Not found.' } };

    switch (path) {
      case '/api/register': {
        if (limiter.blocked(address)) return { status: 429, body: { error: ERRORS.tooMany } };
        const parsed = parseRegister(await readJson(req));
        if (!parsed.ok) return { status: 400, body: { error: parsed.error } };
        const result = await accounts.register(parsed.value.nickname, parsed.value.email, parsed.value.password);
        if (!result.ok) {
          limiter.fail(address);
          return { status: result.status, body: { error: result.error } };
        }
        return accountReply(201, result.account, result.token);
      }
      case '/api/sign-in': {
        const body = await readJson(req);
        if (limiter.blocked(address)) return { status: 429, body: { error: ERRORS.tooMany } };
        const parsed = parseSignIn(body);
        if (!parsed.ok) {
          limiter.fail(address);
          return { status: 401, body: { error: parsed.error } };
        }
        const result = await accounts.signIn(parsed.value.login, parsed.value.password);
        if (!result.ok) {
          limiter.fail(address);
          return { status: result.status, body: { error: result.error } };
        }
        return accountReply(200, result.account, result.token);
      }
      case '/api/sign-out': {
        const token = bearer(req);
        if (token) accounts.signOut(token);
        return { status: 204 };
      }
      case '/api/solo-run': {
        const me = signedIn();
        if (!me) return { status: 401, body: { error: ERRORS.signedOut } };
        const parsed = parseSoloRun(await readJson(req));
        if (!parsed.ok) return { status: 400, body: { error: parsed.error } };
        const account = accounts.addScore(me.account.id, parsed.value)!;
        hooks.onCredit?.(account);
        return accountReply(200, viewOf(account));
      }
      default:
        return { status: 404, body: { error: 'Not found.' } };
    }
  };

  return (req: IncomingMessage, res: ServerResponse): boolean => {
    if (!(req.url ?? '').startsWith('/api/')) return false;
    route(req).then(
      (reply) => send(res, reply),
      (err: unknown) => {
        const what = `${req.method} ${(req.url ?? '').split('?')[0]}`;
        hooks.log?.(`[api] ${what} failed: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
        send(res, { status: 500, body: { error: 'Something went wrong on the server.' } });
      },
    );
    return true;
  };
}
