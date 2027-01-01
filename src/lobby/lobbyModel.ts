/** The lobby's rules, apart from the page so they can be tested without a browser. */
import { adventureTime } from '../adventure/adventure';
import { isUsable, type SaveSummary } from '../adventure/save';
import type { SavedAdventures } from '../net/adventureMessages';
import { parseRole } from '../adventure/arms';
import { DIFFICULTIES, parseDifficulty } from '../adventure/difficulty';
import { MAX_GROUP_PLAYERS } from '../game/constants';
import { DEFAULT_MAP_ID, isMapId, MAPS } from '../game/maps';
import type { Difficulty, GameKind, MapId, PlayerRole } from '../game/types';
import { cleanName, GROUP_NAME_MAX, parseGameKind, PLAYER_NAME_MAX, type GroupInfo } from '../net/messages';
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

/** Survival or Adventure, as last selected in the lobby. */
export const GAME_KEY = 'arena-dodge.game.v1';

export function loadGame(storage: ProgressStorage | null): GameKind {
  try {
    return parseGameKind(storage?.getItem(GAME_KEY));
  } catch {
    return 'survival';
  }
}

export function saveGame(storage: ProgressStorage | null, game: GameKind): void {
  try {
    storage?.setItem(GAME_KEY, game);
  } catch {
    // Blocked storage only means the choice isn't remembered.
  }
}

/** An adventure's difficulty, as last selected in the lobby. */
export const DIFFICULTY_KEY = 'arena-dodge.difficulty.v1';

export function loadDifficulty(storage: ProgressStorage | null): Difficulty {
  try {
    return parseDifficulty(storage?.getItem(DIFFICULTY_KEY));
  } catch {
    return 'easy';
  }
}

export function saveDifficulty(storage: ProgressStorage | null, difficulty: Difficulty): void {
  try {
    storage?.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    // Blocked storage only means the choice isn't remembered.
  }
}

/** The class to play adventures as, as last selected in the lobby. */
export const ROLE_KEY = 'arena-dodge.class.v1';

export function loadRole(storage: ProgressStorage | null): PlayerRole {
  try {
    return parseRole(storage?.getItem(ROLE_KEY));
  } catch {
    return 'hunter';
  }
}

export function saveRole(storage: ProgressStorage | null, role: PlayerRole): void {
  try {
    storage?.setItem(ROLE_KEY, role);
  } catch {
    // Blocked storage only means the choice isn't remembered.
  }
}

/** What the lobby says about the saved adventures: a line for each that can be continued, and a note. */
export interface SavedLines {
  solo: string | null;
  group: string | null;
  note: string | null;
}

export const OTHER_VERSION = "Your saved adventure is from another version of the game and can't be continued.";
export const REPLACES_SAVED_SOLO = 'Your saved adventure will be lost. Press Play solo again to start a new one.';

/** `saved`: null while they aren't known. */
export function savedLines(saved: SavedAdventures | null, signedIn: boolean): SavedLines {
  if (!signedIn) return { solo: null, group: null, note: 'Sign in to save your adventures and continue them later.' };
  const [solo, group] = [saved?.solo ?? null, saved?.group ?? null];
  const time = (s: SaveSummary) => adventureTime({ runTicks: s.seconds * 60 });
  return {
    solo: solo && isUsable(solo) ? [DIFFICULTIES[solo.difficulty].name, solo.room, time(solo)].filter(Boolean).join(' · ') : null,
    group: group && isUsable(group) ? `${group.name} · ${DIFFICULTIES[group.difficulty].name} · ${time(group)} · ${group.players.join(', ')}` : null,
    note: [solo, group].some((s) => s && !isUsable(s)) ? OTHER_VERSION : null,
  };
}

/** The line in the menu of a group's adventure. */
export const groupSaveNote = (savedFor: string | undefined): string =>
  savedFor ? `Saved for ${savedFor}, who can continue it later.` : "Not saved: the group's leader isn't signed in, or has begun another adventure.";

/** The world's mistakes listed in the lobby at most; the rest are counted. */
const MISTAKES_SHOWN = 2;

/** What the lobby says about the adventure in place of the map cards: what it is, or why it can't be played. */
export function adventureLines(rooms: number, mistakes: readonly string[]): string[] {
  if (mistakes.length === 0) {
    return [`Explore ${rooms} ${rooms === 1 ? 'room' : 'rooms'} and find the exit, alone or with friends. In a group, everyone must reach it.`];
  }
  const more = mistakes.length - MISTAKES_SHOWN;
  return [
    "The adventure can't be played: its world has mistakes.",
    ...mistakes.slice(0, MISTAKES_SHOWN),
    ...(more > 0 ? [`… and ${more} more. Run npm run check:world to see them all.`] : []),
  ];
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
  if (g.game === 'adventure') {
    // From a server of before the difficulties there is none.
    const level = DIFFICULTIES[g.difficulty]?.name;
    return [count, 'Adventure', ...(level ? [level] : []), ...(g.full ? ['full'] : [])].join(' · ');
  }
  // The list comes from the server; an unknown map is just left out.
  const players = isMapId(g.map) ? `${count} · ${MAPS[g.map].name}` : count;
  return g.full ? `${players} · full` : g.inRun ? `${players} · in a run` : players;
}

/** `worldOk`: the adventure world has no mistakes, so its groups can be joined. */
export function canJoin(g: GroupInfo, playerName: string | null, worldOk = true): boolean {
  return playerName !== null && !g.full && (worldOk || g.game !== 'adventure');
}
