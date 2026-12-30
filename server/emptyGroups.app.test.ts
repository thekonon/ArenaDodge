/// <reference types="node" />
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { GroupInfo, ServerMessage } from '../src/net/messages';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { startServer, type RunningServer } from './app';

/** A short grace, in fake-clock units: the sweep then runs every 10 ms of real time. */
const GRACE = 40;
let root: string;
let clock: number;
let server: RunningServer | null;
let logs: string[];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'arena-empty-'));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist', 'index.html'), '<!doctype html>');
  clock = 1_000_000;
  server = null;
  logs = [];
});
afterEach(async () => {
  await server?.close();
  rmSync(root, { recursive: true, force: true });
});

async function start(): Promise<RunningServer> {
  await server?.close();
  server = await startServer({
    port: 0,
    host: '127.0.0.1',
    distDir: join(root, 'dist'),
    dataDir: join(root, 'data'),
    log: (m) => logs.push(m),
    saveDebounceMs: 1,
    emptyGroupGraceMs: GRACE,
    now: () => clock,
  });
  return server;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const savedGroups = (): { name: string; emptySince: number | null }[] =>
  JSON.parse(readFileSync(join(root, 'data', 'groups.json'), 'utf8')).groups;
/** Waits for the debounced save and a few sweeps. */
const settle = () => sleep(60);

class Client {
  readonly ws: WebSocket;
  readonly messages: ServerMessage[] = [];
  constructor(port: number) {
    this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    this.ws.on('message', (d) => this.messages.push(JSON.parse(d.toString()) as ServerMessage));
  }
  open = () => new Promise<void>((r) => this.ws.once('open', () => r()));
  send = (m: unknown) => this.ws.send(JSON.stringify(m));
  /** The newest group list this client was sent. */
  groups(): GroupInfo[] {
    const lobby = this.messages.filter((m) => m.t === 'lobby').at(-1);
    return lobby && lobby.t === 'lobby' ? lobby.groups : [];
  }
  async until(test: () => boolean): Promise<void> {
    for (let i = 0; i < 200 && !test(); i++) await sleep(10);
    expect(test()).toBe(true);
  }
}

async function client(): Promise<Client> {
  const c = new Client(server!.port);
  await c.open();
  return c;
}

/** Ana creates "Friday" and leaves it; Bo watches the lobby. */
async function emptyFriday(): Promise<{ ana: Client; bo: Client; id: string }> {
  const ana = await client();
  const bo = await client();
  ana.send({ t: 'hello', name: 'Ana' });
  ana.send({ t: 'create', name: 'Friday' });
  await ana.until(() => ana.messages.some((m) => m.t === 'joined'));
  const id = (ana.messages.find((m) => m.t === 'joined') as { groupId: string }).groupId;
  ana.send({ t: 'leave' });
  await ana.until(() => ana.messages.some((m) => m.t === 'left'));
  await bo.until(() => bo.groups().some((g) => g.name === 'Friday' && g.members === 0));
  return { ana, bo, id };
}

describe('empty groups are removed', () => {
  it('is kept and joinable during the grace, then gone from every list and the file', async () => {
    await start();
    const { bo } = await emptyFriday();
    clock += GRACE - 1;
    await settle();
    expect(bo.groups().map((g) => g.name)).toEqual(['Friday']);
    expect(savedGroups()).toEqual([expect.objectContaining({ name: 'Friday', emptySince: 1_000_000 })]);
    clock += 1;
    await bo.until(() => bo.groups().length === 0);
    await settle();
    expect(savedGroups()).toEqual([]);
    expect(logs).toContain('[groups] removed empty group "Friday"');
  });

  it('a join inside the grace keeps it, and the clock starts again when it empties', async () => {
    await start();
    const { bo, id } = await emptyFriday();
    clock += GRACE - 5;
    bo.send({ t: 'hello', name: 'Bo' });
    bo.send({ t: 'join', groupId: id });
    await bo.until(() => bo.messages.some((m) => m.t === 'joined'));
    clock += GRACE * 3;
    await settle();
    expect(bo.groups().map((g) => g.name)).toEqual(['Friday']);
    expect(savedGroups()[0]!.emptySince).toBeNull();
    // Bo's connection drops: that counts as leaving, and the full grace runs from then.
    bo.ws.terminate();
    const watcher = await client();
    await settle();
    clock += GRACE - 1;
    await settle();
    expect(watcher.groups().map((g) => g.name)).toEqual(['Friday']);
    clock += 1;
    await watcher.until(() => watcher.groups().length === 0);
  });

  it('a join to a removed group gets "no longer exists"', async () => {
    await start();
    const { bo, id } = await emptyFriday();
    clock += GRACE;
    await bo.until(() => bo.groups().length === 0);
    bo.send({ t: 'hello', name: 'Bo' });
    bo.send({ t: 'join', groupId: id });
    await bo.until(() => bo.messages.some((m) => m.t === 'error' && m.message === 'That group no longer exists.'));
  });
});

describe('empty time across a restart', () => {
  const save = (groups: object[]) => {
    mkdirSync(join(root, 'data'), { recursive: true });
    writeFileSync(join(root, 'data', 'groups.json'), JSON.stringify({ version: 1, groups }));
  };
  const group = (id: string, name: string, extra: object = {}) => ({
    id,
    name,
    progress: { ...DEFAULT_PROGRESS, cannons: [], coins: 900 },
    mapId: 'fortress',
    teleportMode: true,
    ...extra,
  });

  it('keeps counting a saved empty time, and drops a group whose time ran out while stopped', async () => {
    save([group('g-1', 'Soon', { emptySince: clock - 10 }), group('g-2', 'Late', { emptySince: clock - GRACE })]);
    await start();
    const c = await client();
    await c.until(() => c.groups().length === 1);
    expect(c.groups()[0]).toMatchObject({ name: 'Soon', map: 'fortress' });
    await settle();
    expect(savedGroups().map((g) => g.name)).toEqual(['Soon']);
    clock += GRACE - 11;
    await settle();
    expect(c.groups().map((g) => g.name)).toEqual(['Soon']);
    clock += 1;
    await c.until(() => c.groups().length === 0);
  });

  it('an old save (or one saved with players in it) starts the clock at start-up, and saves it', async () => {
    save([group('g-1', 'Old'), group('g-2', 'Busy', { emptySince: null })]);
    await start();
    const c = await client();
    await c.until(() => c.groups().length === 2);
    await settle();
    expect(savedGroups().map((g) => g.emptySince)).toEqual([clock, clock]);
    clock += GRACE - 1;
    await settle();
    expect(c.groups()).toHaveLength(2);
    clock += 1;
    await c.until(() => c.groups().length === 0);
  });

  it('a restart inside the grace keeps the group with its progress', async () => {
    await start();
    await emptyFriday();
    await settle();
    clock += GRACE / 2;
    await start();
    const c = await client();
    await c.until(() => c.groups().some((g) => g.name === 'Friday'));
    clock += GRACE / 2;
    await c.until(() => c.groups().length === 0);
  });
});
