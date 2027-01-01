/** When the server sends a group's state to its members. Plain numbers in here, so it is easily tested. */
import type { GameState } from '../src/game/types';
import { inShopScreen } from '../src/game/shop';

/** During a run an update goes out every this many ticks (20 a second). */
export const UPDATE_EVERY_TICKS = 3;
/** A member this many ms behind the updates sent to them gets only one now and then... */
export const BEHIND_MS = 500;
/** ...this often, until they have caught up. */
export const BEHIND_UPDATE_MS = 1000;

/** Decides after which ticks a group's state is sent. */
export class UpdateClock {
  private sinceSent = Infinity;
  private wasShop: boolean | null = null;
  private attacking: string[] = [];

  /**
   * After `ticks` more ticks: whether to send the state now. In the shop always, since nothing there runs
   * ahead in the browser; during a run every third tick, and at once when the shop
   * opens or closes, or a boss, sentry or bomber begins an attack or marks the next charge in a row, or a circle or an ice wall is marked, so that players see its warning for as long as possible.
   */
  due(state: Pick<GameState, 'phase' | 'paused' | 'bosses' | 'shooters' | 'frost' | 'iceWalls'>, ticks: number): boolean {
    const shop = inShopScreen(state);
    const attacking = [
      ...[...state.bosses, ...state.shooters].filter((b) => b.attack).map((b) => `${b.id}`),
      ...state.bosses.flatMap(({ id, attack, lasers }) => [...(attack?.what === 'charge' ? [`${id} charge ${attack.left ?? 0}`] : []), ...(lasers ? [`${id} lasers`] : [])]),
      ...state.frost.filter((c) => c.ticks < UPDATE_EVERY_TICKS).map((c) => `circle ${c.x} ${c.y}`),
      ...state.iceWalls.filter((w) => w.ticks < UPDATE_EVERY_TICKS).map((w) => `wall ${w.x} ${w.y}`),
    ];
    const begins = attacking.some((what) => !this.attacking.includes(what));
    this.attacking = attacking;
    this.sinceSent += ticks;
    if (!begins && !shop && shop === this.wasShop && this.sinceSent < UPDATE_EVERY_TICKS) return false;
    this.wasShop = shop;
    this.sinceSent = 0;
    return true;
  }
}

/** How far a member's browser has got with the updates sent to it. */
export interface Received {
  /** The `at` of the last update sent, and of the newest one the browser has reported (null: none yet, or an old page). */
  sentAt: number;
  seen: number | null;
}

/** Whether to send this member the update made at `at`: not while they are far behind, except once a second. */
export function shouldSend(r: Received, at: number): boolean {
  return r.seen === null || r.sentAt - r.seen <= BEHIND_MS || at - r.sentAt >= BEHIND_UPDATE_MS;
}

/** Notes what the browser says it has seen; nonsense (later than anything sent) returns false. */
export function noteSeen(r: Received, seen: number): boolean {
  if (seen > r.sentAt) return false;
  r.seen = Math.max(r.seen ?? 0, seen);
  return true;
}
