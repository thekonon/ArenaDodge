/// <reference types="node" />
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { roomTitle } from '../src/adventure/adventure';
import { countOf, itemOf } from '../src/adventure/carried';
import { FUSE_TICKS } from '../src/adventure/items';
import { cracked, door, exit, item, roomFile, start as startAt, testRooms } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import { noise } from '../src/game/recordedRun';
import { DEFAULT_PROGRESS } from '../src/game/state';
import type { Vec } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { toSnapshot, type ServerMessage } from '../src/net/messages';
import { BROKEN_WORLD, startServer, type RunningServer } from './app';
import { FakeNetwork } from './fakeNetwork';
import { GroupSession } from './session';

beforeEach(() => useRooms(testRooms()));
afterEach(() => useRooms(null));

const quest = () => new GroupSession('q', 'Quest', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'ruins', false, 'adventure');
const pad = (key: string): Vec => theWorld()!.teleports.find((t) => t.key === key)!;

describe('an adventure group', () => {
  it('starts when its first member joins and is listed as an adventure', () => {
    const s = quest();
    expect(s.state.players).toHaveLength(0);
    expect(s.addMember('Ana')).toBe(1);
    s.tick();
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 1 });
    expect(s.info()).toMatchObject({ game: 'adventure', members: 1, inRun: true });
  });

  it('goes on when one of two leaves, and starts again after everyone has left', () => {
    const s = quest();
    s.addMember('Ana');
    s.addMember('Ben');
    for (let i = 0; i < 100; i++) s.tick();
    s.removeMember(1);
    s.tick();
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 101 });
    s.removeMember(2);
    s.addMember('Ben');
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 0 });
  });

  it('never credits a score, and uses the rank of whoever joins', () => {
    const s = quest();
    s.addMember('Ana');
    s.setRank(1, 7);
    expect(s.state.players[0]!.rank).toBe(7);
    s.tick();
    expect(s.takeEndedRun()).toBeNull();
    Object.assign(s.state.players[0]!, theWorld()!.exit);
    s.tick();
    expect(s.state.phase).toBe('complete');
    expect(s.takeEndedRun()).toBeNull();
    expect(s.takeProgressChange()).toBe(false);
  });

  it('starts from the beginning after a restart', () => {
    const s = quest();
    s.addMember('Ana');
    for (let i = 0; i < 50; i++) s.tick();
    const again = new GroupSession(s.id, s.name, s.progress, 7, s.mapId, s.teleportMode, s.game);
    again.addMember('Ana');
    expect(again.state).toMatchObject({ game: 'adventure', runTicks: 0 });
  });
});

describe('Group adventures react at once', () => {
  const steady = (ticks: number) => () => ticks;
  const net = (players: number, delay: (t: number, i: number) => number) => {
    const n = new FakeNetwork(players, delay, 'divide', 7, 'adventure');
    n.run(40);
    for (const p of n.players) p.worst = 0;
    return n;
  };
  it('a minute of walking, shooting and teleporting back and forth, 200 ms from the server, is never corrected', () => {
    const n = net(1, steady(6));
    const p = n.players[0]!;
    let teleports = 0;
    let room = roomTitle(p.me());
    let outward = true;
    for (let t = 0; t < 3600; t++) {
      const me = p.me();
      // Right from the start to the first teleport; from then on 60 units away from each one and back onto it.
      if (teleports > 0 && me.x > pad(room === 'Cellar' ? 'cellar/T1' : 'hall/T1').x + 60) outward = false;
      const right = outward;
      n.tick(() => ({ right, left: !right, fire: true, aimDir: { x: noise(t >> 4) - 0.5, y: 1 } }));
      const now = roomTitle(p.me());
      if (now !== room) {
        teleports++;
        outward = true;
      }
      room = now;
      if (p.last!.corrected) expect(p.last!.corrected.bullets, `bullets at ${t}`).toEqual(p.prediction.state!.bullets);
    }
    expect(teleports).toBeGreaterThan(10);
    expect(p.worst).toBe(0);
  });

  it('shows your own teleport on the tick you walk onto it', () => {
    const n = net(1, steady(6));
    const p = n.players[0]!;
    let t = 0;
    while (roomTitle(p.me()) !== 'Cellar' && t++ < 600) n.tick(() => ({ right: true }));
    expect(p.shown!.players[0]).toMatchObject({ x: pad('cellar/T1').x, y: pad('cellar/T1').y });
    expect(roomTitle(n.server.players[0]!)).toBe('The Hall');
    n.run(60, () => ({}));
    expect(roomTitle(p.me())).toBe('Cellar');
    expect(roomTitle(n.server.players[0]!)).toBe('Cellar');
  });

  it("never draws a teammate between rooms, on a steady or an uneven connection", () => {
    for (const delay of [steady(6), (t: number, i: number) => 1 + Math.floor(noise(t * 7 + i) * 6)]) {
      const n = net(2, delay);
      const rooms = new Set<string>();
      for (let t = 0; t < 700; t++) {
        n.tick((i) => ({ right: i === 0 }));
        const ana = n.players[1]!.shown!.players[0]!;
        const title = roomTitle(ana);
        rooms.add(title);
        expect(title, `tick ${t}: ${ana.x}, ${ana.y}`).not.toBe('');
        if (title === 'Cellar') expect(ana.x).toBeGreaterThanOrEqual(pad('cellar/T1').x);
      }
      expect([...rooms]).toEqual(['The Hall', 'Cellar']);
    }
  });

  it('is complete on every screen once the server says so, and starts again for everyone', () => {
    const n = net(2, steady(3));
    for (const m of n.server.players) Object.assign(m, theWorld()!.exit);
    n.run(20);
    for (const p of n.players) expect(p.shown!.phase).toBe('complete');
    n.run(40);
    n.tick((i) => ({ action: i === 1 }));
    n.run(20);
    for (const p of n.players) expect(roomTitle(p.shown!.players[0]!)).toBe('The Hall');
    expect(n.server.runTicks).toBeLessThan(25);
  });

  it("sends no walls, and each browser fills in the world's", () => {
    const n = net(4, steady(1));
    n.run(300, (i, t) => ({ fire: true, aimDir: { x: noise(i * 99 + (t >> 5)) - 0.5, y: noise(i * 77 + (t >> 5)) - 0.5 } }));
    const snapshot = toSnapshot(n.server);
    expect(snapshot.walls).toEqual([]);
    expect(n.server.walls).toHaveLength(1);
    expect(n.players[0]!.prediction.state!.walls).toBe(theWorld()!.walls);
    console.log(`an adventure update with 4 players shooting (${n.server.bullets.length} bullets): ${JSON.stringify(snapshot).length} bytes`);
  });
});

