/** "Ben has the Cellar key", "Ben died": who has just picked up what or died, worked out from how everyone was a frame ago. */
import { countNumber, isPowerUp, itemOf } from '../adventure/carried';
import { checkpoints as checkpointsOf } from '../adventure/checkpoints';
import { itemPhrase } from '../adventure/itemText';
import { amountOf, noStock, type Stock } from '../adventure/recipes';
import { isMaterial, type ItemKind, MATERIALS, type Material } from '../adventure/room';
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
  /** About a letter, which only its owner is told of. */
  letter?: boolean;
}

export interface PickupNotices {
  /** Once per frame: the notices to show now, newest first. */
  update(state: Pick<GameState, 'players' | 'runTicks' | 'bosses' | 'beaten' | 'reached' | 'continues' | 'stock' | 'mode'>, me: Member | undefined): PickupNotice[];
}

export function createPickupNotices(): PickupNotices {
  let carried = new Map<number, readonly number[]>();
  let bosses = 0;
  /** When one was last defeated. The life for it may come a little later, from the server. */
  let bossGoneAt = -Infinity;
  let dead = new Set<number>();
  let lives = new Map<number, Pick<Member, 'lives' | 'fullLives'>>();
  /** `item`: what they picked up, or what happened to them. */
  let recent: { slot: number; name: string; item: number | 'died' | 'life' | 'reward' | 'restored' | 'checkpoint' | Material; at: number; count?: number }[] = [];
  /** The most of each material there has been: the server may be a moment behind, and then there is less for a while. */
  let stock: Stock | null = null;
  let lastTick = 0;
  let continues = 0;
  /** How many checkpoints there were a frame ago, or null: whatever there are now is no news. */
  let checkpoints: number | null = null;

  return {
    update(state, me) {
      const now = state.runTicks;
      // Started again, continued, or another game: what is carried now is no news. (A correction only goes back a little.)
      if (now < lastTick - SHOW_TICKS || now > lastTick + SHOW_TICKS || state.continues !== continues) {
        carried = new Map();
        dead = new Set();
        recent = [];
        bosses = 0;
        bossGoneAt = -Infinity;
        lives = new Map();
        checkpoints = null;
        stock = null;
      }
      lastTick = now;
      continues = state.continues;
      if (state.bosses.length < bosses) bossGoneAt = now;
      bosses = state.bosses.length;
      const reached = checkpointsOf(state).length;
      if (me && checkpoints !== null && reached > checkpoints) recent = [{ slot: me.slot, name: me.name, item: 'checkpoint', at: now }, ...recent];
      checkpoints = reached;
      for (const kind of MATERIALS) {
        const count = stock ? state.stock[kind] - stock[kind] : 0;
        if (me && count > 0) recent = [{ slot: me.slot, name: me.name, item: kind, at: now, count: count + (recent.find((r) => r.item === kind)?.count ?? 0) }, ...recent.filter((r) => r.item !== kind)];
      }
      const most = { ...noStock(), ...state.stock };
      if (stock) for (const kind of MATERIALS) most[kind] = Math.max(stock[kind], most[kind]);
      stock = most;
      const next = new Map<number, readonly number[]>();
      for (const m of state.players) {
        const before = carried.get(m.slot);
        next.set(m.slot, m.items);
        // Someone who has just come into view: also no news.
        if (!before) continue;
        if (isDead(m) && !dead.has(m.slot)) recent = [{ slot: m.slot, name: m.name, item: 'died', at: now }, ...recent];
        // Only your own: everyone alive gets one at the same time. (Being brought back is something else.)
        const had = lives.get(m.slot) ?? m;
        if (m.slot === me?.slot && m.lives > had.lives && !dead.has(m.slot)) {
          // Lives from a shop were theirs before; an extra one also raises how many they can have.
          const item = m.fullLives === had.fullLives ? 'restored' : now - bossGoneAt < TICKS_PER_SECOND ? 'reward' : 'life';
          recent = [{ slot: m.slot, name: m.name, item, at: now, count: item === 'restored' ? m.lives - had.lives : m.fullLives - had.fullLives }, ...recent];
        }
        for (const item of new Set(m.items)) {
          if (countNumber(m.items, item) <= countNumber(before, item)) continue;
          if (itemOf(item)?.kind === 'letter' && m.slot !== me?.slot) continue;
          // The server may give an item to someone else than this screen first thought. (Power-ups of a kind are many.)
          recent = [{ slot: m.slot, name: m.name, item, at: now }, ...recent.filter((r) => r.item !== item || (isPowerUp(item) && r.slot !== m.slot))];
        }
      }
      carried = next;
      lives = new Map(state.players.map((m) => [m.slot, { lives: m.lives, fullLives: m.fullLives }]));
      dead = new Set(state.players.filter(isDead).map((m) => m.slot));
      recent = recent.filter((r) => now - r.at < SHOW_TICKS);
      return recent.slice(0, MOST_LINES).flatMap(({ slot, name, item, count = 1 }): PickupNotice[] => {
        const yours = slot === me?.slot;
        if (item === 'life') return [{ slot, yours, item: false, text: count > 1 ? `${count} extra lives` : '1 extra life' }];
        if (item === 'reward') return [{ slot, yours, item: false, text: 'Boss defeated: 1 extra life' }];
        if (item === 'checkpoint') return [{ slot, yours, item: false, text: 'Checkpoint reached' }];
        if (isMaterial(item as ItemKind)) {
          const found = amountOf([item as Material, count]);
          return [{ slot, yours, item: false, text: state.mode === 'group' ? `Found for everyone: ${found}` : `You found ${found}` }];
        }
        if (item === 'restored') return [{ slot, yours, item: false, text: count > 1 ? `${count} lives back` : '1 life back' }];
        if (item === 'died') return [{ slot, yours, item: false, text: yours ? 'You died' : `${name} died` }];
        const what = itemOf(item as number);
        if (what?.kind === 'letter') return [{ slot, yours, item: true, letter: true, text: `You have ${itemPhrase(what)}` }];
        return what ? [{ slot, yours, item: true, text: `${yours ? 'You have' : `${name} has`} ${itemPhrase(what)}` }] : [];
      });
    },
  };
}
