import { describe, expect, it } from 'vitest';
import { cleanEmail, ERRORS, parseRegister, parseSignIn, parseSoloRun, rankLine } from './accountMessages';

describe('register checks', () => {
  const ok = { nickname: '  Ana ', email: ' ana@example.com ', password: 'correct horse' };
  it('accepts and trims', () => {
    expect(parseRegister(ok)).toEqual({ ok: true, value: { nickname: 'Ana', email: 'ana@example.com', password: 'correct horse' } });
  });
  it('refuses a bad nickname, email or password with the player-facing message', () => {
    expect(parseRegister({ ...ok, nickname: '' })).toEqual({ ok: false, error: ERRORS.nickname });
    expect(parseRegister({ ...ok, nickname: 'x'.repeat(17) })).toEqual({ ok: false, error: ERRORS.nickname });
    expect(parseRegister({ ...ok, email: 'ana@example' })).toEqual({ ok: false, error: ERRORS.email });
    expect(parseRegister({ ...ok, password: '1234567' })).toEqual({ ok: false, error: ERRORS.passwordShort });
    expect(parseRegister({ ...ok, password: 'x'.repeat(201) })).toEqual({ ok: false, error: ERRORS.passwordLong });
    expect(parseRegister(null)).toEqual({ ok: false, error: ERRORS.badRequest });
    expect(parseRegister({ ...ok, password: 12345678 })).toEqual({ ok: false, error: ERRORS.passwordShort });
  });
  it('email shape', () => {
    expect(cleanEmail('a b@c.d')).toBeNull();
    expect(cleanEmail('a@b.c')).toBe('a@b.c');
    expect(cleanEmail(`${'a'.repeat(250)}@b.cd`)).toBeNull();
  });
});

describe('sign-in, solo run and rank line', () => {
  it('sign-in needs two strings', () => {
    expect(parseSignIn({ login: ' Ana ', password: 'pw' })).toEqual({ ok: true, value: { login: 'Ana', password: 'pw' } });
    expect(parseSignIn({ login: 'Ana' }).ok).toBe(false);
    expect(parseSignIn({ login: '', password: 'pw' }).ok).toBe(false);
  });
  it.each([[-1], [1.5], [10_000_001], ['5'], [Number.NaN]])('solo score %s is refused', (score) => {
    expect(parseSoloRun({ score }).ok).toBe(false);
  });
  it('solo scores 0 and 10,000,000 are fine', () => {
    expect(parseSoloRun({ score: 0 })).toEqual({ ok: true, value: 0 });
    expect(parseSoloRun({ score: 10_000_000 })).toEqual({ ok: true, value: 10_000_000 });
  });
  it('rank line', () => {
    expect(rankLine(45_600)).toBe('Rank 2: +6% speed and fire rate · next at 60,000');
    expect(rankLine(250_000)).toBe('Rank 10: +30% speed and fire rate');
    expect(rankLine(0)).toBe('Rank 0: no bonus yet · next at 20,000');
  });
});
