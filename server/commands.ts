/** Commands the host types into the running server's window. */
import type { AccountStore } from './accounts';

export const COMMAND_HELP = 'Commands: reset-password <nickname>';

/** Runs one typed line and returns what to print. */
export async function runCommand(line: string, accounts: Pick<AccountStore, 'resetPassword'>): Promise<string> {
  const text = line.trim();
  if (!text) return '';
  const match = /^reset-password\s+(.+)$/i.exec(text);
  if (!match) return COMMAND_HELP;
  const nickname = match[1]!.trim();
  const password = await accounts.resetPassword(nickname);
  if (password === null) return `No account named ${nickname}.`;
  return `New password for ${nickname}: ${password}\nIt is shown only now. ${nickname} is signed out everywhere.`;
}
