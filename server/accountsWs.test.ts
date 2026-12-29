/// <reference types="node" />
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { NO_INPUT } from '../src/game/types';
import { SIGN_IN_EXPIRED, type ServerMessage } from '../src/net/messages';
import { startServer, type RunningServer } from './app';

let root: string;
let server: RunningServer;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'arena-acc-ws-'));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist', 'index.html'), '<!doctype html>');
  server = await startServer({ port: 0, host: '127.0.0.1', distDir: join(root, 'dist'), dataDir: join(root, 'data'), log: () => {}, saveDebounceMs: 1 });
});
afterEach(async () => {
  await server.close();
  rmSync(root, { recursive: true, force: true });
});

class TestClient {
  readonly ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`);
  readonly messages: ServerMessage[] = [];
  private waiters: { test: (m: ServerMessage) => boolean; done: (m: ServerMessage) => void }[] = [];
  constructor() {
    this.ws.on('message', (data) => {
      const msg = JSON.parse(data.toString()) as ServerMessage;
      this.messages.push(msg);
      this.waiters = this.waiters.filter((w) => (w.test(msg) ? (w.done(msg), false) : true));
    });
  }
  open = () => new Promise<void>((done) => this.ws.once('open', () => done()));
  send = (msg: unknown) => this.ws.send(JSON.stringify(msg));
  waitFor<T extends ServerMessage>(test: (m: ServerMessage) => boolean, ms = 3000): Promise<T> {
    const found = this.messages.find(test);
    if (found) return Promise.resolve(found as T);
    return new Promise((done, fail) => {
      const timer = setTimeout(() => fail(new Error('timed out waiting for a message')), ms);
      this.waiters.push({ test, done: (m) => (clearTimeout(timer), done(m as T)) });
    });
  }
}

async function account(nickname: string): Promise<string> {
  const r = await server.accounts.register(nickname, `${nickname.toLowerCase()}@example.com`, 'correct horse');
  if (!r.ok) throw new Error(r.error);
  return r.token;
}
async function connected(): Promise<TestClient> {
  const c = new TestClient();
  await c.open();
  await c.waitFor((m) => m.t === 'lobby');
  return c;
}
type Snap = Extract<ServerMessage, { t: 'snap' }>;

describe('accounts in groups', () => {
  it('a signed-in player plays under their nickname, at their rank', async () => {
    const token = await account('Ana');
    const id = server.accounts.byToken(token)!.id;
    server.accounts.addScore(id, 45_600);
    const ana = await connected();
    ana.send({ t: 'hello', name: 'Somebody', token });
    ana.send({ t: 'create', name: 'Friday' });
    await ana.waitFor((m) => m.t === 'joined');
    const snap = await ana.waitFor<Snap>((m) => m.t === 'snap');
    expect(snap.state.players[0]).toMatchObject({ name: 'Ana', rank: 2 });
    ana.ws.close();
  });

  it('a sign-in the server does not know gets the expiry message and guest play', async () => {
    const ben = await connected();
    ben.send({ t: 'hello', name: 'Ben', token: 'not-a-real-token' });
    expect((await ben.waitFor<Extract<ServerMessage, { t: 'error' }>>((m) => m.t === 'error')).message).toBe(SIGN_IN_EXPIRED);
    ben.send({ t: 'create', name: 'Friday' });
    const snap = await ben.waitFor<Snap>((m) => m.t === 'snap');
    expect(snap.state.players[0]).toMatchObject({ name: 'Ben', rank: 0 });
    ben.ws.close();
  });

  it('a group run credits every signed-in player who played it, not a guest or a watcher', async () => {
    const [anaToken, cyToken, deeToken] = [await account('Ana'), await account('Cy'), await account('Dee')];
    const ana = await connected();
    const cy = await connected();
    const ben = await connected();
    ana.send({ t: 'hello', name: 'x', token: anaToken });
    ana.send({ t: 'create', name: 'Friday' });
    const { groupId } = await ana.waitFor<Extract<ServerMessage, { t: 'joined' }>>((m) => m.t === 'joined');
    cy.send({ t: 'hello', name: 'x', token: cyToken });
    cy.send({ t: 'join', groupId });
    ben.send({ t: 'hello', name: 'Ben' });
    ben.send({ t: 'join', groupId });
    await Promise.all([cy.waitFor((m) => m.t === 'joined'), ben.waitFor((m) => m.t === 'joined')]);
    await new Promise((r) => setTimeout(r, 600));
    for (const c of [ana, cy, ben]) c.send({ t: 'input', input: { ...NO_INPUT, action: true } });
    await ana.waitFor((m) => m.t === 'snap' && m.state.phase === 'playing');
    // Dee joins during the run and only watches it.
    const dee = await connected();
    dee.send({ t: 'hello', name: 'x', token: deeToken });
    dee.send({ t: 'join', groupId });
    await dee.waitFor((m) => m.t === 'joined');
    // Standing still, everyone is caught within a few seconds; the run ends.
    const ended = await ana.waitFor<Snap>((m) => m.t === 'snap' && m.state.phase === 'shop' && m.state.score > 0, 25_000);
    const score = ended.state.score;
    const credited = await ana.waitFor<Extract<ServerMessage, { t: 'account' }>>((m) => m.t === 'account');
    expect(credited.account).toMatchObject({ nickname: 'Ana', totalScore: score });
    expect((await cy.waitFor<Extract<ServerMessage, { t: 'account' }>>((m) => m.t === 'account')).account.totalScore).toBe(score);
    expect(server.accounts.byToken(deeToken)!.totalScore).toBe(0);
    expect(dee.messages.some((m) => m.t === 'account')).toBe(false);
    expect(ben.messages.some((m) => m.t === 'account')).toBe(false);
    for (const c of [ana, cy, ben, dee]) c.ws.close();
  }, 40_000);

  it('after a run lifts a player a rank, their member has the new rank in the shop', async () => {
    const token = await account('Ana');
    server.accounts.addScore(server.accounts.byToken(token)!.id, 19_999);
    const ana = await connected();
    ana.send({ t: 'hello', name: 'x', token });
    ana.send({ t: 'create', name: 'Solo-ish' });
    await ana.waitFor((m) => m.t === 'joined');
    await new Promise((r) => setTimeout(r, 600));
    ana.send({ t: 'input', input: { ...NO_INPUT, action: true } });
    await ana.waitFor((m) => m.t === 'snap' && m.state.phase === 'playing');
    await ana.waitFor((m) => m.t === 'account', 25_000);
    const shop = await ana.waitFor<Snap>((m) => m.t === 'snap' && m.state.phase === 'shop' && m.state.players[0]!.rank === 1);
    expect(shop.state.players[0]!.rank).toBe(1);
    ana.ws.close();
  }, 40_000);
});
