/** Lives in an adventure: two for everyone, more for defeating a special boss, the shield, death, and what a heart does: it brings back a teammate, or someone who plays alone. */
import { resolveHits, takeHit } from '../game/collisions';
import { LIFE_INVULNERABLE_TICKS, TICKS_PER_SECOND } from '../game/constants';
import { distance } from '../game/math';
import { activePlayers, isActive } from '../game/members';
import type { Boss, GameState, Member } from '../game/types';
import { firstOf, hasShieldPower, wears } from './carried';
import { rulesOf } from './difficulty';
import { frostStrikes, inFrost } from './frostEnemies';
import { inBusyRooms, isSpecialBoss } from './enemies';
import { overheated } from './heat';
import { dropAtBody, without } from './items';
import { sentryFires, sentryStrip } from './kingdomEnemies';
import { inStrips, laserStrips, lasersOn } from './laserBoss';
import { fillMana } from './skills';
import { waveHits } from './waveBoss';

export const ADVENTURE_LIVES = 2;
/** A warrior has two more: they have to go near everything. */
export const livesOf = (m: Pick<Member, 'role'>): number => ADVENTURE_LIVES + (m.role === 'warrior' ? 2 : 0);
/** Nothing can hurt a player for this long after they arrive somewhere. */
export const ARRIVAL_SAFETY_TICKS = TICKS_PER_SECOND;
/** The shield power has its shield ready again this long after it took a hit. */
export const SHIELD_BACK_TICKS = 30 * TICKS_PER_SECOND;
/** …and with a Guardian helmet after this long. */
const GUARDIAN_BACK_TICKS = 15 * TICKS_PER_SECOND;
const shieldBackTicks = (m: Member): number => (wears(m, 'guardian-helmet') ? GUARDIAN_BACK_TICKS : SHIELD_BACK_TICKS);
/** A dead teammate is brought back by a player whose centre is this close to the body's. */
export const REVIVE_REACH = 30;
/** A little further away, a player without a heart is told that they need one. */
const HEART_HINT_REACH = 45;

/** Dead: a player of this adventure who is out of it until someone brings them back. Their body is where they are. */
export const isDead = (m: Member): boolean => m.inRun && m.out;

/** Once per tick: the shield of everyone who has the power for it comes back in time. */
export function updateShields(state: GameState): void {
  for (const m of state.players) {
    if (m.shielded || !hasShieldPower(m)) continue;
    m.shieldTicks = Math.min(m.shieldTicks, shieldBackTicks(m));
    if (m.shieldTicks > 0) m.shieldTicks--;
    m.shielded = m.shieldTicks === 0;
  }
}

/** Hits by enemies, their shots, lasers, blast waves and heat. Whoever loses their last life and isn't saved by a heart is dead; their hearts lie next to their body. */
export function hurtPlayers(state: GameState): void {
  const shielded = state.players.filter((m) => m.shielded);
  const killed: Member[] = [];
  inBusyRooms(state, (view) => {
    if (view.room!.practice) return practise(view);
    killed.push(...takeHits(view));
  });
  for (const m of shielded) if (!m.shielded) m.shieldTicks = shieldBackTicks(m);
  for (const m of killed) {
    if (standUpAgain(state, m)) continue;
    m.lives = 0;
    m.heat = 0;
    m.glide = null;
    m.dash = null;
    m.placing = null;
    m.denied = null;
    dropAtBody(state, m);
  }
}

/** A dead member lives again, where their body is, and can't be hurt for a moment. */
export function revive(m: Member, lives: number): void {
  m.out = false;
  m.outTick = null;
  m.glide = null;
  m.heat = 0;
  m.lives = lives;
  fillMana(m);
  m.invulnerableTicks = LIFE_INVULNERABLE_TICKS;
}

/** Someone who plays alone and has a heart uses it up instead of dying, and goes on where they are. Returns whether they did. */
function standUpAgain(state: GameState, m: Member): boolean {
  const heart = state.mode === 'solo' ? firstOf(m.items, 'heart') : undefined;
  if (heart === undefined) return false;
  without(m, heart);
  revive(m, 1);
  m.savedTick = state.runTicks;
  return true;
}

/** Everything in a room that hurts the players in it. Returns those who died of it. */
function takeHits(view: GameState): Member[] {
  const killed = resolveHits(view);
  const { boss, waves, walls, room } = view;
  const strikes = view.frost.filter(frostStrikes);
  const strips = [
    ...(boss && lasersOn(boss) ? laserStrips(boss, room!, walls, rulesOf(view).boss.lasers) : []),
    ...view.shooters.filter(sentryFires).map((e) => sentryStrip(e, room!, walls)!),
  ];
  for (const m of view.players) {
    if (!isActive(m)) continue;
    // While nothing can hurt them they stay as hot as they are.
    const hot = overheated(m) && m.invulnerableTicks === 0;
    if (hot) m.heat = 0;
    if (!(hot || inStrips(strips, m) || waves.some((w) => waveHits(w, m, walls)) || strikes.some((c) => inFrost(c, m)))) continue;
    if (takeHit(view, m)) killed.push(m);
  }
  return killed;
}

/** A practice room: hits do everything but cost something. */
function practise(view: GameState): void {
  const before = view.players.map((m) => ({ m, lives: m.lives, shielded: m.shielded }));
  // With a life to spare, so that nobody dies.
  for (const { m } of before) Object.assign(m, { lives: 2, shielded: false });
  takeHits(view);
  for (const { m, lives, shielded } of before) {
    if (m.lives < 2) m.sparedTick = view.runTicks;
    Object.assign(m, { lives, shielded });
  }
}

/** One more life, which the member can also get back in a shop after losing it. */
export function gainExtraLife(m: Member): void {
  m.lives++;
  m.fullLives++;
}

/** How many of their lives the member has lost. */
export const missingLives = (m: Pick<Member, 'lives' | 'fullLives'>): number => Math.max(0, m.fullLives - m.lives);

/** Defeating an arena's boss gives everyone alive a life. */
export function rewardLives(state: GameState, defeated: readonly Boss[]): void {
  for (const boss of defeated) if (isSpecialBoss(boss)) activePlayers(state).forEach(gainExtraLife);
}

/** Every living player with a heart brings back the dead teammates they stand at, one heart each. */
export function bringBack(state: GameState): void {
  for (const m of activePlayers(state)) {
    for (const dead of state.players.filter(isDead)) {
      const heart = firstOf(m.items, 'heart');
      if (heart === undefined) break;
      if (distance(m, dead) > REVIVE_REACH) continue;
      without(m, heart);
      revive(dead, livesOf(dead));
    }
  }
}

/** The dead teammate the member stands next to without a heart, or null. */
export function needsHeart(state: GameState, m: Member): Member | null {
  if (!isActive(m) || firstOf(m.items, 'heart') !== undefined) return null;
  return state.players.find((d) => isDead(d) && distance(d, m) <= HEART_HINT_REACH) ?? null;
}
