/** Checks for the account API's request bodies, shared by the server and its tests. Pure: no I/O. */
import { rankForTotal } from '../game/ranks';
import { cleanName, PLAYER_NAME_MAX } from './messages';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;
export const EMAIL_MAX = 254;
export const SOLO_SCORE_MAX = 10_000_000;
/** Largest API request body the server reads. */
export const API_BODY_MAX_BYTES = 4096;

/** What a signed-in browser is told about its own account (never anyone else's). */
export interface AccountView {
  nickname: string;
  email: string;
  totalScore: number;
  rank: number;
}

export const ERRORS = {
  nickname: 'Choose a nickname of 1 to 16 characters.',
  email: 'Enter a valid email address.',
  passwordShort: `Use at least ${PASSWORD_MIN} characters for the password.`,
  passwordLong: `Use at most ${PASSWORD_MAX} characters for the password.`,
  nicknameTaken: 'That nickname is taken.',
  emailTaken: 'That email is already registered.',
  wrongLogin: 'Wrong nickname, email or password.',
  tooMany: 'Too many attempts. Try again in a few minutes.',
  signedOut: 'Please sign in again.',
  badRequest: 'That request could not be read.',
  score: 'That score could not be read.',
} as const;

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const record = (raw: unknown): Record<string, unknown> | null =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;

/** An email address: trimmed, something@something.something, no spaces, at most 254 characters. */
export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim();
  return email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function checkPassword(raw: unknown): Parsed<string> {
  if (typeof raw !== 'string') return { ok: false, error: ERRORS.passwordShort };
  const length = [...raw].length;
  if (length < PASSWORD_MIN) return { ok: false, error: ERRORS.passwordShort };
  if (length > PASSWORD_MAX) return { ok: false, error: ERRORS.passwordLong };
  return { ok: true, value: raw };
}

export function parseRegister(raw: unknown): Parsed<{ nickname: string; email: string; password: string }> {
  const r = record(raw);
  if (!r) return { ok: false, error: ERRORS.badRequest };
  const nickname = cleanName(r.nickname, PLAYER_NAME_MAX);
  if (!nickname) return { ok: false, error: ERRORS.nickname };
  const email = cleanEmail(r.email);
  if (!email) return { ok: false, error: ERRORS.email };
  const password = checkPassword(r.password);
  if (!password.ok) return password;
  return { ok: true, value: { nickname, email, password: password.value } };
}

export function parseSignIn(raw: unknown): Parsed<{ login: string; password: string }> {
  const r = record(raw);
  if (!r || typeof r.login !== 'string' || typeof r.password !== 'string') return { ok: false, error: ERRORS.wrongLogin };
  const login = r.login.trim();
  if (login.length === 0 || login.length > EMAIL_MAX || r.password.length > PASSWORD_MAX * 4) return { ok: false, error: ERRORS.wrongLogin };
  return { ok: true, value: { login, password: r.password } };
}

/** A solo run's final score: a whole number from 0 to 10,000,000. */
export function parseSoloRun(raw: unknown): Parsed<number> {
  const score = record(raw)?.score;
  return typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= SOLO_SCORE_MAX
    ? { ok: true, value: score }
    : { ok: false, error: ERRORS.score };
}

/** The account panel's progress line, e.g. "Rank 2: +6% speed and fire rate · next at 60,000". */
export function rankLine(totalScore: number): string {
  const rank = rankForTotal(totalScore);
  const bonus = rank === 0 ? 'no bonus yet' : `+${rank * 3}% speed and fire rate`;
  const next = rank < 10 ? ` · next at ${((rank + 1) * 20_000).toLocaleString('en-US')}` : '';
  return `Rank ${rank}: ${bonus}${next}`;
}