describe('Items react at once in groups', () => {
  /** A corridor to the right: buffs, a key, its door, dynamite, a cracked wall, a turret and a letter. */
  const corridor = {
    hall: roomFile(3840, 640, [
      startAt(200, 320), exit(3700, 320), item('speed', 400, 320), item('attack-speed', 500, 320), item('key', 600, 320, 'K'), door(900, 0, 20, 640, 'K'),
      item('dynamite', 1100, 320), item('turret', 1200, 320), cracked(1500, 0, 20, 640), item('letter', 1700, 320, 'Note', 'x'.repeat(1000)),
    ]),
  };
  const net = (players: number, delay: number) => {
    useRooms(corridor);
    const n = new FakeNetwork(players, () => delay, 'divide', 7, 'adventure');
    n.run(40);
    for (const p of n.players) p.worst = 0;
    return n;
  };

  it('is never corrected while one player uses everything, 200 ms from the server', () => {
    const n = net(1, 6);
    const p = n.players[0]!;
    const me = () => p.prediction.state!.players[0]!;
    let doorAt = 0;
    let lit = 0;
    for (let t = 1; t < 900; t++) {
      const press = { grenade: t === 300, turretTap: t === 320 || t === 330 || t === 340 };
      n.tick(() => ({ right: true, fire: true, aimDir: { x: 1, y: 0 }, ...press }));
      if (press.grenade) lit = p.prediction.state!.fuses.length;
      if (!doorAt && p.prediction.state!.opened.length) {
        doorAt = t;
        expect(n.server.opened).toEqual([]);
      }
      const { corrected } = p.last!;
      if (!corrected) continue;
      const now = p.prediction.state!;
      for (const key of ['taken', 'dropped', 'opened', 'fuses', 'turrets', 'blasts'] as const) expect(corrected[key], `${key} at ${t}`).toEqual(now[key]);
      expect(corrected.players[0]!.items, `items at ${t}`).toEqual(me().items);
    }
    expect(p.worst).toBe(0);
    expect(doorAt).toBeGreaterThan(0);
    expect(lit).toBe(1);
    expect(n.server.opened).toHaveLength(2);
    expect(me().x).toBeGreaterThan(1700);
    expect(countOf(me(), 'letter')).toBe(1);
    expect(FUSE_TICKS).toBe(180);
  });

  it("puts it right when a teammate was first, and shows a teammate's key and door everywhere", () => {
    const n = net(2, 6);
    const [ana, ben] = n.server.players;
    Object.assign(ana!, { x: 520, y: 320 });
    Object.assign(ben!, { x: 690, y: 320 });
    n.run(30);
    // Ben sets out a moment before Ana, so the server gives him the key while on her screen it still lies on the ground.
    let anaHadIt = false;
    for (let t = 0; t < 60; t++) {
      n.tick((i) => (i === 0 ? { right: t >= 4 && t < 18 } : { left: t < 16 }));
      anaHadIt ||= n.players[0]!.prediction.state!.players[0]!.items.some((i) => itemOf(i)!.kind === 'key');
    }
    n.run(30);
    const has = (s: { players: { items: number[] }[] }) => s.players.map((m) => m.items.filter((i) => itemOf(i)!.kind === 'key').length);
    expect(anaHadIt).toBe(true);
    expect(has(n.server)).toEqual([0, 1]);
    for (const p of n.players) expect(has(p.prediction.state!)).toEqual(has(n.server));
  });

  it('leaves what a player carried on the ground, and starts anew after everyone has left', () => {
    useRooms(corridor);
    const s = quest();
    s.addMember('Ana');
    s.addMember('Ben');
    Object.assign(s.state.players[0]!, { x: 600, y: 320 });
    s.tick();
    s.removeMember(1);
    expect(s.state.dropped).toHaveLength(1);
    Object.assign(s.state.players[0]!, { x: 600, y: 320 });
    s.tick();
    expect(countOf(s.state.players[0]!, 'key')).toBe(1);
    s.removeMember(2);
    s.addMember('Cy');
    expect(s.state).toMatchObject({ taken: [], dropped: [], opened: [] });
  });

  it('never sends the text of a letter', () => {
    const n = net(1, 1);
    Object.assign(n.server.players[0]!, { x: 1700, y: 320 });
    n.run(5);
    expect(countOf(n.server.players[0]!, 'letter')).toBe(1);
    expect(JSON.stringify(toSnapshot(n.server))).not.toContain('xxx');
  });
});

