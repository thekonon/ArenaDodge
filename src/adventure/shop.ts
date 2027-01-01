/** An adventure's money: the coins that defeated enemies leave, and the shops where players spend them. */
import { PLAYER_RADIUS } from '../game/constants';
import { distance } from '../game/math';
import { isActive } from '../game/members';
import { nextRandom } from '../game/rng';
import type { GameState, InputState, Member, PlacedFoe, Vec } from '../game/types';
import { clearLine } from '../game/walls';
import { countOf, MAX_BUFFS, powerUpNumber } from './carried';
import { rulesOf } from './difficulty';
import { roomOf } from './enemies';
import { missingLives } from './lives';
import { isBossKind, isSpecialKind, type EnemyKind, type EnemyPlan } from './room';
import { theWorld } from './theWorld';
import { inRoomArea, PICKUP_REACH, roomWallsWith, SHOP_REACH } from './world';

const COINS_PER_HIT: Partial<Record<EnemyKind, number>> = { chaser: 5, runner: 5, snowball: 5, shooter: 10, sentry: 10, bomber: 10, guard: 10, mage: 10 };
/** Those of the volcano take far more hits, so theirs don't count. */
const COINS_IN_ALL: Partial<Record<EnemyKind, number>> = { hound: 20, spitter: 30, golem: 50 };
/** A boss leaves this many piles… */
const BOSS_PILES = { plain: 5, special: 10 } as const;
const BOSS_PILE_VALUE = 20;
/** …at most this far from it. */
const BOSS_PILES_WITHIN = 150;

/** What shops sell, in this order (see `goodsFor`). `prices`: of each level a player can buy, or one price for as many as they want; `perMissing`: for each lost life, all of which come back at once. */
export const GOODS = [
  { kind: 'attack-speed', prices: [60, 120] },
  { kind: 'speed', prices: [40, 80] },
  { kind: 'damage', prices: [80, 160] },
  { kind: 'heart', prices: 60 },
  { kind: 'lives', perMissing: 100 },
] as const;
export type Good = (typeof GOODS)[number];
export type GoodKind = Good['kind'];

/** What a shop offers, in the order of keys 1 to 5: hearts only in groups. */
export const goodsFor = (mode: GameState['mode']): readonly Good[] => (mode === 'solo' ? GOODS.filter((g) => g.kind !== 'heart') : GOODS);

/** A place next to a boss that a player can walk to from where it stood. */
function placeAround(state: GameState, boss: Vec, room: number): Vec {
  const world = theWorld()!;
  const walls = roomWallsWith(world, room, state.opened);
  for (let i = 0; i < 20; i++) {
    const a = nextRandom(state) * 2 * Math.PI;
    const d = Math.sqrt(nextRandom(state)) * BOSS_PILES_WITHIN;
    const p = { x: boss.x + Math.cos(a) * d, y: boss.y + Math.sin(a) * d };
    if (inRoomArea(world.rooms[room]!, p, PLAYER_RADIUS) && clearLine(walls, boss, p, PLAYER_RADIUS)) return p;
  }
  return { x: boss.x, y: boss.y };
}

/** What an enemy leaves when it is defeated outside of a practice room, before the difficulty halves it. */
export const coinsOf = ({ kind, hits }: Pick<EnemyPlan, 'kind' | 'hits'>): number =>
  COINS_IN_ALL[kind] ?? (COINS_PER_HIT[kind] !== undefined ? COINS_PER_HIT[kind] * hits : BOSS_PILE_VALUE * (isSpecialKind(kind) ? BOSS_PILES.special : BOSS_PILES.plain));

/** The coins of an enemy on this difficulty. Halves of odd amounts are rounded up and down in turn, so that the sum is right. */
function shareOf(state: GameState, value: number): number {
  if (!rulesOf(state).halfCoins) return value;
  if (value % 2 === 0) return value / 2;
  state.roundedUp = !state.roundedUp;
  return (value + (state.roundedUp ? 1 : -1)) / 2;
}

