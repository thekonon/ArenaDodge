/// <reference types="node" />
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { ServerMessage } from '../src/net/messages';
import { NO_INPUT } from '../src/game/types';
import { contentTypeFor, resolveStaticPath, startServer, type RunningServer } from './app';

let root: string;
let server: RunningServer;

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'arena-server-'));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist', 'index.html'), '<!doctype html><title>game</title>');
  writeFileSync(join(root, 'secret.txt'), 'TOP-SECRET');
  server = await startServer({
    port: 0,
    host: '127.0.0.1',
    distDir: join(root, 'dist'),
    dataDir: join(root, 'data'),
    log: () => {},
    saveDebounceMs: 1,
  });
});

afterAll(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
});

function get(path: string): Promise<{ status: number; body: string }> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port: server.port, path }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => done({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', fail);
    req.end();
  });
}

/** A test client that keeps every message and can wait for one matching a test. */
class TestClient {
  readonly ws: WebSocket;
  readonly messages: ServerMessage[] = [];
  private waiters: { test: (m: ServerMessage) => boolean; done: (m: ServerMessage) => void }[] = [];

  constructor() {
    this.ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`);
    this.ws.on('message', (data) => {
      const msg = JSON.parse(data.toString()) as ServerMessage;
      this.messages.push(msg);
      this.waiters = this.waiters.filter((w) => (w.test(msg) ? (w.done(msg), false) : true));
    });
  }

  open(): Promise<void> {
    return new Promise((done) => this.ws.once('open', () => done()));
  }

  send(msg: unknown): void {
    this.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }

  waitFor<T extends ServerMessage>(test: (m: ServerMessage) => boolean): Promise<T> {
    const found = this.messages.find(test);
    if (found) return Promise.resolve(found as T);
    return new Promise((done, fail) => {
      const timer = setTimeout(() => fail(new Error('timed out waiting for a message')), 3000);
      this.waiters.push({ test, done: (m) => (clearTimeout(timer), done(m as T)) });
    });
  }
}

describe('static files', () => {
  it('serves the web app manifest with its own type', () => {
    expect(contentTypeFor('manifest.webmanifest')).toMatch(/^application\/manifest\+json/);
    expect(contentTypeFor('icon-192.png')).toBe('image/png');
  });

  it('serves the game page', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    expect(res.body).toContain('<title>game</title>');
  });

  it('never serves files outside dist', async () => {
    for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/%2e%2e%5csecret.txt']) {
      const res = await get(path);
      expect(res.body).not.toContain('TOP-SECRET');
    }
    expect(resolveStaticPath(join(root, 'dist'), '/..%2fsecret.txt')).toBeNull();
    expect(resolveStaticPath(join(root, 'dist'), '/%E0%A4%A')).toBeNull();
  });
});

describe('group play over WebSocket', () => {
  it('two clients create and join a group, send inputs and both get snapshots with 2 players', async () => {
    const ana = new TestClient();
    const ben = new TestClient();
    await Promise.all([ana.open(), ben.open()]);
    await ana.waitFor((m) => m.t === 'lobby');

    // Garbage never breaks the server.
    ana.send('not json');
    ana.send({ t: 'explode' });
    ana.send({ t: 'create', name: 'Friday' });
    expect((await ana.waitFor<Extract<ServerMessage, { t: 'error' }>>((m) => m.t === 'error')).message).toMatch(/name/);

    ana.send({ t: 'hello', name: 'Ana' });
    ana.send({ t: 'create', name: 'Friday' });
    const joined = await ana.waitFor<Extract<ServerMessage, { t: 'joined' }>>((m) => m.t === 'joined');
    expect(joined.slot).toBe(1);

    const lobby = await ben.waitFor<Extract<ServerMessage, { t: 'lobby' }>>(
      (m) => m.t === 'lobby' && m.groups.some((g) => g.name === 'Friday'),
    );
    const friday = lobby.groups.find((g) => g.name === 'Friday')!;
    expect(friday).toMatchObject({ members: 1, full: false, inRun: false });

    ben.send({ t: 'hello', name: 'Ben' });
    ben.send({ t: 'join', groupId: friday.id });
    expect((await ben.waitFor<Extract<ServerMessage, { t: 'joined' }>>((m) => m.t === 'joined')).slot).toBe(2);

    // Both get ready after the shop's start guard; the run starts with both players.
    await new Promise((r) => setTimeout(r, 600));
    ana.send({ t: 'input', input: { ...NO_INPUT, action: true } });
    ben.send({ t: 'input', input: { ...NO_INPUT, action: true } });
    const inRun = (m: ServerMessage) => m.t === 'snap' && m.state.phase === 'playing' && m.state.players.length === 2;
    const [snapA, snapB] = await Promise.all([ana.waitFor<Extract<ServerMessage, { t: 'snap' }>>(inRun), ben.waitFor<Extract<ServerMessage, { t: 'snap' }>>(inRun)]);
    expect(snapA.you).toBe(1);
    expect(snapB.you).toBe(2);
    expect(snapA.state.players.map((p) => p.name)).toEqual(['Ana', 'Ben']);

    // Ben moves right; Ana's snapshots show it.
    const startX = snapA.state.players[1]!.x;
    ben.send({ t: 'input', input: { ...NO_INPUT, right: true } });
    await ana.waitFor((m) => m.t === 'snap' && m.state.players[1] !== undefined && m.state.players[1].x > startX + 20);

    // Ana leaves; the group lists one member.
    ana.ws.close();
    await ben.waitFor((m) => m.t === 'lobby' && m.groups.some((g) => g.id === friday.id && g.members === 1));
    ben.ws.close();
  });

  it('refuses a fifth member', async () => {
    const clients = Array.from({ length: 5 }, () => new TestClient());
    await Promise.all(clients.map((c) => c.open()));
    clients.forEach((c, i) => c.send({ t: 'hello', name: `P${i}` }));
    clients[0]!.send({ t: 'create', name: 'Full' });
    const { groupId } = await clients[0]!.waitFor<Extract<ServerMessage, { t: 'joined' }>>((m) => m.t === 'joined');
    for (const c of clients.slice(1, 4)) {
      c.send({ t: 'join', groupId });
      await c.waitFor((m) => m.t === 'joined');
    }
    clients[4]!.send({ t: 'join', groupId });
    expect((await clients[4]!.waitFor<Extract<ServerMessage, { t: 'error' }>>((m) => m.t === 'error')).message).toMatch(/full/);
    for (const c of clients) c.ws.close();
  });
});

describe('artificial ping', () => {
  /** Starts a server with the given ping, makes a group and measures one input's way there and back. */
  async function roundTrip(simulatedPingMs?: number): Promise<{ ms: number; acks: number[] }> {
    const own = await startServer({ port: 0, host: '127.0.0.1', distDir: join(root, 'dist'), dataDir: join(root, `ping-${simulatedPingMs}`), log: () => {}, simulatedPingMs });
    const ws = new WebSocket(`ws://127.0.0.1:${own.port}/ws`);
    const acks: number[] = [];
    let sent = 0;
    const ms = await new Promise<number>((done, fail) => {
      ws.on('error', fail);
      ws.on('open', () => {
        // Sent together: they must arrive in this order to work at all.
        ws.send(JSON.stringify({ t: 'hello', name: 'Ana' }));
        ws.send(JSON.stringify({ t: 'create', name: 'Ping' }));
      });
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString()) as ServerMessage;
        if (msg.t === 'joined') {
          sent = performance.now();
          for (let n = 1; n <= 3; n++) ws.send(JSON.stringify({ t: 'input', n, input: NO_INPUT }));
        }
        if (msg.t !== 'snap') return;
        acks.push(msg.ack);
        if (msg.ack === 3) done(performance.now() - sent);
      });
    });
    ws.terminate();
    await own.close();
    return { ms, acks };
  }

  it('holds every message for half of it each way, in order; without it nothing is held', async () => {
    const [far, near] = await Promise.all([roundTrip(200), roundTrip()]);
    expect(far.ms).toBeGreaterThanOrEqual(199);
    expect(near.ms).toBeLessThan(150);
    expect(far.acks).toEqual([...far.acks].sort((a, b) => a - b));
  });
});
