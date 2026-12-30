/** The lobby's rules, apart from the page so they can be tested without a browser. */
import { MAX_GROUP_PLAYERS } from '../game/constants';
import { DEFAULT_MAP_ID, isMapId, MAPS } from '../game/maps';
import type { MapId } from '../game/types';
import { cleanName, GROUP_NAME_MAX, PLAYER_NAME_MAX, type GroupInfo } from '../net/messages';
import type { ProgressStorage } from '../storage/progressStore';

export const NAME_KEY = 'arena-dodge.name.v1';
/** The map chosen in the lobby, remembered for the next visit. */
export const MAP_KEY = 'arena-dodge.map.v1';

/** The remembered map, or Divide when none (or an unknown one) is saved. */
export function loadMap(storage: ProgressStorage | null): MapId {
  try {
    const saved = storage?.getItem(MAP_KEY);
    return isMapId(saved) ? saved : DEFAULT_MAP_ID;
  } catch {
    return DEFAULT_MAP_ID;
  }
}

export function saveMap(storage: ProgressStorage | null, id: MapId): void {
  try {
    storage?.setItem(MAP_KEY, id);
  } catch {
    // Blocked storage only means the map isn't remembered.
  }
}

export function loadName(storage: ProgressStorage | null): string {
  try {
    return cleanName(storage?.getItem(NAME_KEY), PLAYER_NAME_MAX) ?? '';
  } catch {
    return '';
  }
}

export function saveName(storage: ProgressStorage | null, name: string): void {
  try {
    storage?.setItem(NAME_KEY, name);
  } catch {
    // Blocked storage only means the name isn't remembered.
  }
}

/** The player name to use, or null if the field doesn't hold a valid one (1–16 characters). */
export const validPlayerName = (raw: string): string | null => cleanName(raw, PLAYER_NAME_MAX);
/** The group name to use, or null if the field doesn't hold a valid one (1–20 characters). */
export const validGroupName = (raw: string): string | null => cleanName(raw, GROUP_NAME_MAX);

/** "2/4 players · Fortress · in a run" */
export function groupStatus(g: GroupInfo): string {
  const count = `${g.members}/${MAX_GROUP_PLAYERS} ${g.members === 1 ? 'player' : 'players'}`;
  // The list comes from the server; an unknown map is just left out.
  const players = isMapId(g.map) ? `${count} · ${MAPS[g.map].name}` : count;
  return g.full ? `${players} · full` : g.inRun ? `${players} · in a run` : players;
}

export function canJoin(g: GroupInfo, playerName: string | null): boolean {
  return playerName !== null && !g.full;
}
