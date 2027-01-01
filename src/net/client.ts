/** The browser's connection to the game server: lobby updates, joining groups, inputs and snapshots. */
import type { PlayerRole, Difficulty, GameKind, InputState, MapId } from '../game/types';
import type { AccountView } from './accountMessages';
import { parseServerMessage, WS_PATH, type ClientMessage, type GroupInfo } from './messages';
import type { Update } from './prediction';

/** How long to wait before trying the server again. */
export const RETRY_MS = 3000;

export interface NetEvents {
  /** The connection opened (true) or closed or failed (false). */
  status(connected: boolean): void;
  lobby(groups: GroupInfo[]): void;
  joined(groupName: string, slot: number, groupId: string): void;
  left(): void;
  error(message: string): void;
  /** The group's game as the server has it, about 20 times a second in a run. */
  update(update: Update): void;
  /** Your account after a group run was added to your total. */
  account?(account: AccountView): void;
}

export interface NetClient {
  readonly connected: boolean;
  /** `replace`: the player was told that their saved group adventure will be lost. */
  create(playerName: string, groupName: string, map: MapId, game: GameKind, difficulty: Difficulty, replace?: boolean): void;
  /** Goes on with the saved group adventure of the signed-in player. */
  restore(playerName: string): void;
  join(playerName: string, groupId: string): void;
  leave(): void;
  /** Your input number `n`, and the `at` of the newest update received (see prediction.ts). */
  sendInput(input: InputState, n: number, seen?: number): void;
}

/** The game server's WebSocket address: the page's own host (the dev server passes it on). */
export function serverUrl(location: Pick<Location, 'protocol' | 'host'>): string {
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${WS_PATH}`;
}

/** Connects, and keeps trying again every few seconds while the server can't be reached. */
export function createNetClient(url: string, events: NetEvents, token: () => string | null = () => null, browser?: string, role: () => PlayerRole = () => 'hunter'): NetClient {
  let socket: WebSocket | null = null;
  let connected = false;

  const connect = () => {
    const ws = new WebSocket(url);
    socket = ws;
    ws.onopen = () => {
      connected = true;
      events.status(true);
    };
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return;
      const msg = parseServerMessage(e.data);
      if (!msg) return;
      if (msg.t === 'lobby') events.lobby(msg.groups);
      else if (msg.t === 'joined') events.joined(msg.groupName, msg.slot, msg.groupId);
      else if (msg.t === 'left') events.left();
      else if (msg.t === 'error') events.error(msg.message);
      else if (msg.t === 'account') events.account?.(msg.account);
      else events.update(msg);
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      const was = connected;
      connected = false;
      socket = null;
      // A failed first try reports too, so the lobby can say group play is unavailable.
      if (was || !reportedDown) events.status(false);
      reportedDown = true;
      setTimeout(connect, RETRY_MS);
    };
  };
  let reportedDown = false;

  const send = (msg: ClientMessage) => {
    if (socket && connected) socket.send(JSON.stringify(msg));
  };
  // With a sign-in, the server plays you under your account's nickname and credits your runs.
  const hello = (name: string) => {
    const t = token();
    send({ t: 'hello', name, ...(t ? { token: t } : {}), ...(browser ? { browser } : {}), role: role() });
  };

  connect();
  return {
    get connected() {
      return connected;
    },
    create(playerName, groupName, map, game, difficulty, replace = false) {
      hello(playerName);
      send({ t: 'create', name: groupName, map, game, difficulty, ...(replace ? { replace: true } : {}) });
    },
    restore(playerName) {
      hello(playerName);
      send({ t: 'restore' });
    },
    join(playerName, groupId) {
      hello(playerName);
      send({ t: 'join', groupId });
    },
    leave: () => send({ t: 'leave' }),
    sendInput: (input, n, seen) => send({ t: 'input', input, n, seen }),
  };
}
