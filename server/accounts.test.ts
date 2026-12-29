import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ERRORS } from '../src/net/accountMessages';
import { createAccountStore } from './accounts';

const dirs: string[] = [];
const tempDir = () => {
  const d = mkdtempSync(join(tmpdir(), 'accounts-'));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const quiet = { warn: () => {}, debounceMs: 0 };

describe('account store', () => {
  it('registers, then signs in by nickname or email ignoring case', async () => {
    const store = createAccountStore(tempDir(), quiet);
    const reg = await store.register('Ana', 'ana@example.com', 'correct horse');
    expect(reg.ok && reg.account).toEqual({ nickname: 'Ana', email: 'ana@example.com', totalScore: 0, rank: 0 });
    expect((await store.signIn('ana', 'correct horse')).ok).toBe(true);
    expect((await store.signIn('ANA@example.com', 'correct horse')).ok).toBe(true);
    expect(await store.signIn('Ana', 'wrong password')).toEqual({ ok: false, status: 401, error: ERRORS.wrongLogin });
    expect(await store.signIn('Nobody', 'correct horse')).toEqual({ ok: false, status: 401, error: ERRORS.wrongLogin });
  });

  it('refuses a taken nickname or email, ignoring case', async () => {
    const store = createAccountStore(tempDir(), quiet);
    await store.register('Ana', 'ana@example.com', 'correct horse');
    expect(await store.register('ana', 'other@example.com', 'correct horse')).toEqual({ ok: false, status: 409, error: ERRORS.nicknameTaken });
    expect(await store.register('Bea', 'ANA@example.com', 'correct horse')).toEqual({ ok: false, status: 409, error: ERRORS.emailTaken });
  });

  it('saves no password or token, and reloads accounts and sign-ins', async () => {
    const dir = tempDir();
    const store = createAccountStore(dir, quiet);
    const reg = await store.register('Ana', 'ana@example.com', 'correct horse');
    if (!reg.ok) throw new Error('register failed');
    store.addScore(store.byToken(reg.token)!.id, 1260);
    store.flush();
    const text = readFileSync(store.file, 'utf8');
    expect(text).not.toContain('correct horse');
    expect(text).not.toContain(reg.token);
    expect(readdirSync(dir)).toEqual(['accounts.json']);
    const again = createAccountStore(dir, quiet);
    expect(again.byToken(reg.token)?.totalScore).toBe(1260);
  });

  it('sign-out ends that sign-in only', async () => {
    const store = createAccountStore(tempDir(), quiet);
    const a = await store.register('Ana', 'ana@example.com', 'correct horse');
    const b = await store.signIn('Ana', 'correct horse');
    if (!a.ok || !b.ok) throw new Error('sign-in failed');
    store.signOut(a.token);
    expect(store.byToken(a.token)).toBeNull();
    expect(store.byToken(b.token)?.nickname).toBe('Ana');
  });

  it('keeps at most 10 sign-ins, dropping the oldest', async () => {
    const store = createAccountStore(tempDir(), quiet);
    const first = await store.register('Ana', 'ana@example.com', 'correct horse');
    if (!first.ok) throw new Error();
    for (let i = 0; i < 10; i++) await store.signIn('Ana', 'correct horse');
    expect(store.byToken(first.token)).toBeNull();
  });

  it('a password reset gives a new 12-character password and signs out everywhere', async () => {
    const store = createAccountStore(tempDir(), quiet);
    const reg = await store.register('Ana', 'ana@example.com', 'correct horse');
    if (!reg.ok) throw new Error();
    const pw = await store.resetPassword('ana');
    expect(pw).toMatch(/^[a-zA-Z2-9]{12}$/);
    expect(store.byToken(reg.token)).toBeNull();
    expect((await store.signIn('Ana', 'correct horse')).ok).toBe(false);
    expect((await store.signIn('Ana', pw!)).ok).toBe(true);
    expect(await store.resetPassword('Nobody')).toBeNull();
  });

  it('sets aside a file it cannot read', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'accounts.json'), '{ not json');
    const warnings: string[] = [];
    createAccountStore(dir, { warn: (m) => warnings.push(m) });
    expect(readdirSync(dir).some((f) => f.startsWith('accounts.json.bad-'))).toBe(true);
    expect(warnings).toHaveLength(1);
  });
});
