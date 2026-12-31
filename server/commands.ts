/** Commands the host types into the running server's window. */
import { findGift, give, giftList } from '../src/adventure/gifts';
import type { GameState, Member } from '../src/game/types';
import type { AccountStore } from './accounts';

export const COMMAND_HELP = 'Commands: items, give <item> <player>, reset-password <nickname>';
const GIVE_HELP = 'Type: give <item> <player>, for example: give speed Ana. "items" lists all items.';

/** What the commands need to know about a group. */
export interface CommandGroup {
  name: string;
  state: GameState;
}

/** Runs one typed line and returns what to print. */
export async function runCommand(line: string, accounts: Pick<AccountStore, 'resetPassword'>, groups: readonly CommandGroup[] = []): Promise<string> {
  const [, command = '', rest = ''] = /^(\S*)\s*(.*)$/.exec(line.trim()) ?? [];
  switch (command.toLowerCase()) {
    case '':
      return '';
    case 'items':
      return giftList();
    case 'give':
      return giveCommand(rest, groups);
    case 'reset-password':
      return rest ? resetPassword(rest, accounts) : COMMAND_HELP;
    default:
      return COMMAND_HELP;
  }
}

async function resetPassword(nickname: string, accounts: Pick<AccountStore, 'resetPassword'>): Promise<string> {
  const password = await accounts.resetPassword(nickname);
  if (password === null) return `No account named ${nickname}.`;
  return `New password for ${nickname}: ${password}\nIt is shown only now. ${nickname} is signed out everywhere.`;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

interface Found {
  group: CommandGroup;
  members: Member[];
}

/** The groups that have players of this name. */
const withPlayer = (groups: readonly CommandGroup[], name: string): Found[] =>
  groups.map((group) => ({ group, members: group.state.players.filter((m) => same(m.name, name)) })).filter((f) => f.members.length > 0);

/** Names may have " in " in them, so the whole text is tried as one first, then as "player in group". */
function find(text: string, groups: readonly CommandGroup[]): Found[] {
  const found = withPlayer(groups, text);
  if (found.length > 0) return found;
  return [...text.matchAll(/ in /gi)].flatMap((at) => withPlayer(groups.filter((g) => same(g.name, text.slice(at.index + 4))), text.slice(0, at.index)));
}

function giveCommand(rest: string, groups: readonly CommandGroup[]): string {
  const [, id, player] = /^(\S+)\s+(.+)$/.exec(rest) ?? [];
  if (!id || !player) return GIVE_HELP;
  const gift = findGift(id);
  if (!gift) return `There is no item "${id}". Type "items" to see them all.`;
  const [first, ...others] = find(player, groups);
  if (!first) {
    const names = groups.filter((g) => g.state.game === 'adventure').flatMap((g) => g.state.players.map((m) => `${m.name} in ${g.name}`));
    return `No player named ${player} is in a group. ${names.length > 0 ? `In adventures: ${names.join(', ')}.` : 'Nobody is in an adventure right now.'}`;
  }
  const name = first.members[0]!.name;
  if (others.length > 0) {
    const places = [first, ...others].map((f) => `  give ${gift.id} ${f.members[0]!.name} in ${f.group.name}`);
    return `There are several players named ${name}. Nobody got anything. Choose one:\n${places.join('\n')}`;
  }
  const answer = give(first.group.state, first.members[0]!, gift, name);
  return first.members.length > 1 ? `${answer} (${first.members.length} players in ${first.group.name} are named ${name}: this is the first one in its player list.)` : answer;
}
