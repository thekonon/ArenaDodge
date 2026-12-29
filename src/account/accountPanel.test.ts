import { describe, expect, it } from 'vitest';
import { GUEST_TEXT, OFFLINE_TEXT, statusText } from './accountPanel';

const account = (totalScore: number, rank: number) => ({ kind: 'signedIn' as const, account: { nickname: 'Ana', email: 'ana@example.com', totalScore, rank } });

describe('account panel text', () => {
  it('invites a guest to sign in', () => {
    expect(statusText({ kind: 'guest' })).toBe(GUEST_TEXT);
  });

  it('shows the nickname, total, rank, bonus and next rank', () => {
    expect(statusText(account(45_600, 2))).toBe('Ana · Total 45,600 · Rank 2: +6% speed and fire rate · next at 60,000');
    expect(statusText(account(0, 0))).toBe('Ana · Total 0 · Rank 0: no bonus yet · next at 20,000');
  });

  it('has no next rank at rank 10', () => {
    expect(statusText(account(250_000, 10))).toBe('Ana · Total 250,000 · Rank 10: +30% speed and fire rate');
  });

  it('says accounts need the server when it cannot be reached', () => {
    expect(statusText({ kind: 'offline' })).toBe(OFFLINE_TEXT);
    expect(OFFLINE_TEXT).toBe('Accounts need the game server.');
  });
});
