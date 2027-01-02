/**
 * Messages between the browser and the game server, as JSON text over one WebSocket, and the checks
 * that turn untrusted text into them. Shared by the client and the server.
 */
import { parseRole } from '../adventure/arms';
import { parseDifficulty } from '../adventure/difficulty';
import { packBullets, type PackedBullet } from '../adventure/packedBullets';
import { packWaiting, type Waiting } from '../adventure/waiting';
import { DEFAULT_MAP_ID, isMapId, maxMapSize } from '../game/maps';
import type { Difficulty, Drop, GameKind, GameState, InputState, MapId, PlayerRole } from '../game/types';
import { NO_INPUT } from '../game/types';
import type { AccountView } from './accountMessages';

/** Path of the WebSocket on the game server (proxied there by the dev server). */
export const WS_PATH = '/ws';
/** Largest message the server accepts; anything bigger closes the connection. */
export const MAX_MESSAGE_BYTES = 4096;
export const PLAYER_NAME_MAX = 16;
export const GROUP_NAME_MAX = 20;
const GROUP_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
/** A sign-in token as the server hands them out (base64url). */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
/** A browser's own key: 128 random bits as hex. */
export const BROWSER_KEY_PATTERN = /^[0-9a-f]{32}$/;
/** Sent instead of creating an Adventure group, unless the player has been asked already. */
export const REPLACES_SAVED_GROUP = 'You have a saved group adventure, which will be lost. Press Create group again to start a new one.';
/** Sent when a hello carries a sign-in the server doesn't know (signed out elsewhere, or reset). */
export const SIGN_IN_EXPIRED = 'Your sign-in has expired. Please sign in again.';

export type ClientMessage =
  /** `token`: the browser's sign-in, if any; the server then uses the account's nickname as the name. */
  /** `browser`: a random key that only this browser has (see `browserKey.ts`), by which a group knows a guest who comes back. */
  /** `role`: the class they play adventures as, hunter unless it says another. */
  | { t: 'hello'; name: string; token?: string; browser?: string; role?: PlayerRole }
  /** `map`: the map the group starts on (anything unknown gives Divide). `game`: Survival unless it says adventure. `difficulty`: of an adventure, Easy unless it says another. */
  /** `replace`: the player knows that their saved group adventure will be lost. */
  | { t: 'create'; name: string; map: MapId; game: GameKind; difficulty: Difficulty; replace?: true }
  /** Goes on with the saved adventure of the group that the signed-in player leads. */
  | { t: 'restore' }
  | { t: 'join'; groupId: string }
  | { t: 'leave' }
  /**
   * `n` counts a member's inputs up from 1 after each `joined`; `seen` is the `at` of the newest update
   * they have received. A page from before these leaves them out.
   */
  | { t: 'input'; input: InputState; n?: number; seen?: number };

export interface GroupInfo {
  id: string;
  name: string;
  /** Connected members. */
  members: number;
  full: boolean;
  /** A run is being played. */
  inRun: boolean;
  /** The map the group plays on (Survival). */
  map: MapId;
  game: GameKind;
  /** Of an adventure. */
  difficulty: Difficulty;
  /** An adventure that is saved: for whom, by nickname. */
  savedFor?: string;
}

/** A group's game as the browser sees it: everything but the RNG state, and of those who are gone only some names. */
export type Snapshot = Omit<GameState, 'rng' | 'away'> & {
  /** An adventure's enemies in rooms without players (see `src/adventure/waiting.ts`); they aren't in the lists. */
  waiting?: Waiting;
  /** An adventure's bullets, in short (see `src/adventure/packedBullets.ts`); `bullets` is empty then. */
  shots?: PackedBullet[];
};

export type ServerMessage =
  | { t: 'lobby'; groups: GroupInfo[] }
  | { t: 'joined'; groupId: string; groupName: string; slot: number }
  | { t: 'left' }
  /** Your account after a group run was added to your total score. */
  | { t: 'account'; account: AccountView }
  | { t: 'error'; message: string }
  /**
   * `you` is the receiver's slot, `ack` the number of their last input the game has used (0 before the
   * first), and `at` the server's clock in ms.
   */
  | { t: 'snap'; you: number; ack: number; at: number; state: Snapshot };

/** What a message or save file says a group plays; anything unknown, or nothing as in older ones, is Survival. */
export const parseGameKind = (raw: unknown): GameKind => (raw === 'adventure' ? 'adventure' : 'survival');

/**
 * A display name: control characters removed, spaces trimmed and runs of spaces squeezed; null if
 * nothing is left or it is longer than `max` characters.
 */
