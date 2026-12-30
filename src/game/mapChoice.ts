import { MAPS } from './maps';
import { resetShopUi, startPosition } from './members';
import type { GameState, MapId } from './types';

/**
 * Switches the map between runs (the start screen or the shop after a run; never during or while
 * paused). Everything placed on the old map goes, every member moves to the new start, and ready
 * marks clear so nobody starts on a map they didn't see. Returns whether the map changed.
 */
export function setMap(state: GameState, id: MapId): boolean {
  if (state.phase === 'playing' || state.chosenMapId === id) return false;
  const map = MAPS[id];
  state.chosenMapId = id;
  state.mapId = id;
  state.walls = [...map.walls];
  state.turrets = [];
  state.builtWalls = [];
  const count = state.players.length;
  state.players.forEach((m, i) => {
    Object.assign(m, startPosition(i, count, map.start));
    resetShopUi(m);
  });
  // The group's map is saved with its progress.
  state.progressRevision++;
  return true;
}
