/// <reference types="node" />
/**
 * Player accounts, saved to `<dataDir>/accounts.json` through a temp file renamed into place.
 * Passwords are kept only as salted scrypt hashes and sign-ins only as SHA-256 hashes of random
 * tokens; neither a password nor a token is ever written to disk or logged.
 */
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rankForTotal } from '../src/game/ranks';
import { cleanEmail, ERRORS, type AccountView } from '../src/net/accountMessages';
import { cleanName, PLAYER_NAME_MAX } from '../src/net/messages';

/** Sign-ins kept per account; signing in again past this drops the oldest. */
export const MAX_SESSIONS = 10;
const SCRYPT = { N: 16384, r: 8, p: 1 } as const;
const KEY_LENGTH = 64;
/** For new passwords from a reset: no 0/O, 1/l/I, so it can be read off a screen. */
const RESET_ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface Account {
  id: string;
  nickname: string;
  email: string;
  passwordHash: string;
  totalScore: number;
  createdAt: string;
  /** SHA-256 hex of each sign-in token, oldest first. */
  sessions: string[];
}

interface SaveFile {
  version: 1;
  accounts: Account[];
}

export type AuthResult = { ok: true; token: string; account: AccountView } | { ok: false; status: number; error: string };

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const key = (s: string) => s.toLowerCase();

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, { ...SCRYPT, maxmem: 64 * 1024 * 1024 }, (err, derived) => (err ? reject(err) : resolve(derived))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[4]!, 'base64');
  const expected = Buffer.from(parts[5]!, 'base64');
  const actual = await scryptAsync(password, salt);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const viewOf = (a: Account): AccountView => ({
  nickname: a.nickname,
  email: a.email,
  totalScore: a.totalScore,
  rank: rankForTotal(a.totalScore),
});

export interface AccountStore {
  readonly file: string;
  register(nickname: string, email: string, password: string): Promise<AuthResult>;
  signIn(login: string, password: string): Promise<AuthResult>;
  /** The account a sign-in token belongs to, or null. */
  byToken(token: string): Account | null;
  byId(id: string): Account | null;
  signOut(token: string): void;
  /** Adds a finished run's score to the account's total. */
  addScore(id: string, score: number): Account | null;
  /** A new random password for the account, signing it out everywhere; null if there's no such nickname. */
  resetPassword(nickname: string): Promise<string | null>;
  /** Writes a pending save now. */
  flush(): void;
}

