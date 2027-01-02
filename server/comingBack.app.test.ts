/// <reference types="node" />
/** Coming back into a group's adventure, and restoring one later, over real connections. */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { powerUpNumber } from '../src/adventure/carried';
import { testRooms } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import type { Member } from '../src/game/types';
import { REPLACES_SAVED_GROUP, type ServerMessage } from '../src/net/messages';
import { NOTHING_SAVED, startServer, type RunningServer } from './app';
import type { GroupSave } from './adventures';

const GRACE = 1000;
const WEEK = 7 * 24 * 3600_000;
let root: string;
let clock: number;
let server: RunningServer;
let logs: string[];
const start = async () => {
  server = await startServer({
    port: 0, host: '127.0.0.1', distDir: join(root, 'dist'), dataDir: join(root, 'data'), log: (m) => logs.push(m), saveDebounceMs: 1, emptyGroupGraceMs: GRACE, pongWaitMs: 100, now: () => clock,
  });
};
beforeEach(async () => {
  useRooms(testRooms());
  root = mkdtempSync(join(tmpdir(), 'arena-back-'));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist', 'index.html'), '<!doctype html>');
  clock = 1e9;
  logs = [];
  await start();
});
afterEach(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
  useRooms(null);
});

const until = async (test: () => unknown) => {
  for (let i = 0; i < 300 && !test(); i++) await new Promise((r) => setTimeout(r, 10));
  expect(test(), test.toString()).toBeTruthy();
};
const A = 'a'.repeat(32);
const B = 'b'.repeat(32);
type Hello = { token?: string; browser?: string; role?: string };
const connect = async (name: string, hello: Hello = {}, options = {}) => {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`, options);
  const messages: ServerMessage[] = [];
  ws.on('message', (d) => messages.push(JSON.parse(d.toString()) as ServerMessage));
  await new Promise((done) => ws.once('open', done));
  const send = (m: unknown) => ws.send(JSON.stringify(m));
  send({ t: 'hello', name, ...hello });
  const got = <T extends ServerMessage['t']>(t: T) => messages.filter((m): m is Extract<ServerMessage, { t: T }> => m.t === t).at(-1);
  return { ws, send, messages, got, joined: () => until(() => got('joined')), error: async () => (await until(() => got('error')), got('error')!.message) };
};
const quest = () => server.groups().find((g) => g.name === 'Quest')!;
const memberOf = (name: string): Member | undefined => quest().state.players.find((m) => m.name === name);
const create = { t: 'create', name: 'Quest', map: 'divide', game: 'adventure', difficulty: 'medium' };
const account = async (nickname: string): Promise<string> => {
  const r = await server.accounts.register(nickname, `${nickname}@example.com`, 'correct horse');
  if (!r.ok) throw new Error(r.error);
  return r.token;
};
const joinQuest = async (name: string, hello: Hello, options = {}) => {
  const c = await connect(name, hello, options);
  c.send({ t: 'join', groupId: quest().id });
  await c.joined();
  return c;
};
/** Something to know them by, in the cellar. */
const equip = (name: string, purse: number) => Object.assign(memberOf(name)!, { x: theWorld()!.exit.x - 300, y: 320, purse, lives: 2, fullLives: 4, items: [powerUpNumber('speed')], crafted: ['winged-boots'] });
const files = () => readdirSync(join(root, 'data', 'adventures')).filter((f) => f.endsWith('.json'));
const gone = (c: { ws: WebSocket }, n: number) => (c.ws.close(), until(() => quest().memberCount === n));

describe('Coming back', () => {
  it('a guest who reloads has everything, also as the only one in the group', async () => {
    const ana = await connect('Ana', { browser: A });
    ana.send(create);
    await ana.joined();
    equip('Ana', 77);
    await gone(ana, 0);
    await joinQuest('Ana', { browser: A });
    expect(memberOf('Ana')).toMatchObject({ purse: 77, fullLives: 4, crafted: ['winged-boots'], items: [powerUpNumber('speed')] });
    expect(quest().state.away).toEqual([]);
  });

  it('plays the class from the lobby, and comes back with the class and gear they had', async () => {
    const ana = await connect('Ana', { browser: A, role: 'mage' });
    ana.send(create);
    await ana.joined();
    const ben = await joinQuest('Ben', { browser: B, role: 'warrior' });
    await joinQuest('Cy', { role: 'wizard' });
    await joinQuest('Dee', {});
    expect(quest().state.players.map((m) => [m.role, m.weapon, m.fullLives])).toEqual([['mage', 'wand', 2], ['warrior', 'knife', 4], ['hunter', 'pistol', 2], ['hunter', 'pistol', 2]]);
    const gear = { items: (['sword', 'damage', 'leather-cap'] as const).map(powerUpNumber), weapon: 'sword', worn: { head: 'leather-cap' }, fitted: { sword: ['damage'] } } as const;
    Object.assign(memberOf('Ben')!, gear);
    await gone(ben, 3);
    await joinQuest('Ben', { browser: B, role: 'mage' });
    expect(memberOf('Ben')).toMatchObject({ role: 'warrior', ...gear });
  });

  it('someone in another browser with the same name is somebody else', async () => {
    const ben = await connect('Ben', { browser: B });
    ben.send(create);
    await ben.joined();
    const ana = await joinQuest('Ana', { browser: A });
    equip('Ana', 77);
    await gone(ana, 1);
    await joinQuest('Ana', { browser: B });
    expect(memberOf('Ana')!.purse).toBe(0);
    await joinQuest('Ana', { browser: A });
    expect(quest().state.players.map((m) => m.purse)).toEqual([0, 0, 77]);
  });

  it('a signed-in player is known in another browser', async () => {
    const token = await account('Ana');
    const ana = await connect('x', { token, browser: A });
    ana.send(create);
    await ana.joined();
    equip('Ana', 77);
    await gone(ana, 0);
    await joinQuest('y', { token, browser: B });
    expect(memberOf('Ana')!.purse).toBe(77);
  });

  it('a page that sends no key, or a wrong one, is somebody new', async () => {
    const ben = await connect('Ben', { browser: B });
    ben.send(create);
    await ben.joined();
    const ana = await joinQuest('Ana', { browser: 'Z' });
    equip('Ana', 77);
    await gone(ana, 1);
    expect([quest().state.away, quest().state.coins.map((c) => c.value)]).toEqual([[], [77]]);
  });

  it('an old connection that does not answer makes place for the new one', async () => {
    const ben = await connect('Ben', { browser: B });
    ben.send(create);
    await ben.joined();
    await joinQuest('Ana', { browser: A }, { autoPong: false });
    equip('Ana', 77);
    await joinQuest('Ana', { browser: A });
    expect(quest().state.players.map((m) => [m.name, m.purse])).toEqual([['Ben', 0], ['Ana', 77]]);
  });

  it('two windows that both answer are two players', async () => {
    const one = await connect('Ana', { browser: A });
    one.send(create);
    await one.joined();
    equip('Ana', 77);
    await joinQuest('Ana', { browser: A });
    expect(quest().state.players.map((m) => m.purse)).toEqual([77, 0]);
    expect(one.ws.readyState).toBe(WebSocket.OPEN);
  });

  it('no message, file or log line has a browser key, and no list tells who is who', async () => {
    const token = await account('Ana');
    const ana = await connect('Ana', { token, browser: A });
    ana.send(create);
    await ana.joined();
    const ben = await joinQuest('Ben', { browser: B });
    await until(() => ana.messages.length > 20);
    await gone(ben, 1);
    await server.close();
    const disk = [...files().map((f) => join('adventures', f)), 'groups.json'].map((f) => readFileSync(join(root, 'data', f), 'utf8')).join();
    expect(disk).toContain('guest:');
    for (const text of [disk, logs.join(), JSON.stringify(ana.messages), JSON.stringify(ben.messages)]) for (const key of [A, B]) expect(text).not.toContain(key);
    expect(JSON.stringify([...ana.messages, ...ben.messages])).not.toMatch(/guest:|account:/);
    await start();
  });
});

describe('The leader and the saved adventure', () => {
  /** Ana, signed in, leads Quest, and Ben is in it. */
  const both = async () => {
    const token = await account('Ana');
    const ana = await connect('Ana', { token, browser: A });
    ana.send(create);
    await ana.joined();
    const ben = await joinQuest('Ben', { browser: B });
    equip('Ana', 77);
    equip('Ben', 33);
    return { token, ana, ben };
  };
  const restore = async (token: string) => {
    const ana = await connect('Ana', { token, browser: B });
    ana.send({ t: 'restore' });
    return ana;
  };
  const removed = async () => {
    clock += WEEK;
    await until(() => server.groups().length === 0);
  };

  it('everyone hears for whom it is saved, and that a guest\'s is not', async () => {
    const { ben } = await both();
    await until(() => ben.got('lobby')!.groups[0]?.savedFor === 'Ana');
    const cy = await connect('Cy', { browser: B });
    cy.send({ ...create, name: 'Other' });
    await until(() => ben.got('lobby')!.groups.some((g) => g.name === 'Other' && g.savedFor === undefined));
    expect(files()).toHaveLength(1);
  });

  it.each([false, true])('is restored a week later with everyone\'s things (server restarted: %s)', async (restart) => {
    const { token, ana, ben } = await both();
    quest().state.runTicks = 24 * 3600;
    ben.send({ t: 'leave' });
    await until(() => quest().memberCount === 1);
    await gone(ana, 0);
    if (restart) {
      await server.close();
      clock += WEEK;
      await start();
    }
    await removed();
    const again = await restore(token);
    await again.joined();
    expect(memberOf('Ana')).toMatchObject({ purse: 77, fullLives: 4, crafted: ['winged-boots'] });
    expect(quest().state.runTicks).toBeGreaterThanOrEqual(24 * 3600);
    expect(quest().difficulty).toBe('medium');
    await joinQuest('Ben', { browser: B });
    expect(memberOf('Ben')).toMatchObject({ purse: 33, x: theWorld()!.exit.x - 300 });
    await until(() => again.got('lobby')!.groups[0]?.savedFor === 'Ana');
  });

  it('goes on after a restart in the middle of it, for whoever joins first', async () => {
    await both();
    await server.close();
    await start();
    await joinQuest('Ben', { browser: B });
    expect(memberOf('Ben')!.purse).toBe(33);
    expect(quest().state.away.map((a) => a.member.name)).toEqual(['Ana']);
  });

  it('a guest\'s group starts over after a restart', async () => {
    const ana = await connect('Ana', { browser: A });
    ana.send(create);
    await ana.joined();
    equip('Ana', 77);
    await server.close();
    await start();
    await joinQuest('Ana', { browser: A });
    expect(memberOf('Ana')!.purse).toBe(0);
  });

  it('includes what the others did after the leader had gone', async () => {
    const { token, ana, ben } = await both();
    await gone(ana, 1);
    memberOf('Ben')!.purse = 500;
    await gone(ben, 0);
    await removed();
    await (await restore(token)).joined();
    expect(quest().state.away.map((a) => a.member.purse)).toEqual([500]);
  });

  it('the leader joins those who are still playing, unless the group is full', async () => {
    const { token, ana } = await both();
    await gone(ana, 1);
    const others = [];
    for (const name of ['C', 'D', 'E']) others.push(await joinQuest(name, { browser: B }));
    const again = await restore(token);
    expect(await again.error()).toBe('That group is full.');
    await gone(others[0]!, 3);
    again.send({ t: 'restore' });
    await again.joined();
    expect([server.groups().length, memberOf('Ana')!.purse]).toEqual([1, 77]);
  });

  it('nobody else can restore it', async () => {
    const { ana, ben } = await both();
    for (const c of [ana, ben]) c.ws.close();
    await until(() => quest().memberCount === 0);
    await removed();
    const other = await account('Dee');
    for (const hello of [{ browser: B }, { token: other }, {}]) {
      const c = await connect('Ben', hello);
      c.send({ t: 'restore' });
      expect(await c.error()).toBe(NOTHING_SAVED);
    }
    expect(server.groups()).toEqual([]);
  });

  it('a new group asks first, and then the old one is played on without being saved', async () => {
    const { token, ana } = await both();
    await gone(ana, 1);
    const again = await connect('Ana', { token });
    again.send({ ...create, name: 'New' });
    expect(await again.error()).toBe(REPLACES_SAVED_GROUP);
    expect(server.groups()).toHaveLength(1);
    again.send({ ...create, name: 'New', replace: true });
    await again.joined();
    expect(server.groups().map((g) => [g.name, g.leader === null])).toEqual([['Quest', true], ['New', false]]);
    again.ws.close();
    await until(() => server.groups().find((g) => g.name === 'New')!.memberCount === 0);
    const back = await restore(token);
    await back.joined();
    expect(back.got('joined')!.groupName).toBe('New');
  });

  it('a Survival group asks nothing and replaces nothing', async () => {
    const { token } = await both();
    const again = await connect('Ana', { token });
    again.send({ t: 'create', name: 'Fun', map: 'divide' });
    await again.joined();
    expect(quest().leader).not.toBeNull();
  });

  it('stays when it is lost, as it can go on', async () => {
    await both();
    await until(() => files().length === 1);
    quest().state.phase = 'lost';
    await until(() => readFileSync(join(root, 'data', 'adventures', files()[0]!), 'utf8').includes('"phase":"lost"'));
  });

  it('is removed when it is complete, and the next one is saved', async () => {
    const { token, ana } = await both();
    await until(() => files().length === 1);
    quest().state.phase = 'complete';
    await until(() => files().length === 0);
    ana.send({ t: 'input', input: { action: true } });
    quest().state.shopTicks = 1000;
    for (const m of quest().state.players) ana.send({ t: 'input', input: { action: m.slot > 0 } });
    await until(() => quest().state.phase === 'playing');
    await until(() => files().length === 1);
    expect((JSON.parse(readFileSync(join(root, 'data', 'adventures', files()[0]!), 'utf8')) as GroupSave).players).toEqual(['Ana', 'Ben']);
    expect(token).toBeTruthy();
  });

  it('of other rooms can not be restored, and is replaced without asking', async () => {
    const { token } = await both();
    await server.close();
    const rooms = testRooms();
    useRooms({ ...rooms, cellar: rooms.cellar!.replace('700', '701') });
    clock += WEEK;
    await start();
    const again = await restore(token);
    expect(await again.error()).toBe(NOTHING_SAVED);
    again.send({ ...create, name: 'New' });
    await again.joined();
    expect(server.groups().at(-1)!.state.players.map((m) => m.purse)).toEqual([0]);
  });
});
