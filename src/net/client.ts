/** The browser's connection to the game server: lobby updates, joining groups, inputs and snapshots. */
import type { InputState } from '../game/types';
import { parseServerMessage, WS_PATH, type ClientMessage, type GroupInfo, type Snapshot } from './messages';

/** How long to wait before trying the server again. */
export const RETRY_MS = 3000;

export interface NetEvents {
  /** The connection opened (true) or closed or failed (false). */
  status(connected: boolean): void;
  lobby(groups: GroupInfo[]): void;
  joined(groupName: string, slot: number): void;
  left(): void;
  error(message: string): void;
  snapshot(you: number, state: Snapshot): void;
}

export interface NetClient {
  readonly connected: boolean;
  create(playerName: string, groupName: string): void;
  join(playerName: string, groupId: string): void;
  leave(): void;
  sendInput(input: InputState): void;
}

/** The game server's WebSocket address: the page's own host (the dev server passes it on). */
export function serverUrl(location: Pick<Location, 'protocol' | 'host'>): string {
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${WS_PATH}`;
}

/** Connects, and keeps trying again every few seconds while the server can't be reached. */
export function createNetClient(url: string, events: NetEvents): NetClient {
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
      else if (msg.t === 'joined') events.joined(msg.groupName, msg.slot);
      else if (msg.t === 'left') events.left();
      else if (msg.t === 'error') events.error(msg.message);
      else events.snapshot(msg.you, msg.state);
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

  connect();
  return {
    get connected() {
      return connected;
    },
    create(playerName, groupName) {
      send({ t: 'hello', name: playerName });
      send({ t: 'create', name: groupName });
    },
    join(playerName, groupId) {
      send({ t: 'hello', name: playerName });
      send({ t: 'join', groupId });
    },
    leave: () => send({ t: 'leave' }),
    sendInput: (input) => send({ t: 'input', input }),
  };
}
