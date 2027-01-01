/** Heat: in hot rooms players warm up, and much faster on lava; water cools them. At full heat they take a hit, which only the server decides (`lives.ts`). Volcanoes hurl rocks at them that leave lava. */
import { TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { activePlayers } from '../game/members';
import type { GameState, Member, Vec } from '../game/types';
import { arenaPlaces } from './arena';
import { countOf } from './carried';
import { rulesOf } from './difficulty';
import { roomOf } from './enemies';
import { markCircles } from './frostKing';
import { groundAt } from './ground';
import { theWorld } from './theWorld';
import { roomAt } from './world';

export const MAX_HEAT = 100;
/** From here on players are warned. */
export const WARM = 75;
const perSecond = (n: number): number => n / TICKS_PER_SECOND;
/** What changes a player's heat in one tick. */
const LAVA = perSecond(50);
const WATER = perSecond(-50);
const COOL_ROOM = perSecond(-20);
const CLOAK_FACTOR = 0.5;
/** How much hotter the Volcano King's arena is once he is weakened. */
const AWAKENED_FACTOR = 1.5;

export const VOLCANO_EVERY_TICKS = 6 * TICKS_PER_SECOND;
export const VOLCANO_REACH = 700;
const ROCKS = 3;
/** How long rocks leave lava. */
export const ROCK_LAVA_TICKS = 4 * TICKS_PER_SECOND;

/** How much a living member's heat changes in this tick, where they are now. */
function change(state: GameState, m: Member): number {
  const world = theWorld();
  const room = world && roomAt(world, m);
  if (!room) return 0;
  if (!room.hot) return COOL_ROOM;
  const ground = groundAt(state, m);
  if (ground === 'water') return WATER;
  const index = world.rooms.indexOf(room);
  const awakened = state.bosses.some((b) => b.weakened && world.enemies[b.id ?? -1]?.kind === 'volcano-king' && roomOf(world, b) === index);
  const air = (MAX_HEAT / rulesOf(state).heatTicks) * (awakened ? AWAKENED_FACTOR : 1);
  const lava = ground === 'lava' && countOf(m, 'obsidian-boots') === 0 ? LAVA : 0;
  return (air + lava) * (countOf(m, 'heat-cloak') > 0 ? CLOAK_FACTOR : 1);
}

/** Once per tick, after the member has moved. */
export function updateHeat(state: GameState, m: Member): void {
  m.heat = Math.max(0, Math.min(MAX_HEAT, m.heat + change(state, m)));
}

export const overheated = (m: Pick<Member, 'heat'>): boolean => m.heat >= MAX_HEAT - 1e-6;

/** Only on the server: volcanoes near a player mark where their rocks will land, each at its own time. */
export function updateVolcanoes(state: GameState): void {
  const world = theWorld();
  if (!world) return;
  world.volcanoes.forEach((v, i) => {
    if ((state.runTicks + i * 131) % VOLCANO_EVERY_TICKS !== 0) return;
    const near = activePlayers(state).filter((m) => roomAt(world, m) === world.rooms[v.room] && distance(m, v) <= VOLCANO_REACH);
    const nearest = near.reduce<Vec | null>((best, m) => (best && distance(best, v) <= distance(m, v) ? best : m), null);
    if (nearest) markCircles(state, arenaPlaces(world, v.room), [nearest], ROCKS, { fire: ROCK_LAVA_TICKS });
  });
}
