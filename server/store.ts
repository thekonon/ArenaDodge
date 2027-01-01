/// <reference types="node" />
/**
 * Saves every group's name, mode, difficulty, leader, map, teleport mode, wallet and upgrades to `<dataDir>/groups.json`, and loads them at start-up.
 * Writes go to a temp file that is then renamed into place, so a crash mid-write keeps the old file.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDifficulty } from '../src/adventure/difficulty';
import { parseProgress } from '../src/game/progress';
import { DEFAULT_MAP_ID, isMapId } from '../src/game/maps';
import type { Difficulty, GameKind, MapId, Progress } from '../src/game/types';
import { cleanName, GROUP_NAME_MAX, parseGameKind } from '../src/net/messages';

export interface SavedGroup {
  id: string;
  name: string;
  progress: Progress;
  /** The group's map; a save from before maps could be chosen gives Divide. */
  mapId: MapId;
  /** Teleport mode; off in a save from before it existed. */
  teleportMode: boolean;
  /** What the group plays; Survival in a save from before Adventure. */
  game: GameKind;
  /** How hard its adventure is; Easy in a save from before it could be chosen. */
  difficulty: Difficulty;
  /** The account of whoever created it, for an adventure that is saved for them; else null. */
  leader: string | null;
  /** Since when (epoch ms) the group has been empty, or null (someone was in it, or an older save). */
  emptySince: number | null;
}

interface SaveFile {
  version: 1;
  groups: SavedGroup[];
}

const ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

export interface GroupStore {
  readonly file: string;
  /** The saved groups. A file that can't be read is set aside as `groups.json.bad-<time>`, and none are returned. */
  load(): SavedGroup[];
  /** Saves soon (after `debounceMs`), keeping only the latest list if asked again before then. */
  scheduleSave(groups: () => SavedGroup[]): void;
  /** Writes a pending save now. */
  flush(): void;
}

export function createStore(dataDir: string, options: { debounceMs?: number; warn?: (msg: string) => void } = {}): GroupStore {
  const file = join(dataDir, 'groups.json');
  const debounceMs = options.debounceMs ?? 500;
  const warn = options.warn ?? ((msg: string) => console.warn(msg));
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: (() => SavedGroup[]) | null = null;

  const write = (groups: SavedGroup[]) => {
    mkdirSync(dataDir, { recursive: true });
    const data: SaveFile = { version: 1, groups };
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    renameSync(tmp, file);
  };

  const setAside = (why: string) => {
    const bad = `${file}.bad-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    renameSync(file, bad);
    warn(`Could not read the saved groups (${why}). Kept the file as ${bad} and started with no groups.`);
  };

  return {
    file,
    load() {
      if (!existsSync(file)) return [];
      let raw: unknown;
      try {
        raw = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        setAside('not valid JSON');
        return [];
      }
      const r = raw as Partial<SaveFile> | null;
      if (typeof r !== 'object' || r === null || r.version !== 1 || !Array.isArray(r.groups)) {
        setAside('unexpected format');
        return [];
      }
      const groups: SavedGroup[] = [];
      const seen = new Set<string>();
      for (const g of r.groups as unknown[]) {
        const entry = (typeof g === 'object' && g !== null ? g : {}) as Record<string, unknown>;
        const id = entry.id;
        const name = cleanName(entry.name, GROUP_NAME_MAX);
        if (typeof id !== 'string' || !ID_PATTERN.test(id) || seen.has(id) || !name) {
          warn('Skipped a saved group with a missing or invalid id or name.');
          continue;
        }
        seen.add(id);
        // Invalid progress gives that group the defaults, as with a damaged browser save.
        const mapId = isMapId(entry.mapId) ? entry.mapId : DEFAULT_MAP_ID;
        const emptySince = typeof entry.emptySince === 'number' && Number.isFinite(entry.emptySince) ? entry.emptySince : null;
        groups.push({ id, name, progress: parseProgress(entry.progress), mapId, teleportMode: entry.teleportMode === true, game: parseGameKind(entry.game), difficulty: parseDifficulty(entry.difficulty), leader: typeof entry.leader === 'string' && ID_PATTERN.test(entry.leader) ? entry.leader : null, emptySince });
      }
      return groups;
    },
    scheduleSave(groups) {
      pending = groups;
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        this.flush();
      }, debounceMs);
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (!pending) return;
      const groups = pending();
      pending = null;
      write(groups);
    },
  };
}
