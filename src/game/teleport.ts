import { MAP_ORDER, MAPS } from './maps';
import { activePlayers, startPosition } from './members';
import { nextRandom } from './rng';
import type { GameState } from './types';

/**
 * Switches a group's teleport mode between runs. Ready marks clear, so nobody starts in a mode they
 * didn't see. The mode is saved with the group, like its map.
 */
export function toggleTeleportMode(state: GameState): void {
  if (state.mode !== 'group' || state.phase !== 'shop') return;
  state.teleportMode = !state.teleportMode;
  for (const m of state.players) m.ready = false;
  state.progressRevision++;
}

/**
 * The boss fell: with teleport mode on, picks one of the other maps for the next wave, each equally
 * likely. With it off no random number is drawn, so such a run plays exactly as it always did.
 */
export function pickTeleport(state: GameState): void {
  if (state.mode !== 'group' || !state.teleportMode) return;
  const others = MAP_ORDER.filter((id) => id !== state.mapId);
  state.teleportTo = others[Math.floor(nextRandom(state) * others.length)]!;
}

/**
 * Moves the run to the picked map, if there is one: every active player to its start point, with what
 * they carry. Everything that stood, lay or flew on the old map is gone. Must come before the new
 * wave spawns, because spawn points depend on the walls and on where the players are.
 */
export function teleport(state: GameState): void {
  const id = state.teleportTo;
  if (!id) return;
  const map = MAPS[id];
  state.teleportTo = null;
  state.mapId = id;
  state.walls = [...map.walls];
  state.turrets = [];
  state.builtWalls = [];
  state.enemies = [];
  state.shooters = [];
  state.bullets = [];
  state.bossShots = [];
  state.shooterShots = [];
  state.grenades = [];
  state.blasts = [];
  state.laserBeams = [];
  state.pickup = null;
  const players = activePlayers(state);
  players.forEach((m, i) => Object.assign(m, startPosition(i, players.length, map.start)));
}
