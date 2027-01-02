/// <reference types="node" />
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAccountStore, type AccountStore } from './accounts';
import { countOf, hasKey, walkFactor } from '../src/adventure/carried';
import { door, exit, item, roomFile, start, testRooms } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import { DEFAULT_PROGRESS } from '../src/game/state';
import type { GameKind } from '../src/game/types';
import { COMMAND_HELP, runCommand } from './commands';
import { GroupSession } from './session';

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

const group = (name: string, players: string[], game: GameKind = 'adventure') => {
  const g = new GroupSession(name, name, { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'ruins', false, game);
  for (const p of players) g.addMember(p);
  g.tick();
  return g;
};
const type = (line: string, ...groups: GroupSession[]) => runCommand(line, accounts, groups);

describe('gifts from the server window', () => {
  beforeEach(() => useRooms({ a: roomFile(1920, 640, [start(200, 320), exit(1800, 320), item('key', 100, 100, 'Laser key'), door(400, 0, 20, 640, 'Laser key'), item('letter', 700, 100, 'Torn note', 'x')]) }));
  afterEach(() => useRooms(null));

  const items = (g: GroupSession) => g.state.players.map((m) => m.items.length);

  it('lists the items, and names all commands for anything unknown', async () => {
    const lines = (await type('items')).split('\n');
    expect(lines.find((l) => l.startsWith('speed '))).toMatch(/Movement speed .*10% faster/);
    expect(lines.filter((l) => /^(laser-key|torn-note) /.test(l))).toHaveLength(2);
    for (const part of ['items', 'give <item> <player>', 'reset-password <nickname>']) expect(await type('help')).toContain(part);
    expect(await type('gives speed Ana')).toBe(COMMAND_HELP);
    for (const line of ['give', 'give speed', 'give speed  ']) expect(await type(line)).toContain('give <item> <player>');
  });

  it('gives a key that then opens its door', async () => {
    const g = group('Team', ['Ana', 'Ben']);
    expect(await type('give laser-key Ana', g)).toBe('Ana now has the Laser key.');
    const [ana, ben] = g.state.players;
    expect([hasKey(ana!, 'Laser key'), hasKey(ben!, 'Laser key')]).toEqual([true, false]);
    Object.assign(ana!, { x: 384, y: 320 });
    g.tick();
    expect(g.state.opened).toEqual([0]);
    expect(g.state.taken).toEqual([]);
  });

  it('capital letters make no difference, names may have spaces, and a life counts at once', async () => {
    const g = group('Team', ['Ana', 'Big Ben', 'Ann in Love']);
    expect(await type('  GIVE Speed   big ben ', g)).toBe('Big Ben now has a movement speed buff.');
    expect(walkFactor(g.state.players[1]!)).toBeCloseTo(1.1);
    expect(await type('give life ana', g)).toBe('Ana now has 1 more life.');
    expect(g.state.players[0]!.lives).toBe(3);
    expect(await type('give heart Ann in Love', g)).toBe('Ann in Love now has a heart.');
    expect(await type('give heart Ann in Love in Team', g)).toBe('Ann in Love now has a heart.');
    expect(countOf(g.state.players[2]!, 'heart')).toBe(2);
  });

  it("says why it can't, and changes nothing", async () => {
    const team = group('Team', ['Ana', 'Ben']);
    const survivors = group('Old', ['Cy'], 'survival');
    team.state.players[1]!.out = true;
    expect(await type('give lazer-key Ana', team)).toBe('There is no item "lazer-key". Type "items" to see them all.');
    expect(await type('give speed Zoe', team, survivors)).toBe('No player named Zoe is in a group. In adventures: Ana in Team, Ben in Team.');
    expect(await type('give speed Zoe')).toContain('Nobody is in an adventure right now.');
    expect(await type('give speed Cy', team, survivors)).toContain('items are only for adventures');
    expect(await type('give life Ben', team)).toContain('Ben is dead');
    expect(items(team)).toEqual([0, 0]);
    for (let i = 0; i < 5; i++) await type('give speed Ana', team);
    expect(await type('give speed Ana', team)).toContain('would do nothing');
    expect(items(team)).toEqual([5, 0]);
  });

  it('gives everything at once, to one player', async () => {
    const team = group('Team', ['Ana', 'Big Ben']);
    expect(await type('give ALL big ben', team)).toMatch(/^Big Ben now has everything\. New: .*Laser key, Torn note, level 16, 1000 coins\.$/);
    expect([team.state.players[0]!.items, team.state.players[0]!.purse]).toEqual([[], 0]);
    expect(hasKey(team.state.players[1]!, 'Laser key')).toBe(true);
    expect(await type('give all Big Ben', team)).toBe('Big Ben already has everything.');
    const friends = group('Friends', ['Ana']);
    const answer = await type('give all Ana', team, friends);
    for (const g of ['Team', 'Friends']) expect(answer).toContain(`give all Ana in ${g}`);
    expect([items(team)[0], items(friends)[0]]).toEqual([0, 0]);
    expect(await type('give all Ana in Friends', team, friends)).toMatch(/^Ana now has everything/);
    expect([items(team)[0], items(friends)[0]! > 20]).toEqual([0, true]);
    for (const line of ['help', 'give', 'give all']) expect(await type(line)).toContain('give all <player>');
  });

  it('asks which one when several have the name', async () => {
    const team = group('Team', ['Ana']);
    const friends = group('Friends', ['Ana', 'ana']);
    const answer = await type('give heart Ana', team, friends);
    expect(answer).toContain('give heart Ana in Team');
    expect(answer).toContain('give heart Ana in Friends');
    expect([items(team), items(friends)]).toEqual([[0], [0, 0]]);
    expect(await type('give heart Ana in friends', team, friends)).toMatch(/^Ana now has a heart\. \(2 players in Friends are named Ana: this is the first/);
    expect([items(team), items(friends)]).toEqual([[0], [1, 0]]);
  });
});

describe('moving players from the server window', () => {
  // `hall` with the start, and `cellar`, whose entrance is T1 at (200, 200).
  beforeEach(() => useRooms(testRooms()));
  afterEach(() => useRooms(null));

  const where = (g: GroupSession) => g.state.players.map((m) => theWorld()!.rooms.find((r) => m.x >= r.x && m.x <= r.x + r.w)!.id);

  it('lists the rooms, and names the commands in the help', async () => {
    expect((await type('ROOMS')).split('\n').map((l) => l.split(/\s{2,}/))).toEqual([['cellar', 'Cellar'], ['hall', 'The Hall']]);
    for (const part of ['rooms', 'teleport <player> <room or player>', 'items', 'give <item> <player>', 'reset-password <nickname>']) expect(await type('help')).toContain(part);
    for (const line of ['teleport', 'teleport Ana', 'teleport  Ana ']) expect(await type(line)).toContain('teleport <player> <room or player>');
  });

  it('sends one to a room and to a teammate, whatever the capital letters', async () => {
    const g = group('Team', ['Ana', 'Ben']);
    expect(await type('  Teleport ana CELLAR ', g)).toBe('Ana is now in cellar (Cellar), at the entrance.');
    g.tick();
    expect(where(g)).toEqual(['cellar', 'hall']);
    expect(await type('teleport Ben Ana', g)).toBe('Ben is now in cellar (Cellar), where Ana is.');
    g.tick();
    expect(where(g)).toEqual(['cellar', 'cellar']);
    await type('teleport Ana hall', g);
    expect(g.state.players[0]).toMatchObject(theWorld()!.start);
  });

  it('reads names with spaces, and takes a room before a teammate of its name', async () => {
    const g = group('Team', ['Big Ben', 'Ana Maria', 'Big', 'cellar']);
    const { start } = theWorld()!;
    const there = { x: start.x + 200, y: start.y + 60 };
    Object.assign(g.state.players[1]!, there);
    expect(await type('teleport  Big   Ben Ana  Maria', g)).toBe('Big Ben is now in hall (The Hall), where Ana Maria is.');
    expect(g.state.players[0]).toMatchObject(there);
    expect(await type('teleport Big cellar', g)).toBe('Big is now in cellar (Cellar), at the entrance.');
    const love = group('Team', ['Ann in Love', 'Big']);
    expect(await type('teleport Ann in Love cellar', love)).toContain('Ann in Love is now in cellar');
    expect(await type('teleport Big Ann in Love in Team', love)).toContain('Big is now in cellar (Cellar), where Ann in Love is.');
  });

  it("says why it can't, and moves nobody", async () => {
    const team = group('Team', ['Ana', 'Ben']);
    const friends = group('Friends', ['Dee']);
    const survivors = group('Old', ['Cy', 'Ed'], 'survival');
    const all = [team, friends, survivors];
    const before = JSON.stringify(all.map((g) => g.state));
    expect(await type('teleport Ana thron', ...all)).toBe('There is no room or teammate "thron". Type "rooms" to see all rooms.');
    expect(await type('teleport Zoe cellar', ...all)).toBe('No player named Zoe is in a group. In adventures: Ana in Team, Ben in Team, Dee in Friends.');
    expect(await type('teleport Big Zoe Ana', ...all)).toContain('No player named Big Zoe is');
    expect(await type('teleport Zoe nowhere')).toBe('No player named Zoe is in a group. Nobody is in an adventure right now.');
    expect(await type('teleport Ana Dee', ...all)).toBe('Ana and Dee are not in the same group.');
    expect(await type('teleport Ana ana', ...all)).toBe("Ana can't be sent to themselves.");
    expect(await type('teleport Ana cellar in Nowhere', ...all)).toBe('"Ana cellar" fits nobody in a group named Nowhere.');
    for (const to of ['cellar', 'Ed']) expect(await type(`teleport Cy ${to}`, ...all)).toBe('Cy is playing Survival: only players in an adventure can be moved.');
    expect(JSON.stringify(all.map((g) => g.state))).toBe(before);
    team.state.players[1]!.out = true;
    const body = { x: team.state.players[1]!.x, y: team.state.players[1]!.y };
    expect(await type('teleport Ben hall', ...all)).toContain('Ben is dead: a teammate with a heart');
    expect(team.state.players[1]).toMatchObject(body);
    team.state.phase = 'complete';
    expect(await type('teleport Ana cellar', ...all)).toContain('The adventure is over');
    expect(where(team)).toEqual(['hall', 'hall']);
  });

  it('asks which one when several groups have the name, and takes the first within one', async () => {
    const team = group('Team', ['Ana']);
    const friends = group('Friends', ['Ana', 'ana', 'Ben']);
    const answer = await type('teleport Ana cellar', team, friends);
    expect(answer).toContain('Nobody was moved');
    for (const g of ['Team', 'Friends']) expect(answer).toContain(`teleport Ana cellar in ${g}`);
    expect([where(team), where(friends)]).toEqual([['hall'], ['hall', 'hall', 'hall']]);
    expect(await type('teleport Ana cellar in friends', team, friends)).toMatch(/^Ana is now in cellar .* \(2 players in Friends are named Ana: this is the first/);
    expect([where(team), where(friends)]).toEqual([['hall'], ['cellar', 'hall', 'hall']]);
    expect(await type('teleport Ben Ana', friends)).toMatch(/where Ana is\. \(2 players in Friends are named Ana/);
    expect(where(friends)).toEqual(['cellar', 'hall', 'cellar']);
  });
});

describe('respawning from the server window', () => {
  beforeEach(() => useRooms({ a: roomFile(1920, 640, [start(200, 320), exit(1800, 320)]) }));
  afterEach(() => useRooms(null));

  const die = (g: GroupSession, ...slots: number[]) => {
    for (const i of slots) Object.assign(g.state.players[i]!, { out: true, outTick: 0, lives: 0 });
    g.tick();
  };
  const dead = (g: GroupSession) => g.state.players.map((m) => m.out);

  it('is named in the help, and says how to type it', async () => {
    expect(await type('help')).toContain('respawn <player>');
    for (const line of ['respawn', 'respawn  ']) expect(await type(line)).toContain('respawn <player>');
  });

  it('brings back a dead teammate, or the first of a group that has lost', async () => {
    const g = group('Team', ['Ana', 'Big Ben']);
    die(g, 1);
    expect(await type('respawn big ben', g)).toMatch(/^Big Ben is back in a .* with 2 lives\.$/);
    expect(dead(g)).toEqual([false, false]);
    die(g, 0, 1);
    expect(g.state.phase).toBe('lost');
    expect(await type('RESPAWN ana', g)).toContain('The adventure goes on.');
    g.tick();
    expect([g.state.phase, dead(g)]).toEqual(['playing', [false, true]]);
  });

  it('says why it brings back nobody', async () => {
    const g = group('Team', ['Ana']);
    expect(await type('respawn Ana', g)).toContain('Ana is alive');
    expect(await type('respawn Zoe', g)).toBe('No player named Zoe is in a group. In adventures: Ana in Team.');
    expect(await type('respawn Cy', group('Arena', ['Cy'], 'survival'))).toContain('only players in an adventure');
  });

  it('asks which one when several groups have the name', async () => {
    const [team, friends] = [group('Team', ['Ana']), group('Friends', ['Ana'])];
    die(team, 0);
    die(friends, 0);
    expect(await type('respawn Ana', team, friends)).toBe('There are several players named Ana. Nobody was respawned. Choose one:\n  respawn Ana in Team\n  respawn Ana in Friends');
    expect([dead(team), dead(friends)]).toEqual([[true], [true]]);
    expect(await type('respawn Ana in Friends', team, friends)).toContain('Ana is back');
    expect([dead(team), dead(friends)]).toEqual([[true], [false]]);
  });

  it('means the dead one of two with the same name in a group', async () => {
    const g = group('Team', ['Ben', 'Ben']);
    die(g, 1);
    expect(await type('respawn Ben', g)).toMatch(/Ben is back.*2 players in Team are named Ben/);
    expect(dead(g)).toEqual([false, false]);
    expect(await type('respawn Ben', g)).toContain('Ben is alive');
  });
});
