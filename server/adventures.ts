/// <reference types="node" />
/**
 * The saved adventures: for each account at most one solo adventure and one of a group it leads, each in a file of its
 * own in `<dataDir>/adventures`, so that a damaged one affects no other. Written in the background, one write per file at
 * a time, to a temp file that is then renamed into place.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSummary, type SaveSummary } from '../src/adventure/save';
import { isObject } from '../src/game/objects';
import { cleanName, GROUP_NAME_MAX, PLAYER_NAME_MAX } from '../src/net/messages';

/** A solo adventure, as its player's browser sent it. */
export interface SoloSave {
  /** Of the browser that saves it: one that has another ticket is refused. */
  ticket: string;
  /** Counts up with every save of a ticket. */
  n: number;
  summary: SaveSummary;
  save: unknown;
}

export interface GroupSave {
  groupId: string;
  name: string;
  /** Who played in it. */
  players: string[];
  /** Who is who: by slot, or by number for those who are gone (see `src/adventure/away.ts`). */
  who: [number, string][];
  summary: SaveSummary;
  save: unknown;
}

interface Kinds {
  solo: SoloSave;
  group: GroupSave;
}
export type SaveKind = keyof Kinds;

export interface AdventureStore {
  get<K extends SaveKind>(kind: K, accountId: string): Kinds[K] | null;
  put<K extends SaveKind>(kind: K, accountId: string, save: Kinds[K]): void;
  remove(kind: SaveKind, accountId: string): void;
  /** Resolves once everything is written. */
  flush(): Promise<void>;
}

const ACCOUNT_ID = /^[A-Za-z0-9-]{1,64}$/;
const GROUP_ID = ACCOUNT_ID;

const parse: { [K in SaveKind]: (raw: Record<string, unknown>, summary: SaveSummary) => Kinds[K] | null } = {
  solo: ({ ticket, n, save }, summary) => (typeof ticket === 'string' && Number.isSafeInteger(n) && isObject(save) ? { ticket, n: n as number, summary, save } : null),
  group: ({ groupId, name, players, who, save }, summary) => {
    const clean = cleanName(name, GROUP_NAME_MAX);
    if (typeof groupId !== 'string' || !GROUP_ID.test(groupId) || !clean || !Array.isArray(players) || !Array.isArray(who) || !isObject(save)) return null;
    if (!who.every((w) => Array.isArray(w) && Number.isSafeInteger(w[0]) && typeof w[1] === 'string')) return null;
    return { groupId, name: clean, players: players.flatMap((p) => cleanName(p, PLAYER_NAME_MAX) ?? []), who: who as [number, string][], summary, save };
  },
};

export function createAdventureStore(dataDir: string, options: { warn?: (msg: string) => void } = {}): AdventureStore {
  const dir = join(dataDir, 'adventures');
  const warn = options.warn ?? ((msg: string) => console.warn(msg));
  const known = new Map<string, Kinds[SaveKind] | null>();
  /** Files being written, and what to write next (null: remove the file). */
  const busy = new Map<string, Promise<void>>();
  const next = new Map<string, string | null>();

  const nameOf = (kind: SaveKind, accountId: string) => {
    if (!ACCOUNT_ID.test(accountId)) throw new Error('Not an account id.');
    return `${accountId}.${kind}.json`;
  };

  const writeAll = async (name: string) => {
    const file = join(dir, name);
    while (next.has(name)) {
      const text = next.get(name)!;
      next.delete(name);
      try {
        if (text === null) await rm(file, { force: true });
        else {
          mkdirSync(dir, { recursive: true });
          await writeFile(`${file}.tmp`, text, 'utf8');
          await rename(`${file}.tmp`, file);
        }
      } catch (err) {
        warn(`[adventures] ${name} could not be written: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    busy.delete(name);
  };
  const write = (name: string, text: string | null) => {
    next.set(name, text);
    if (!busy.has(name)) busy.set(name, writeAll(name));
  };

  const read = <K extends SaveKind>(kind: K, name: string): Kinds[K] | null => {
    let text: string;
    try {
      text = readFileSync(join(dir, name), 'utf8');
    } catch {
      return null;
    }
    try {
      const raw: unknown = JSON.parse(text);
      const summary = isObject(raw) ? parseSummary(raw.summary) : null;
      const save = summary && parse[kind](raw as Record<string, unknown>, summary);
      if (save) return save;
    } catch {
      // Reported below.
    }
    warn(`[adventures] ${name} can't be read, so it counts as none.`);
    return null;
  };

  return {
    get<K extends SaveKind>(kind: K, accountId: string) {
      const name = nameOf(kind, accountId);
      if (!known.has(name)) known.set(name, read(kind, name));
      return known.get(name) as Kinds[K] | null;
    },
    put(kind, accountId, save) {
      const name = nameOf(kind, accountId);
      // As text at once: the game goes on meanwhile. What is kept is independent of it, too.
      const text = JSON.stringify(save);
      known.set(name, JSON.parse(text) as typeof save);
      write(name, text);
    },
    remove(kind, accountId) {
      const name = nameOf(kind, accountId);
      if (this.get(kind, accountId) === null) return;
      known.set(name, null);
      write(name, null);
    },
    async flush() {
      while (busy.size > 0) await Promise.all(busy.values());
    },
  };
}