export function createAccountStore(dataDir: string, options: { debounceMs?: number; warn?: (msg: string) => void } = {}): AccountStore {
  const file = join(dataDir, 'accounts.json');
  const debounceMs = options.debounceMs ?? 200;
  const warn = options.warn ?? ((msg: string) => console.warn(msg));
  const accounts = new Map<string, Account>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Checked when no account matches, so a wrong nickname takes as long as a wrong password.
  let dummyHash: Promise<string> | null = null;

  const write = () => {
    mkdirSync(dataDir, { recursive: true });
    const data: SaveFile = { version: 1, accounts: [...accounts.values()] };
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    renameSync(tmp, file);
  };
  const scheduleSave = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      write();
    }, debounceMs);
  };
  const setAside = (why: string) => {
    const bad = `${file}.bad-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    renameSync(file, bad);
    warn(`Could not read the saved accounts (${why}). Kept the file as ${bad} and started with no accounts.`);
  };

  const load = () => {
    if (!existsSync(file)) return;
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      setAside('not valid JSON');
      return;
    }
    const r = raw as Partial<SaveFile> | null;
    if (typeof r !== 'object' || r === null || r.version !== 1 || !Array.isArray(r.accounts)) {
      setAside('unexpected format');
      return;
    }
    for (const entry of r.accounts as unknown[]) {
      const a = (typeof entry === 'object' && entry !== null ? entry : {}) as Partial<Account>;
      const nickname = cleanName(a.nickname, PLAYER_NAME_MAX);
      const email = cleanEmail(a.email);
      if (typeof a.id !== 'string' || !nickname || !email || typeof a.passwordHash !== 'string' || findByLogin(nickname) || findByLogin(email)) {
        warn('Skipped a saved account with missing, invalid or duplicate details.');
        continue;
      }
      accounts.set(a.id, {
        id: a.id,
        nickname,
        email,
        passwordHash: a.passwordHash,
        totalScore: typeof a.totalScore === 'number' && Number.isFinite(a.totalScore) && a.totalScore >= 0 ? Math.floor(a.totalScore) : 0,
        createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date().toISOString(),
        sessions: Array.isArray(a.sessions) ? a.sessions.filter((s): s is string => typeof s === 'string').slice(-MAX_SESSIONS) : [],
      });
    }
  };

  function findByLogin(login: string): Account | null {
    const k = key(login.trim());
    for (const a of accounts.values()) if (key(a.nickname) === k || key(a.email) === k) return a;
    return null;
  }

  const startSession = (a: Account): string => {
    const token = randomBytes(32).toString('base64url');
    a.sessions.push(hashToken(token));
    if (a.sessions.length > MAX_SESSIONS) a.sessions.splice(0, a.sessions.length - MAX_SESSIONS);
    scheduleSave();
    return token;
  };

  load();

  return {
    file,
    async register(nickname, email, password) {
      const taken = (field: 'nickname' | 'email', value: string) =>
        [...accounts.values()].some((a) => key(a[field]) === key(value));
      if (taken('nickname', nickname)) return { ok: false, status: 409, error: ERRORS.nicknameTaken };
      if (taken('email', email)) return { ok: false, status: 409, error: ERRORS.emailTaken };
      const passwordHash = await hashPassword(password);
      // Checked again: another registration may have taken it while hashing.
      if (taken('nickname', nickname)) return { ok: false, status: 409, error: ERRORS.nicknameTaken };
      if (taken('email', email)) return { ok: false, status: 409, error: ERRORS.emailTaken };
      const account: Account = { id: randomUUID(), nickname, email, passwordHash, totalScore: 0, createdAt: new Date().toISOString(), sessions: [] };
      accounts.set(account.id, account);
      const token = startSession(account);
      return { ok: true, token, account: viewOf(account) };
    },
    async signIn(login, password) {
      const account = findByLogin(login);
      if (!account) {
        dummyHash ??= hashPassword('not-a-real-password');
        await verifyPassword(password, await dummyHash);
        return { ok: false, status: 401, error: ERRORS.wrongLogin };
      }
      if (!(await verifyPassword(password, account.passwordHash))) return { ok: false, status: 401, error: ERRORS.wrongLogin };
      return { ok: true, token: startSession(account), account: viewOf(account) };
    },
    byToken(token) {
      const h = hashToken(token);
      for (const a of accounts.values()) if (a.sessions.includes(h)) return a;
      return null;
    },
    byId(id) {
      return accounts.get(id) ?? null;
    },
    signOut(token) {
      const h = hashToken(token);
      for (const a of accounts.values()) {
        const i = a.sessions.indexOf(h);
        if (i >= 0) {
          a.sessions.splice(i, 1);
          scheduleSave();
        }
      }
    },
    addScore(id, score) {
      const a = accounts.get(id);
      if (!a) return null;
      a.totalScore += Math.max(0, Math.floor(score));
      scheduleSave();
      return a;
    },
    async resetPassword(nickname) {
      const k = key(nickname.trim());
      const a = [...accounts.values()].find((x) => key(x.nickname) === k);
      if (!a) return null;
      let password = '';
      for (let i = 0; i < 12; i++) password += RESET_ALPHABET[randomInt(RESET_ALPHABET.length)];
      a.passwordHash = await hashPassword(password);
      a.sessions = [];
      scheduleSave();
      return password;
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        write();
      }
    },
  };
}