/** Only on the server, right after the bullets: coins for each of these enemies that they have defeated. A boss's helpers come without end, so they leave none. */
export function leaveCoins(state: GameState, before: readonly (Vec & PlacedFoe)[]): void {
  const world = theWorld();
  if (!world) return;
  const now = new Set<unknown>([...state.enemies, ...state.shooters, ...state.bosses]);
  const piles = before.flatMap((foe) => {
    const plan = now.has(foe) ? undefined : world.enemies[foe.id ?? -1];
    // Those in a practice room come back, so they would be endless money.
    if (!plan || world.rooms[plan.room]!.practice) return [];
    // Players can walk out of a fight room that is open and begin its fight again: each enemy pays once.
    if (rulesOf(state).openRooms && plan.wave !== null) {
      if (state.paid.includes(foe.id!)) return [];
      state.paid = [...state.paid, foe.id!];
    }
    if (!isBossKind(plan.kind)) return [{ x: foe.x, y: foe.y, value: shareOf(state, coinsOf(plan)) }];
    return Array.from({ length: coinsOf(plan) / BOSS_PILE_VALUE }, () => ({ ...placeAround(state, foe, roomOf(world, foe)), value: shareOf(state, BOSS_PILE_VALUE) }));
  });
  if (piles.length > 0) state.coins = [...state.coins, ...piles];
}

/** The member takes the coins they walk over. */
export function takeCoins(state: GameState, m: Member): void {
  const here = state.coins.filter((c) => c.by !== m.slot && distance(m, c) <= PICKUP_REACH);
  if (here.length === 0) return;
  for (const c of here) m.purse += c.value;
  state.coins = state.coins.filter((c) => !here.includes(c));
}

/** Whether the member stands at a shop. */
export const atShop = (state: Pick<GameState, 'game' | 'phase'>, m: Member | undefined): m is Member =>
  state.game === 'adventure' && state.phase === 'playing' && m !== undefined && isActive(m) && (theWorld()?.shops ?? []).some((p) => distance(p, m) <= SHOP_REACH);

/** How many levels of it the member has bought. */
export const boughtOf = (m: Pick<Member, 'bought'>, kind: GoodKind): number => m.bought[kind] ?? 0;

/** What a price depends on. */
type Buyer = Pick<Member, 'bought' | 'lives' | 'fullLives'>;

/** What the next one costs the member, or null when they have bought all levels. */
export function priceOf(m: Buyer, good: Good): number | null {
  if (good.kind === 'lives') return good.perMissing * missingLives(m);
  return typeof good.prices === 'number' ? good.prices : (good.prices[boughtOf(m, good.kind)] ?? null);
}

/** Why it can't be bought, in the words players see. */
export function refusalText(m: Buyer & Pick<Member, 'purse'>, good: Good, why: Refusal): string {
  switch (why) {
    case 'sold out':
      return 'No more here. Bosses leave more.';
    case 'no use':
      return `${MAX_BUFFS} already work: more would do nothing.`;
    case 'none missing':
      return 'You have all your lives.';
    case 'too expensive':
      return `You need ${priceOf(m, good)! - m.purse} more coins.`;
  }
}

export type Refusal = 'sold out' | 'no use' | 'none missing' | 'too expensive';

/** Why the member can't buy it now, or null when they can. */
export function refusal(m: Buyer & Pick<Member, 'items' | 'purse'>, good: Good): Refusal | null {
  if (good.kind === 'lives' && missingLives(m) === 0) return 'none missing';
  const price = priceOf(m, good);
  if (price === null) return 'sold out';
  if ((good.kind === 'speed' || good.kind === 'attack-speed') && countOf(m, good.kind) >= MAX_BUFFS) return 'no use';
  return m.purse < price ? 'too expensive' : null;
}

/** Buys what the input asks for, one of each at most, if the member stands at a shop and can. */
export function buyFrom(state: GameState, input: Pick<InputState, 'buy1' | 'buy2' | 'buy3' | 'buy4' | 'buy5'>, m: Member): void {
  const wanted = [input.buy1, input.buy2, input.buy3, input.buy4, input.buy5];
  if (!wanted.includes(true) || !atShop(state, m)) return;
  goodsFor(state.mode).forEach((good, i) => {
    if (!wanted[i] || refusal(m, good) !== null) return;
    m.purse -= priceOf(m, good)!;
    if (good.kind === 'lives') {
      m.lives = m.fullLives;
      return;
    }
    m.bought = { ...m.bought, [good.kind]: boughtOf(m, good.kind) + 1 };
    m.items = [...m.items, powerUpNumber(good.kind)];
  });
}
