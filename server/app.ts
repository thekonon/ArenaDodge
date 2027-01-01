/// <reference types="node" />
/**
 * The game server: serves the built game, and runs every group's game over a WebSocket.
 */
import type { PlayerRole } from '../src/game/types';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { createReadStream, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, resolve, sep } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { theWorld, worldMistakes } from '../src/adventure/theWorld';
import { TICKS_PER_SECOND } from '../src/game/constants';
import { DEFAULT_PROGRESS } from '../src/game/state';
import {
  MAX_MESSAGE_BYTES,
  parseClientMessage,
  REPLACES_SAVED_GROUP,
  SIGN_IN_EXPIRED,
  toSnapshot,
  WS_PATH,
  type ClientMessage,
  type ServerMessage,
} from '../src/net/messages';
import { rankForTotal } from '../src/game/ranks';
import { canContinue } from '../src/adventure/checkpoints';
import { isUsable, unpackAdventure } from '../src/adventure/save';
import { createAccountStore, viewOf, type AccountStore } from './accounts';
import { createAdventureStore } from './adventures';
import { createApi } from './api';
import { EMPTY_GROUP_GRACE_MS, isExpired, loadedEmptySince } from './emptyGroups';
import { GroupSession, identityOfAccount } from './session';
import { createStore } from './store';
import { noteSeen, shouldSend, UpdateClock, type Received } from './updates';

/** Messages a connection may send per second; the rest are dropped. */
const MAX_MESSAGES_PER_SECOND = 200;
/** How long an old connection has to answer. */
const PONG_WAIT_MS = 1000;
/** Most groups the server keeps, so a flood of "create" can't fill the disk. */
const MAX_GROUPS = 200;
/** The last resort for a client that takes no data: with this much unsent it gets no snapshot (see also updates.ts). */
const MAX_BUFFERED_BYTES = 1 << 20;
/** Told to anyone who tries to play an adventure while the rooms have mistakes. */
export const BROKEN_WORLD = 'The adventure world has mistakes, so it can\'t be played now.';
/** Told to a leader whose saved adventure can't be restored. */
export const NOTHING_SAVED = 'You have no saved group adventure that can be continued.';
/** A group's adventure is saved this often while it is played, in ticks. */
const SAVE_EVERY_TICKS = 10 * TICKS_PER_SECOND;
const TICK_MS = 1000 / TICKS_PER_SECOND;
/** Most ticks a group catches up in one go after the process was busy. */
const MAX_CATCH_UP_TICKS = 5;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

/** The Content-Type the server sends for a file name. */
export const contentTypeFor = (file: string): string => CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';

export interface ServerOptions {
  port: number;
  host?: string;
  /** The built game (Vite's dist/). */
  distDir: string;
  /** Where groups.json, accounts.json and the saved adventures live. */
  dataDir: string;
  log?: (msg: string) => void;
  saveDebounceMs?: number;
  /** How long a group with no one in it is kept (default 5 minutes); shorter in tests. */
  emptyGroupGraceMs?: number;
  /** How long an old connection of a player who joins again has to show that it still works. */
  pongWaitMs?: number;
  /** The clock for empty groups (epoch ms); a fake one in tests. */
  now?: () => number;
  /** Test aid: an artificial ping. Every message is held for half of it in each direction (default 0). */
  simulatedPingMs?: number;
}

export interface RunningServer {
  port: number;
  /** The accounts, for the host's commands in the server window. */
  accounts: AccountStore;
  /** The groups there are now, for the same. */
  groups(): GroupSession[];
  close(): Promise<void>;
}

interface Client {
  ws: WebSocket;
  name: string | null;
  /** The class they play adventures as, from the hello. */
  role: PlayerRole;
  /** The signed-in account, from the hello's token; null for a guest. */
  accountId: string | null;
  /** What a group knows them by; null for a page that sent no key. */
  identity: string | null;
  /** Waiting to hear from their old connection before they join. */
  joining: boolean;
  group: GroupSession | null;
  slot: number;
  /** How far this browser has got with its group's updates. */
  received: Received;
  windowStart: number;
  windowCount: number;
}