describe('over the real server', () => {
  let root: string;
  let server: RunningServer;
  const log: string[] = [];
  const start = () => startServer({ port: 0, host: '127.0.0.1', distDir: root, dataDir: join(root, 'data'), log: (m) => log.push(m), saveDebounceMs: 1 });
  beforeAll(async () => {
    useRooms(testRooms());
    root = mkdtempSync(join(tmpdir(), 'arena-adventure-'));
    server = await start();
  });
  afterAll(async () => {
    await server.close();
    rmSync(root, { recursive: true, force: true });
  });

  const client = async (name: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`);
    const messages: ServerMessage[] = [];
    ws.on('message', (d) => messages.push(JSON.parse(d.toString()) as ServerMessage));
    await new Promise((done) => ws.once('open', done));
    const send = (m: unknown) => ws.send(JSON.stringify(m));
    send({ t: 'hello', name });
    const wait = async <T extends ServerMessage['t']>(t: T, ok: (m: Extract<ServerMessage, { t: T }>) => boolean = () => true) => {
      for (let i = 0; i < 300; i++) {
        const m = messages.find((x): x is Extract<ServerMessage, { t: T }> => x.t === t && ok(x as Extract<ServerMessage, { t: T }>));
        if (m) return m;
        await new Promise((r) => setTimeout(r, 10));
      }
      throw new Error(`no ${t}`);
    };
    return { ws, send, wait, messages };
  };

  it('creates, lists, joins and saves an adventure group', async () => {
    const ana = await client('Ana');
    ana.send({ t: 'create', name: 'Quest', map: 'ruins', game: 'adventure' });
    const { groupId } = await ana.wait('joined');
    ana.send({ t: 'input', n: 1, input: { ...NO_INPUT, right: true } });
    await ana.wait('snap', (m) => m.state.game === 'adventure' && m.state.phase === 'playing' && m.ack === 1);
    const ben = await client('Ben');
    await ben.wait('lobby', (m) => m.groups.some((g) => g.id === groupId && g.game === 'adventure'));
    ben.send({ t: 'join', groupId });
    const snap = await ben.wait('snap', (m) => m.state.players.length === 2);
    expect(snap.state.players.every((m) => m.inRun)).toBe(true);
    ana.ws.close();
    ben.ws.close();
    await ana.wait('lobby');
    await server.close();
    const saved = JSON.parse(readFileSync(join(root, 'data', 'groups.json'), 'utf8')) as { groups: { game: string }[] };
    expect(saved.groups.map((g) => g.game)).toEqual(['adventure']);
    server = await start();
    const cy = await client('Cy');
    await cy.wait('lobby', (m) => m.groups.some((g) => g.name === 'Quest' && g.game === 'adventure'));
    cy.ws.close();
  });

  it('refuses to create or join one while the world has mistakes, and Survival still works', async () => {
    useRooms({ hall: roomFile(960, 640, []) });
    await server.close();
    server = await start();
    expect(log).toContain('[world] The world has no exit.');
    const ana = await client('Ana');
    ana.send({ t: 'create', name: 'Broken', map: 'divide', game: 'adventure' });
    expect((await ana.wait('error')).message).toBe(BROKEN_WORLD);
    const quest = (await ana.wait('lobby', (m) => m.groups.length > 0)).groups[0]!;
    ana.messages.length = 0;
    ana.send({ t: 'join', groupId: quest.id });
    expect((await ana.wait('error')).message).toBe(BROKEN_WORLD);
    ana.send({ t: 'create', name: 'Fine', map: 'divide' });
    await ana.wait('snap', (m) => m.state.game === 'survival' && m.state.phase === 'shop');
    ana.ws.close();
  });
});