export function cleanName(raw: unknown, max: number): string | null {
  if (typeof raw !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const name = raw.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= max ? name : null;
}

const INPUT_FLAGS = [
  'up',
  'down',
  'left',
  'right',
  'action',
  'fire',
  'autoFire',
  'buy1',
  'grenade',
  'buy2',
  'laser',
  'dash',
  'skill',
  'pause',
  'buy3',
  'buy4',
  'buy5',
  'buy6',
  'buy7',
  'buy8',
  'buy9',
  'buy0',
  'turret',
  'turretTap',
  'rotate',
  'place',
  'layout',
  'mapMenu',
  'teleport',
  'close',
  'pointerDown',
  'reset',
] as const satisfies readonly (keyof InputState)[];

/** More drops, or uses of gear, than this in one input are ignored. */
const MAX_DROPS = 8;
/** Like `wear:leather-cap` (see `src/adventure/gear.ts`). */
const GEAR_PATTERN = /^[a-z]{2,5}(:[a-z-]{1,20})?$/;
const isGear = (raw: unknown): raw is string => typeof raw === 'string' && GEAR_PATTERN.test(raw);
const isDrop = (raw: unknown): raw is Drop => raw === 'coins' || (Number.isSafeInteger(raw) && (raw as number) >= 0);

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Two finite numbers as a vector, or null. */
function finiteVec(raw: unknown): { x: number; y: number } | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { x, y } = raw as Record<string, unknown>;
  return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/**
 * An input from untrusted data: each key flag is used only if it is exactly true (anything else is
 * off), and the aim only if it is two finite numbers, clamped to the arena.
 */
export function sanitizeInput(raw: unknown): InputState {
  const input: InputState = { ...NO_INPUT };
  if (typeof raw !== 'object' || raw === null) return input;
  const r = raw as Record<string, unknown>;
  for (const flag of INPUT_FLAGS) input[flag] = r[flag] === true;
  const aim = finiteVec(r.aim);
  // A map position during a run, so clamped to the largest map.
  if (aim) {
    const { width, height } = maxMapSize();
    input.aim = { x: clamp(aim.x, 0, width), y: clamp(aim.y, 0, height) };
  }
  // The movement stick: at most full strength, so a client can't move faster than the keyboard.
  const move = finiteVec(r.move);
  if (move) {
    const length = Math.hypot(move.x, move.y);
    input.move = length > 1 ? { x: move.x / length, y: move.y / length } : move;
  }
  // The aim stick: any direction but none.
  const aimDir = finiteVec(r.aimDir);
  if (aimDir && (aimDir.x !== 0 || aimDir.y !== 0)) input.aimDir = aimDir;
  // Whether the player has it and may drop it, the game decides.
  const drop = Array.isArray(r.drop) ? r.drop.slice(0, MAX_DROPS).filter(isDrop) : [];
  if (drop.length > 0) input.drop = drop;
  const gear = Array.isArray(r.gear) ? r.gear.slice(0, MAX_DROPS).filter(isGear) : [];
  if (gear.length > 0) input.gear = gear;
  return input;
}

/** A message from a browser, or null if it is not valid JSON or not a known, well-formed message. */
export function parseClientMessage(text: string): ClientMessage | null {
  if (text.length > MAX_MESSAGE_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  switch (r.t) {
    case 'hello': {
      const name = cleanName(r.name, PLAYER_NAME_MAX);
      if (!name) return null;
      const msg: ClientMessage = { t: 'hello', name };
      if (typeof r.token === 'string' && TOKEN_PATTERN.test(r.token)) msg.token = r.token;
      if (typeof r.browser === 'string' && BROWSER_KEY_PATTERN.test(r.browser)) msg.browser = r.browser;
      if (r.role !== undefined) msg.role = parseRole(r.role);
      return msg;
    }
    case 'create': {
      const name = cleanName(r.name, GROUP_NAME_MAX);
      return name ? { t: 'create', name, map: isMapId(r.map) ? r.map : DEFAULT_MAP_ID, game: parseGameKind(r.game), difficulty: parseDifficulty(r.difficulty), ...(r.replace === true ? { replace: true as const } : {}) } : null;
    }
    case 'join':
      return typeof r.groupId === 'string' && GROUP_ID_PATTERN.test(r.groupId) ? { t: 'join', groupId: r.groupId } : null;
    case 'leave':
      return { t: 'leave' };
    case 'restore':
      return { t: 'restore' };
    case 'input': {
      const { n, seen } = r;
      if (n !== undefined && !(Number.isSafeInteger(n) && (n as number) >= 1)) return null;
      if (seen !== undefined && !(typeof seen === 'number' && Number.isFinite(seen))) return null;
      const msg: ClientMessage = { t: 'input', input: sanitizeInput(r.input) };
      if (n !== undefined) msg.n = n as number;
      if (seen !== undefined) msg.seen = seen;
      return msg;
    }
    default:
      return null;
  }
}

/** A message from the server, or null if it isn't one. The server is ours, so only the shape is checked. */
export function parseServerMessage(text: string): ServerMessage | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== 'object' || raw === null) return null;
    const t = (raw as { t?: unknown }).t;
    return t === 'lobby' || t === 'joined' || t === 'left' || t === 'error' || t === 'snap' || t === 'account' ? (raw as ServerMessage) : null;
  } catch {
    return null;
  }
}

/** An adventure's walls are left out: every browser has the world itself, and `opened` says which doors are gone (see `prediction.ts`). */
export function toSnapshot(state: GameState): Snapshot {
  const { rng: _rng, away, ...rest } = state;
  if (state.game !== 'adventure') return rest;
  const awayNames = away.filter((a) => a.ticks > 0).map((a) => a.member.name);
  return { ...rest, walls: [], bullets: [], shots: packBullets(rest.bullets), ...packWaiting(state), ...(awayNames.length > 0 ? { awayNames } : {}) };
}
