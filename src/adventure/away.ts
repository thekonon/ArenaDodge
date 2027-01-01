/**
 * Players who are gone from a group's adventure: they left, reloaded or lost the connection. Nothing in the world
 * knows them, but what they have waits for them, and they are where they were when they join again.
 */
import { PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { areaAt } from '../game/maps';
import type { GameState, Member } from '../game/types';
import { distanceToRect } from '../game/walls';
import { freePlace } from './blocks';
import { leaveItems, leaveNeeded, markAs } from './items';
import { ARRIVAL_SAFETY_TICKS, isDead } from './lives';

/** So long after a lost connection the others get what they may need to go on, and a living player counts as alive. */
export const AWAY_TICKS = 2 * 60 * TICKS_PER_SECOND;
/** …and so long once the adventure was restored, since friends need time to join. */
export const RESTORED_TICKS = 5 * 60 * TICKS_PER_SECOND;
/** While they are gone, players have a number from here on in place of their slot, which someone else may get. */
const FIRST_MARK = 10;

/**
 * Takes the member out of the world, and returns the number they have until they come back. `lost`: they didn't leave on
 * purpose. What the others may need stays with them for a while then, and also while nobody plays.
 */
export function goAway(state: GameState, m: Member, lost: boolean): number {
  state.players = state.players.filter((o) => o !== m);
  let mark = FIRST_MARK;
  while (state.away.some((a) => a.member.slot === mark)) mark++;
  markAs(state, m, mark);
  Object.assign(m, { glide: null, dash: null, pushing: null, placing: null });
  const ticks = lost || state.players.length === 0 ? AWAY_TICKS : 0;
  state.away = [...state.away, { member: m, ticks }];
  if (ticks === 0) leaveNeeded(state, m);
  return mark;
}

/** Once per tick of play: after a while the others get what they may need. */
export function updateAway(state: GameState): void {
  for (const a of state.away) if (a.ticks > 0 && --a.ticks === 0) leaveNeeded(state, a.member);
}

/** Whether someone who is gone counts as alive: they have lost the connection only just now. */
export const someoneMayReturn = (state: Pick<GameState, 'away'>): boolean => state.away.some((a) => a.ticks > 0 && !isDead(a.member));

/** Everyone in the adventure, here or gone. */
export const everyone = (state: Pick<GameState, 'players' | 'away'>): Member[] => [...state.players, ...state.away.map((a) => a.member)];

/** The one with this number comes back into a free slot, where they were, or at the nearest free place. Someone alive lets a lost adventure go on. */
export function comeBack(state: GameState, mark: number, slot: number): Member | null {
  const m = state.away.find((a) => a.member.slot === mark)?.member;
  if (!m) return null;
  state.away = state.away.filter((a) => a.member !== m);
  markAs(state, m, slot);
  state.players.push(m);
  if (isDead(m)) return m;
  if (state.walls.some((w) => distanceToRect(m, w) < PLAYER_RADIUS - 1e-6)) {
    const { x, y } = freePlace(state, areaAt(state, m), m, PLAYER_RADIUS);
    Object.assign(m, { x, y });
  }
  m.invulnerableTicks = Math.max(m.invulnerableTicks, ARRIVAL_SAFETY_TICKS);
  if (state.phase === 'lost') {
    state.phase = 'playing';
    state.shopTicks = 0;
  }
  return m;
}

/** They won't come back: all they have but their buffs and powers lies where they were. */
export function giveUp(state: GameState, mark: number): void {
  const m = state.away.find((a) => a.member.slot === mark)?.member;
  if (!m) return;
  leaveItems(state, m);
  state.away = state.away.filter((a) => a.member !== m);
}

/** For an adventure that was saved: nobody is here yet, and everyone has time to join. */
export function awaitEveryone(state: GameState): Map<number, number> {
  const marks = new Map(state.players.map((m) => [m.slot, m]));
  const gone = [...marks].map(([slot, m]) => [slot, goAway(state, m, true)] as const);
  for (const a of state.away) if (a.ticks > 0) a.ticks = RESTORED_TICKS;
  return new Map(gone);
}
