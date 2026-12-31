/**
 * Makes a group run look even: corrections from the server fade out instead of jumping, and teammates
 * glide between the positions the server sent. Only for drawing; the given state is never changed.
 */
import { isActive } from '../game/members';
import { TICKS_PER_SECOND } from '../game/constants';
import type { GameState, PlacedFoe, Vec } from '../game/types';
import type { TickResult } from '../net/prediction';

/** Share of a correction still shown after each tick: under a twentieth is left after 200 ms. */
const KEEP_PER_TICK = 0.77;
/** A difference this big is a teleport, revive or new run: shown at once. */
export const MAX_GLIDE = 100;
/** How far an enemy may be from where the last copy had one to be taken for the same enemy. */
export const SAME_ENEMY_DISTANCE = 32;
/** Teammates are drawn this many ms (two updates) behind the server. */
export const TEAMMATE_DELAY_MS = 100;
const TICK_MS = 1000 / TICKS_PER_SECOND;

export interface Smoothing {
  reset(): void;
  /** Once per tick: what to draw for `state`, given what the tick did to it. */
  show(state: GameState, you: number, tick: TickResult): GameState;
}

export function createSmoothing(): Smoothing {
  /** How far each thing is still drawn from where it is. */
  let offsets = new Map<object, Vec>();
  let samples: TickResult['arrived'] = [];
  /** The server time (its `at`) that teammates are drawn at, and the newest one heard of, moving on with our own ticks. */
  let playedAt = 0;
  let serverNow: number | null = null;

  const reset = () => {
    offsets = new Map();
    samples = [];
    serverNow = null;
  };

  /** Keeps `now` drawn where `before` was drawn, unless that is further than `limit` away. */
  const carry = (into: Map<object, Vec>, before: Vec, now: Vec, limit: number) => {
    const old = offsets.get(before);
    const x = before.x + (old?.x ?? 0) - now.x;
    const y = before.y + (old?.y ?? 0) - now.y;
    if ((x !== 0 || y !== 0) && Math.hypot(x, y) <= limit) into.set(now, { x, y });
  };

  /**
   * Pairs each thing with itself in the earlier copy: in an adventure by its number, otherwise the nearest one
   * that isn't taken yet.
   */
  const carryList = (into: Map<object, Vec>, before: readonly (Vec & PlacedFoe)[], now: readonly (Vec & PlacedFoe)[]) => {
    const free = new Set(before);
    const byId = new Map(before.map((old) => [old.id, old]));
    for (const thing of now) {
      if (thing.id !== undefined) {
        const was = byId.get(thing.id);
        if (was) carry(into, was, thing, MAX_GLIDE);
        continue;
      }
      let best: Vec | null = null;
      let bestDistance = SAME_ENEMY_DISTANCE;
      for (const old of free) {
        const d = Math.hypot(old.x - thing.x, old.y - thing.y);
        if (d <= bestDistance) {
          best = old;
          bestDistance = d;
        }
      }
      if (!best) continue;
      free.delete(best);
      carry(into, best, thing, MAX_GLIDE);
    }
  };

  const corrected = (before: GameState, now: GameState, you: number) => {
    const next = new Map<object, Vec>();
    if (before.mapId === now.mapId) {
      const was = before.players.find((m) => m.slot === you);
      const is = now.players.find((m) => m.slot === you);
      if (was && is && isActive(was) && isActive(is)) carry(next, was, is, MAX_GLIDE);
      carryList(next, before.enemies, now.enemies);
      carryList(next, before.shooters, now.shooters);
      if (before.boss && now.boss) carry(next, before.boss, now.boss, MAX_GLIDE);
      carryList(next, before.bosses, now.bosses);
    }
    offsets = next;
  };

  /** Moves the teammates' clock on by a tick, gently towards 100 ms behind the newest update. */
  const moveClock = (arrived: TickResult['arrived']) => {
    if (serverNow !== null) serverNow += TICK_MS;
    for (const sample of arrived) {
      if (samples.length > 0 && samples.at(-1)!.mapId !== sample.mapId) samples = [];
      samples.push(sample);
      if (serverNow === null || Math.abs(sample.at - serverNow) > 500) {
        serverNow = sample.at;
        playedAt = serverNow - TEAMMATE_DELAY_MS;
      } else serverNow += (sample.at - serverNow) * 0.1;
    }
    playedAt += TICK_MS;
    if (serverNow !== null) playedAt += (serverNow - TEAMMATE_DELAY_MS - playedAt) * 0.1;
    // Keep the last one at or before the time drawn, and everything after it.
    while (samples.length > 1 && samples[1]!.at <= playedAt) samples.shift();
  };

  const teammateAt = (slot: number): Vec | undefined => {
    const [from, to] = samples;
    const a = from?.players.get(slot);
    const b = to?.players.get(slot);
    if (!a || !b || !from || !to) return a ?? b;
    if (Math.hypot(b.x - a.x, b.y - a.y) > MAX_GLIDE) return b;
    const t = Math.min(1, Math.max(0, (playedAt - from.at) / (to.at - from.at || 1)));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  const shifted = <T extends Vec>(thing: T): T => {
    const by = offsets.get(thing);
    return by ? { ...thing, x: thing.x + by.x, y: thing.y + by.y } : thing;
  };

  return {
    reset,
    show(state, you, tick) {
      if (state.phase !== 'playing' || state.paused) {
        reset();
        return state;
      }
      if (tick.corrected) corrected(tick.corrected, state, you);
      moveClock(tick.arrived);
      for (const [thing, by] of offsets) {
        by.x *= KEEP_PER_TICK;
        by.y *= KEEP_PER_TICK;
        if (Math.hypot(by.x, by.y) < 0.05) offsets.delete(thing);
      }
      return {
        ...state,
        players: state.players.map((m) => (m.slot === you ? shifted(m) : { ...m, ...teammateAt(m.slot) })),
        enemies: state.enemies.map(shifted),
        shooters: state.shooters.map(shifted),
        boss: state.boss && shifted(state.boss),
        bosses: state.bosses.map(shifted),
      };
    },
  };
}
