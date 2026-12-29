/// <reference types="node" />
/**
 * The account API under /api/: register, sign in and out, your own account, and crediting a solo run.
 * Bodies are JSON of at most 4 KB, checked by src/net/accountMessages.ts. Answers are JSON, never cached.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  API_BODY_MAX_BYTES,
  ERRORS,
  parseRegister,
  parseSignIn,
  parseSoloRun,
  type AccountView,
} from '../src/net/accountMessages';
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
function readJson(req: IncomingMessage): Promise<unknown> {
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
      if (size <= API_BODY_MAX_BYTES) chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > API_BODY_MAX_BYTES) return finish(undefined);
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

/**
 * Returns a handler for /api/ requests; it answers and returns true for those, false for anything else.
 */
export function createApi(accounts: AccountStore, hooks: ApiHooks = {}, limiter = new FailureLimiter()) {
  const route = async (req: IncomingMessage): Promise<Reply> => {
    const path = (req.url ?? '').split('?')[0];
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
