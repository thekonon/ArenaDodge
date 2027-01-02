/** Who is who on screen: colour per slot, whose view this is, and the lines for the player list. */
import { roomTitle } from '../adventure/adventure';
import { isDead } from '../adventure/lives';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { isActive } from '../game/members';
import { inShopScreen } from '../game/shop';
import type { GameState, Member } from '../game/types';
import { prompts } from './prompts';

/**
 * How far each slot's player sprite is turned round the colour wheel from the art's own cyan (slot 1),
 * in degrees: orange, green and pink. Multiplying a tint over cyan can't make warm colours, so the
 * renderer makes hue-shifted copies of the sprite instead. Text uses the matching colours.
 */
export const SLOT_HUES: Record<number, number> = { 1: 0, 2: -168, 3: -99, 4: 123 };
export const SLOT_COLORS: Record<number, string> = { 1: '#5ad1ff', 2: '#ffb36b', 3: '#a8ff6b', 4: '#ff8ad8' };

export const slotHue = (slot: number): number => SLOT_HUES[slot] ?? 0;
export const slotColor = (slot: number): string => SLOT_COLORS[slot] ?? SLOT_COLORS[1]!;

/** The player this screen belongs to: the member in slot `you`, or the first one (solo). */
export function viewer(state: Pick<GameState, 'players'>, you?: number): Member | undefined {
  return (you === undefined ? undefined : state.players.find((m) => m.slot === you)) ?? state.players[0];
}

export interface PlayerLine {
  name: string;
  /** 0: gone from an adventure, and may come back. */
  slot: number;
  /** '', 'out', 'watching' during a run (also while paused); 'ready' or '' for those the shop waits for; in an adventure the room they are in, and whether they are dead. */
  status: string;
  /** In an adventure their character's level, as "level 4"; otherwise ''. */
  level: string;
  you: boolean;
}

/** One line per member for the HUD and the group shop (after a run or paused). */
export function playerLines(state: GameState, you?: number): PlayerLine[] {
  const me = viewer(state, you);
  const here = state.players.map((m) => ({
    name: m.name,
    slot: m.slot,
    you: m === me,
    level: state.game === 'adventure' ? `level ${m.level}` : '',
    status:
      state.game === 'adventure' ? (isDead(m) ? `dead, ${roomTitle(m)}` : roomTitle(m)) : state.phase === 'playing' && !isActive(m) ? (m.inRun ? 'out' : 'watching') : inShopScreen(state) && m.ready ? 'ready' : '',
  }));
  return [...here, ...(state.awayNames ?? []).map((name) => ({ name, slot: 0, level: '', you: false, status: 'away' }))];
}

/** The group shop's prompt: how to get ready, and who we're waiting for. */
export function readyPrompt(state: GameState, you?: number, touch = false): string {
  const me = viewer(state, you);
  // A paused run waits only for the players still in it.
  if (state.paused && me && !isActive(me)) return prompts(touch).resumeWaiting;
  const waiting = state.players.filter((m) => !m.ready && (!state.paused || isActive(m))).length;
  const ask = state.paused ? prompts(touch).resumeReady : prompts(touch).whenReady;
  if (state.shopTicks < SHOP_INPUT_GUARD_TICKS) return ask;
  if (me?.ready) {
    if (waiting === 0) return state.paused ? 'Resuming…' : 'Starting…';
    return `Ready · waiting for ${waiting} ${waiting === 1 ? 'player' : 'players'}`;
  }
  return ask;
}

/** A line for a member who isn't in the arena during a run, or null if they are playing. */
export function spectatorNote(state: GameState, you?: number): string | null {
  const me = viewer(state, you);
  if (state.phase !== 'playing' || state.paused || !me || isActive(me)) return null;
  return me.inRun ? 'You are out · watching the others' : 'Watching · you play from the next run';
}