/** The file under `root` for a request path, or null if it would leave `root` or can't be decoded. */
export function resolveStaticPath(root: string, urlPath: string): string | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(urlPath, 'http://x').pathname);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;
  const base = resolve(root);
  const file = resolve(join(base, pathname));
  return file === base || file.startsWith(base + sep) ? file : null;
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function serveStatic(distDir: string, req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const resolved = resolveStaticPath(distDir, req.url ?? '/');
  if (!resolved) {
    res.writeHead(400).end();
    return;
  }
  // Anything that isn't a built file gets the game page.
  const file = isFile(resolved) ? resolved : join(resolve(distDir), 'index.html');
  if (!isFile(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('The game is not built. Run npm run server.');
    return;
  }
  res.writeHead(200, {
    'Content-Type': contentTypeFor(file),
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}

export function startServer(options: ServerOptions): Promise<RunningServer> {
  const log = options.log ?? ((msg: string) => console.log(msg));
  const store = createStore(options.dataDir, { debounceMs: options.saveDebounceMs, warn: log });
  const accounts = createAccountStore(options.dataDir, { warn: log });
  const adventures = createAdventureStore(options.dataDir, { warn: log });
  const api = createApi(accounts, { adventures, log });
  // Where accounts are kept (back up this file); also shows the server is a build with accounts.
  log(`[accounts] saved in ${join(options.dataDir, 'accounts.json')}`);
  for (const m of worldMistakes()) log(`[world] ${m}`);
  const now = options.now ?? Date.now;
  const graceMs = options.emptyGroupGraceMs ?? EMPTY_GROUP_GRACE_MS;
  const groups = new Map<string, GroupSession>();
  const clients = new Set<Client>();

  const saveGroups = () =>
    store.scheduleSave(() =>
      [...groups.values()].map((g) => ({ id: g.id, name: g.name, progress: g.progress, mapId: g.mapId, teleportMode: g.teleportMode, game: g.game, difficulty: g.difficulty, leader: g.leader, emptySince: g.emptySince })),
    );

  /** The saved adventure of the group that this account leads, if it can be continued. */
  const savedGroup = (accountId: string | null) => {
    const saved = accountId === null ? null : adventures.get('group', accountId);
    return saved && theWorld() && isUsable(saved.summary) ? saved : null;
  };
  /** The state of that adventure, if it is the one of this group. */
  const savedStateOf = (accountId: string | null, groupId: string) => {
    const saved = savedGroup(accountId);
    const state = saved?.groupId === groupId ? unpackAdventure(structuredClone(saved.save)) : null;
    return saved && state ? { state, who: saved.who } : undefined;
  };
  let closing = false;
  /** Saves the group's adventure for its leader, or removes it once it is over for good. */
  const keepAdventure = (group: GroupSession) => {
    if (group.leader === null || closing) return;
    const { phase } = group.state;
    if (phase === 'complete' || (phase === 'lost' && !canContinue(group.state))) {
      if (adventures.get('group', group.leader)?.groupId === group.id) adventures.remove('group', group.leader);
    } else adventures.put('group', group.leader, group.save());
  };

  // Nobody is connected after a start, so every loaded group is empty: its saved time goes on counting,
  // or its clock starts now; one whose time ran out while the server was stopped is dropped.
  let startChanged = false;
  for (const g of store.load()) {
    const emptySince = loadedEmptySince(g.emptySince, now());
    if (emptySince !== g.emptySince) startChanged = true;
    if (isExpired(emptySince, now(), graceMs)) {
      log(`[groups] removed empty group "${g.name}"`);
      startChanged = true;
      continue;
    }
    const group = new GroupSession(g.id, g.name, g.progress, randomInt(2 ** 31), g.mapId, g.teleportMode, g.game, g.difficulty, savedStateOf(g.leader, g.id));
    group.leader = g.leader;
    group.emptySince = emptySince;
    groups.set(g.id, group);
  }
  if (startChanged) saveGroups();

  const holdMs = Math.max(0, options.simulatedPingMs ?? 0) / 2;
  if (holdMs > 0) log(`[test] artificial ping of ${holdMs * 2} ms`);
  /** Runs something at once, or half an artificial ping later (timers of one length keep their order). */
  const held = (run: () => void) => void (holdMs > 0 ? setTimeout(run, holdMs) : run());

  const sendText = (ws: WebSocket, text: string) =>
    held(() => {
      if (ws.readyState === ws.OPEN) ws.send(text);
    });
  const send = (client: Client, msg: ServerMessage) => sendText(client.ws, JSON.stringify(msg));

  let lobbyJson = '';
  /** Sends the group list to everyone, if it changed since the last time. */
  const broadcastLobby = (force = false) => {
    const list = [...groups.values()].map((g) => g.info(g.leader === null ? null : accounts.byId(g.leader)?.nickname)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const json = JSON.stringify({ t: 'lobby', groups: list } satisfies ServerMessage);
    if (json === lobbyJson && !force) return;
    lobbyJson = json;
    for (const c of clients) sendText(c.ws, json);
  };

  /** Adds a finished group run's score to every signed-in member who played it, and updates their rank. */
  const creditRun = (group: GroupSession) => {
    const ended = group.takeEndedRun();
    if (!ended) return;
    for (const c of clients) {
      if (c.group !== group || !c.accountId || !ended.slots.includes(c.slot)) continue;
      const account = accounts.addScore(c.accountId, ended.score);
      if (!account) continue;
      group.setRank(c.slot, rankForTotal(account.totalScore));
      send(c, { t: 'account', account: viewOf(account) });
    }
  };

  /** `lost`: the connection is gone, rather than that they left. */
  const leaveGroup = (client: Client, lost = false) => {
    const group = client.group;
    if (!group) return;
    group.removeMember(client.slot, lost);
    client.group = null;
    // The last player leaving ends the run: the others who played it (if any are still here) get it.
    creditRun(group);
    const emptied = group.memberCount === 0 && group.emptySince === null;
    // An empty group is removed after the grace period; its clock is saved so a restart keeps counting.
    if (emptied) group.emptySince = now();
    if (group.takeProgressChange() || emptied) saveGroups();
    if (emptied) keepAdventure(group);
  };

  /** Whether the connection answers in time. */
  const answers = (ws: WebSocket) =>
    new Promise<boolean>((done) => {
      const timer = setTimeout(() => done(false), options.pongWaitMs ?? PONG_WAIT_MS);
      ws.once('pong', () => {
        clearTimeout(timer);
        done(true);
      });
      ws.ping();
    });
  /** Joins the group once it is clear that no dead connection of the same player is still in it. */
  const joinAgain = async (client: Client, group: GroupSession) => {
    if (client.joining) return;
    client.joining = true;
    const old = [...clients].filter((c) => c !== client && c.group === group && c.identity !== null && c.identity === client.identity);
    await Promise.all(
      old.map(async (c) => {
        if (c.ws.readyState === c.ws.OPEN && (await answers(c.ws))) return;
        leaveGroup(c, true);
        c.ws.terminate();
      }),
    );
    client.joining = false;
    if (!clients.has(client) || client.group) return;
    if (groups.get(group.id) === group) joinGroup(client, group);
    else send(client, { t: 'error', message: 'That group no longer exists.' });
    broadcastLobby();
  };
  const enter = (client: Client, group: GroupSession) => {
    const inIt = group.game === 'adventure' && client.identity !== null && group.slotOf(client.identity) !== null;
    if (inIt) void joinAgain(client, group);
    else joinGroup(client, group);
  };

  const joinGroup = (client: Client, group: GroupSession) => {
    const slot = group.addMember(client.name!, client.identity, client.role);
    if (slot === null) {
      send(client, { t: 'error', message: 'That group is full.' });
      return;
    }
    client.group = group;
    client.slot = slot;
    client.received = { sentAt: 0, seen: null };
    if (group.emptySince !== null) {
      group.emptySince = null;
      saveGroups();
    }
    const account = client.accountId ? accounts.byId(client.accountId) : null;
    if (account) group.setRank(slot, rankForTotal(account.totalScore));
    send(client, { t: 'joined', groupId: group.id, groupName: group.name, slot });
  };

  const handle = (client: Client, msg: ClientMessage) => {
    switch (msg.t) {
      case 'hello': {
        // A signed-in player always plays under their nickname, whatever name the page sent.
        const account = msg.token ? accounts.byToken(msg.token) : null;
        client.accountId = account?.id ?? null;
        client.name = account?.nickname ?? msg.name;
        client.role = msg.role ?? 'hunter';
        // Only a hash of the browser's key is kept, since it is saved with the adventure.
        client.identity = account ? identityOfAccount(account.id) : msg.browser ? `guest:${createHash('sha256').update(`${msg.browser}\n${msg.name}`).digest('hex')}` : null;
        if (msg.token && !account) send(client, { t: 'error', message: SIGN_IN_EXPIRED });
        return;
      }
      case 'create': {
        if (!client.name) return send(client, { t: 'error', message: 'Choose a name first.' });
        if (msg.game === 'adventure' && !theWorld()) return send(client, { t: 'error', message: BROKEN_WORLD });
        if (groups.size >= MAX_GROUPS) return send(client, { t: 'error', message: 'There are too many groups.' });
        const leader = msg.game === 'adventure' ? client.accountId : null;
        if (!msg.replace && savedGroup(leader)) return send(client, { t: 'error', message: REPLACES_SAVED_GROUP });
        leaveGroup(client);
        // What they led before is played on without being saved.
        if (leader !== null) for (const g of groups.values()) if (g.leader === leader) g.leader = null;
        const group = new GroupSession(randomUUID(), msg.name, { ...DEFAULT_PROGRESS, cannons: [] }, randomInt(2 ** 31), msg.map, false, msg.game, msg.difficulty);
        group.leader = leader;
        groups.set(group.id, group);
        saveGroups();
        joinGroup(client, group);
        keepAdventure(group);
        return;
      }
      case 'join': {
        if (!client.name) return send(client, { t: 'error', message: 'Choose a name first.' });
        const group = groups.get(msg.groupId);
        if (!group) return send(client, { t: 'error', message: 'That group no longer exists.' });
        if (client.group === group) return;
        if (group.game === 'adventure' && !theWorld()) return send(client, { t: 'error', message: BROKEN_WORLD });
        leaveGroup(client);
        enter(client, group);
        return;
      }
      case 'restore': {
        const saved = savedGroup(client.accountId);
        if (!saved || !client.name) return send(client, { t: 'error', message: NOTHING_SAVED });
        if (client.group?.id === saved.groupId) return;
        let group = groups.get(saved.groupId);
        if (!group) {
          const run = savedStateOf(client.accountId, saved.groupId);
          if (!run) return send(client, { t: 'error', message: NOTHING_SAVED });
          if (groups.size >= MAX_GROUPS) return send(client, { t: 'error', message: 'There are too many groups.' });
          group = new GroupSession(saved.groupId, saved.name, { ...DEFAULT_PROGRESS, cannons: [] }, 0, undefined, false, 'adventure', saved.summary.difficulty, run);
          group.leader = client.accountId;
          groups.set(group.id, group);
          saveGroups();
        }
        leaveGroup(client);
        enter(client, group);
        return;
      }
      case 'leave':
        leaveGroup(client);
        send(client, { t: 'left' });
        return;
      case 'input':
        if (msg.seen !== undefined && !noteSeen(client.received, msg.seen)) return;
        client.group?.setInput(client.slot, msg.input, msg.n);
        return;
    }
  };

  const http = createServer((req, res) => {
    if (!api(req, res)) serveStatic(options.distDir, req, res);
  });
  const wss = new WebSocketServer({ server: http, path: WS_PATH, maxPayload: MAX_MESSAGE_BYTES });

  wss.on('connection', (ws) => {
    const client: Client = { ws, name: null, role: 'hunter', accountId: null, identity: null, joining: false, group: null, slot: 0, received: { sentAt: 0, seen: null }, windowStart: Date.now(), windowCount: 0 };
    clients.add(client);
    sendText(ws, lobbyJson || JSON.stringify({ t: 'lobby', groups: [] }));
    ws.on('message', (data, isBinary) => {
      if (isBinary) return;
      const now = Date.now();
      if (now - client.windowStart >= 1000) {
        client.windowStart = now;
        client.windowCount = 0;
      }
      if (++client.windowCount > MAX_MESSAGES_PER_SECOND) return;
      const text = data.toString();
      held(() => {
        // Closed while the message was held: they have already left.
        if (!clients.has(client)) return;
        const msg = parseClientMessage(text);
        if (msg) handle(client, msg);
        broadcastLobby();
      });
    });
    ws.on('close', () => {
      leaveGroup(client, true);
      clients.delete(client);
      broadcastLobby();
    });
    ws.on('error', () => ws.terminate());
  });

  // One fixed-step loop for every group with members: 60 ticks per second, and a snapshot to each member when one is due.
  const updateClocks = new WeakMap<GroupSession, UpdateClock>();
  /** What each adventure was like when it was last saved. */
  const lastKept = new WeakMap<GroupSession, { phase: string; runTicks: number }>();
  let last = performance.now();
  let acc = 0;
  const loop = setInterval(() => {
    const now = performance.now();
    acc = Math.min(acc + (now - last), TICK_MS * MAX_CATCH_UP_TICKS);
    last = now;
    if (acc < TICK_MS) return;
    let ticks = 0;
    while (acc >= TICK_MS) {
      acc -= TICK_MS;
      ticks++;
    }
    for (const group of groups.values()) {
      if (group.memberCount === 0) continue;
      for (let i = 0; i < ticks; i++) {
        group.tick();
        creditRun(group);
      }
      if (group.takeProgressChange()) saveGroups();
      if (group.leader !== null) {
        const { phase, runTicks } = group.state;
        const kept = lastKept.get(group);
        if (!kept || kept.phase !== phase || runTicks < kept.runTicks || runTicks - kept.runTicks >= SAVE_EVERY_TICKS) {
          lastKept.set(group, { phase, runTicks });
          keepAdventure(group);
        }
      }
      let updates = updateClocks.get(group);
      if (!updates) updateClocks.set(group, (updates = new UpdateClock()));
      if (!updates.due(group.state, ticks)) continue;
      const stateJson = JSON.stringify(toSnapshot(group.state));
      const at = Math.round(now);
      for (const c of clients) {
        if (c.group !== group || c.ws.readyState !== c.ws.OPEN || c.ws.bufferedAmount > MAX_BUFFERED_BYTES) continue;
        if (!shouldSend(c.received, at)) continue;
        c.received.sentAt = at;
        sendText(c.ws, `{"t":"snap","you":${c.slot},"ack":${group.ack(c.slot)},"at":${at},"state":${stateJson}}`);
      }
    }
    broadcastLobby();
  }, 4);

  // Removes groups nobody has been in for the grace period, and tells everyone.
  const sweep = setInterval(
    () => {
      let removed = false;
      for (const [id, group] of groups) {
        if (group.memberCount > 0 || !isExpired(group.emptySince, now(), graceMs)) continue;
        groups.delete(id);
        log(`[groups] removed empty group "${group.name}"`);
        removed = true;
      }
      if (!removed) return;
      saveGroups();
      broadcastLobby();
    },
    Math.min(1000, Math.max(10, graceMs / 4)),
  );

  return new Promise((resolvePromise, reject) => {
    http.once('error', reject);
    http.listen(options.port, options.host ?? '0.0.0.0', () => {
      const port = (http.address() as AddressInfo).port;
      resolvePromise({
        port,
        accounts,
        groups: () => [...groups.values()],
        close: async () => {
          for (const g of groups.values()) if (g.memberCount > 0) keepAdventure(g);
          closing = true;
          await new Promise<void>((done) => {
            clearInterval(loop);
            clearInterval(sweep);
            for (const c of clients) c.ws.terminate();
            wss.close();
            store.flush();
            accounts.flush();
            http.close(() => done());
          });
          await adventures.flush();
        },
      });
    });
  });
}
