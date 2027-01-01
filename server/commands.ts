/** Commands the host types into the running server's window. */
import { EVERYTHING, findGift, give, giveAll, giftList, isEverything } from '../src/adventure/gifts';
import { isDead } from '../src/adventure/lives';
import { respawn } from '../src/adventure/respawn';
import { findRoom, roomList, sendTo, type Target } from '../src/adventure/sendTo';
import type { GameState, Member } from '../src/game/types';
import type { AccountStore } from './accounts';

export const COMMAND_HELP = 'Commands: items, give <item> <player>, give all <player>, rooms, teleport <player> <room or player>, respawn <player>, reset-password <nickname>';
const GIVE_HELP = 'Type: give <item> <player>, for example: give speed Ana. "items" lists all items. For everything at once, type: give all <player>.';
const TELEPORT_HELP = 'Type: teleport <player> <room or player>, for example: teleport Ana crossroads, or: teleport Ana Ben. "rooms" lists all rooms.';
const RESPAWN_HELP = 'Type: respawn <player>, for example: respawn Ana.';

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
    case 'rooms':
      return roomList();
    case 'teleport':
      return teleportCommand(rest.replace(/\s+/g, ' ').trim(), groups);
    case 'respawn':
      return respawnCommand(rest, groups);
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
  const all = isEverything(id);
  if (!gift && !all) return `There is no item "${id}". Type "items" to see them all.`;
  const [first, ...others] = find(player, groups);
  if (!first) return nobody(player, groups);
  const name = first.members[0]!.name;
  if (others.length > 0) {
    const places = [first, ...others].map((f) => `  give ${gift?.id ?? EVERYTHING} ${f.members[0]!.name} in ${f.group.name}`);
    return `There are several players named ${name}. Nobody got anything. Choose one:\n${places.join('\n')}`;
  }
  const { state } = first.group;
  const member = first.members[0]!;
  return (gift ? give(state, member, gift, name) : giveAll(state, member, name)) + firstOf(first);
}

function respawnCommand(player: string, groups: readonly CommandGroup[]): string {
  if (!player) return RESPAWN_HELP;
  const found = find(player, groups);
  const [first, ...others] = found;
  if (!first) return nobody(player, groups);
  const name = first.members[0]!.name;
  if (others.length > 0) return `There are several players named ${name}. Nobody was respawned. Choose one:\n${found.map((f) => `  respawn ${f.members[0]!.name} in ${f.group.name}`).join('\n')}`;
  // Of several with one name, only a dead one can be meant.
  const member = first.members.find(isDead) ?? first.members[0]!;
  const count = first.members.length;
  return respawn(first.group.state, member, member.name) + (count > 1 ? ` (${count} players in ${first.group.name} are named ${name}: this is the first dead one in its player list, if any is dead.)` : '');
}

/** That nobody of this name is there, and who is. */
function nobody(name: string, groups: readonly CommandGroup[]): string {
  const names = groups.filter((g) => g.state.game === 'adventure').flatMap((g) => g.state.players.map((m) => `${m.name} in ${g.name}`));
  return `No player named ${name} is in a group. ${names.length > 0 ? `In adventures: ${names.join(', ')}.` : 'Nobody is in an adventure right now.'}`;
}

/** Said after an answer when several in the group have the name. */
const firstOf = ({ group, members }: Found): string =>
  members.length > 1 ? ` (${members.length} players in ${group.name} are named ${members[0]!.name}: this is the first one in its player list.)` : '';

/** A way to read "player target": the groups that have the player, and where to in each of them, if there is such a place. */
interface Move {
  target: string;
  found: (Found & { to: Target | null; teammates: Member[] })[];
}

/** All ways to read the text whose first part is a player, the longest name first: names may have spaces. */
function moves(text: string, groups: readonly CommandGroup[]): Move[] {
  const spaces = [...text.matchAll(/ /g)].map((s) => s.index).reverse();
  return spaces.flatMap((at) => {
    const target = text.slice(at + 1);
    const room = findRoom(target);
    const found = withPlayer(groups, text.slice(0, at)).map((f) => {
      const teammates = f.group.state.players.filter((m) => same(m.name, target) && m !== f.members[0]);
      return { ...f, teammates: room === null ? teammates : [], to: room !== null ? { room } : teammates[0] ? { member: teammates[0] } : null };
    });
    return found.length > 0 ? [{ target, found }] : [];
  });
}

const leads = (move: Move): boolean => move.found.some((f) => f.to !== null);

function teleportCommand(text: string, groups: readonly CommandGroup[]): string {
  if (!text.includes(' ')) return TELEPORT_HELP;
  const all = moves(text, groups);
  const ins = [...text.matchAll(/ in /gi)].map((at) => ({ before: text.slice(0, at.index), group: text.slice(at.index + 4) }));
  const move = all.find(leads) ?? ins.flatMap(({ before, group }) => moves(before, groups.filter((g) => same(g.name, group)))).find(leads);
  if (!move) return noMove(text, all, ins, groups);
  const [first, ...others] = move.found;
  const name = first!.members[0]!.name;
  if (others.length > 0) {
    const places = move.found.filter((f) => f.to !== null).map((f) => `  teleport ${f.members[0]!.name} ${move.target} in ${f.group.name}`);
    return `There are several players named ${name}. Nobody was moved. Choose one:\n${places.join('\n')}`;
  }
  const also = first!.teammates.length > 1 ? firstOf({ group: first!.group, members: first!.teammates }) : '';
  return sendTo(first!.group.state, first!.members[0]!, first!.to!, name) + firstOf(first!) + also;
}

/** Why the text moves nobody. */
function noMove(text: string, all: readonly Move[], ins: readonly { before: string; group: string }[], groups: readonly CommandGroup[]): string {
  const elsewhere = ins.find(({ before }) => moves(before, groups).some(leads));
  if (elsewhere) return `"${elsewhere.before}" fits nobody in a group named ${elsewhere.group}.`;
  const move = all[0];
  if (!move) {
    // The name is what stands before a room or a player, or else before the last word.
    const spaces = [...text.matchAll(/ /g)].map((s) => s.index);
    const at = spaces.find((i) => findRoom(text.slice(i + 1)) !== null || withPlayer(groups, text.slice(i + 1)).length > 0) ?? spaces.at(-1)!;
    return nobody(text.slice(0, at), groups);
  }
  const name = move.found[0]!.members[0]!.name;
  if (same(name, move.target)) return `${name} can't be sent to themselves.`;
  const other = withPlayer(groups, move.target)[0]?.members[0];
  if (other) return `${name} and ${other.name} are not in the same group.`;
  return `There is no room or teammate "${move.target}". Type "rooms" to see all rooms.`;
}
