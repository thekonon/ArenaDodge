/** Fight rooms: their enemies come in waves, and nobody gets out until the last one is defeated. Teleports close as in arenas (`isClosed`). */
import { activePlayers } from '../game/members';
import type { GameState, Vec } from '../game/types';
import { COMING_TICKS, enemiesThere, type Numbered, roomOf } from './enemies';
import { theWorld } from './theWorld';
import { inRoomArea, type World } from './world';

/** How many enemies of a room (by number) come with later waves. */
export function stillToCome(state: GameState, world: World, room: number): number {
  if (world.rooms[room]!.waves === 0 || state.beaten.includes(room)) return 0;
  const now = state.fights.find((f) => f.room === room)?.wave ?? 0;
  return world.enemies.filter((e) => e.room === room && e.wave !== null && e.wave > now).length;
}

/** Only on the server, once per tick: begins fights, brings the next wave when one is defeated, and opens rooms that are won. */
export function updateFights(state: GameState): void {
  const world = theWorld();
  if (!world) return;
  const players = activePlayers(state);
  world.rooms.forEach((room, index) => {
    if (room.waves === 0 || state.beaten.includes(index)) return;
    const others = state.fights.filter((f) => f.room !== index);
    const fight = state.fights.find((f) => f.room === index);
    if (!players.some((m) => inRoomArea(room, m))) {
      if (!fight) return;
      const stays = (foe: Numbered) => roomOf(world, foe) !== index;
      state.fights = others;
      state.enemies = state.enemies.filter(stays);
      state.shooters = state.shooters.filter(stays);
      state.coming = state.coming.filter(stays);
      return;
    }
    if (enemiesThere(state, world, index) > 0) return;
    const wave = (fight?.wave ?? 0) + 1;
    if (wave > room.waves) {
      state.fights = others;
      state.beaten = [...state.beaten, index];
      return;
    }
    state.fights = [...others, { room: index, wave }];
    state.coming = [...state.coming, ...world.enemies.flatMap((e, id) => (e.room === index && e.wave === wave ? [{ id, ticks: COMING_TICKS }] : []))];
  });
}

/** The fight in the room p is in, or null: its wave, how many there are, and how many enemies of this one are left. */
export function fightAt(state: GameState, p: Vec): { wave: number; waves: number; left: number } | null {
  const world = theWorld();
  if (state.game !== 'adventure' || !world) return null;
  const fight = state.fights.find((f) => inRoomArea(world.rooms[f.room]!, p));
  return fight ? { wave: fight.wave, waves: world.rooms[fight.room]!.waves, left: enemiesThere(state, world, fight.room) } : null;
}
