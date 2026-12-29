/// <reference types="node" />
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAccountStore, type AccountStore } from './accounts';
import { COMMAND_HELP, runCommand } from './commands';

let dir: string;
let accounts: AccountStore;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'arena-cmd-'));
  accounts = createAccountStore(dir, { debounceMs: 1, warn: () => {} });
});
afterEach(() => {
  accounts.flush();
  rmSync(dir, { recursive: true, force: true });
});

describe('server window commands', () => {
  it('reset-password gives a new 12-character password and signs the account out', async () => {
    const reg = await accounts.register('Ana', 'ana@example.com', 'correct horse');
    if (!reg.ok) throw new Error(reg.error);
    const out = await runCommand('  reset-password Ana ', accounts);
    const password = /New password for Ana: (\S+)/.exec(out)?.[1];
    expect(password).toHaveLength(12);
    expect(accounts.byToken(reg.token)).toBeNull();
    expect((await accounts.signIn('Ana', 'correct horse')).ok).toBe(false);
    expect((await accounts.signIn('ana', password!)).ok).toBe(true);
  });

  it('says when there is no such account', async () => {
    expect(await runCommand('reset-password Nobody', accounts)).toBe('No account named Nobody.');
  });

  it('prints help for anything else, and nothing for an empty line', async () => {
    expect(await runCommand('help', accounts)).toBe(COMMAND_HELP);
    expect(await runCommand('reset-password', accounts)).toBe(COMMAND_HELP);
    expect(await runCommand('   ', accounts)).toBe('');
  });
});
