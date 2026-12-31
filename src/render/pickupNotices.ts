/** "Ben has the Cellar key", "Ben died": who has just picked up what or died, worked out from how everyone was a frame ago. */
import { itemOf } from '../adventure/carried';
import { itemPhrase } from '../adventure/itemText';
import { isDead } from '../adventure/lives';
import { TICKS_PER_SECOND } from '../game/constants';
import type { GameState, Member } from '../game/types';

const SHOW_TICKS = 3 * TICKS_PER_SECOND;
const MOST_LINES = 3;

export interface PickupNotice {
  slot: number;
  text: string;
  yours: boolean;
  /** About an item, not a death. */
  item: boolean;
}

export interface PickupNotices {
  /** Once per frame: the notices to show now, newest first. */
  update(state: Pick<GameState, 'players' | 'runTicks'>, me: Member | undefined): PickupNotice[];
}

export function createPickupNotices(): PickupNotices {
  let carried = new Map<number, ReadonlySet<number>>();
  let dead = new Set<number>();
  /** `item`: what they picked up, or null when they died. */
  let recent: { slot: number; name: string; item: number | null; at: number }[] = [];
  let lastTick = 0;

  return {
    update(state, me) {
      const now = state.runTicks;
      // Started again, or another game: what is carried now is no news. (A correction only goes back a little.)
      if (now < lastTick - SHOW_TICKS || now > lastTick + SHOW_TICKS) {
        carried = new Map();
        dead = new Set();
        recent = [];
      }
      lastTick = now;
      const next = new Map<number, ReadonlySet<number>>();
      for (const m of state.players) {
        const before = carried.get(m.slot);
        next.set(m.slot, new Set(m.items));
        // Someone who has just come into view: also no news.
        if (!before) continue;
        if (isDead(m) && !dead.has(m.slot)) recent = [{ slot: m.slot, name: m.name, item: null, at: now }, ...recent];
        for (const item of m.items) {
          if (before.has(item)) continue;
          // The server may give an item to someone else than this screen first thought.
          recent = [{ slot: m.slot, name: m.name, item, at: now }, ...recent.filter((r) => r.item !== item)];
        }
      }
      carried = next;
      dead = new Set(state.players.filter(isDead).map((m) => m.slot));
      recent = recent.filter((r) => now - r.at < SHOW_TICKS);
      return recent.slice(0, MOST_LINES).flatMap(({ slot, name, item }): PickupNotice[] => {
        const yours = slot === me?.slot;
        if (item === null) return [{ slot, yours, item: false, text: yours ? 'You died' : `${name} died` }];
        const what = itemOf(item);
        return what ? [{ slot, yours, item: true, text: `${yours ? 'You have' : `${name} has`} ${itemPhrase(what)}` }] : [];
      });
    },
  };
}
