import { TICKS_PER_SECOND, WAVE_DURATION_TICKS, WAVES_PER_LIFE, WAVE_WARNING_SECONDS } from './constants';
import { killsPerLife } from './lives';
import { MAPS } from './maps';
import { maxLives } from './members';
import type { GameState, Member, PickupKind } from './types';

/**
 * The player's lives as hearts (♥ for each held, ♡ up to the maximum) and how far the next life is,
 * or null when they can't hold more than 1 (nothing about lives is shown then).
 */
export function livesHud(state: GameState, m: Member): { hearts: string; next: string } | null {
  const max = maxLives(state);
  if (max <= 1) return null;
  const held = Math.max(0, Math.min(max, m.lives));
  return {
    hearts: '♥'.repeat(held) + '♡'.repeat(max - held),
    next: `next ♥: ${killsPerLife(state.wave) - m.killsTowardLife} kills · ${WAVES_PER_LIFE - m.wavesTowardLife} waves`,
  };
}

/** Whole seconds until the next wave starts, rounded up: 15 at the start of a wave, never 0. */
export function secondsUntilNextWave(state: GameState): number {
  return Math.ceil((WAVE_DURATION_TICKS - state.waveTicks) / TICKS_PER_SECOND);
}

/** Where the group is about to go and in how many seconds, or null when no teleport is coming. */
export function teleportMessage(state: GameState): string | null {
  return state.teleportTo && `Teleporting to ${MAPS[state.teleportTo].name} in ${secondsUntilNextWave(state)}`;
}

export interface ActiveBoost {
  kind: Exclude<PickupKind, 'shield' | 'grenade' | 'laser'>;
  /** Whole seconds remaining, rounded up. */
  seconds: number;
}

/** A player's active boosts for the HUD, in a fixed order (Rapid Fire, then Speed Boost). */
export function activeBoosts(state: GameState, p: Member = state.players[0]!): ActiveBoost[] {
  const boosts: ActiveBoost[] = [];
  if (p.rapidFireTicks > 0) boosts.push({ kind: 'rapidFire', seconds: Math.ceil(p.rapidFireTicks / TICKS_PER_SECOND) });
  if (p.speedBoostTicks > 0) boosts.push({ kind: 'speed', seconds: Math.ceil(p.speedBoostTicks / TICKS_PER_SECOND) });
  return boosts;
}

/** How many grenades a player holds, for the HUD ("Grenades 2"); 0 shows nothing. */
export function grenadeCount(state: GameState, p: Member | undefined = state.players[0]): number {
  return p?.grenades ?? 0;
}

/** How many lasers a player holds (0 or 1), for the HUD ("Laser"); 0 shows nothing. */
export function laserCount(state: GameState, p: Member | undefined = state.players[0]): number {
  return p?.lasers ?? 0;
}

/** The boss's health for the HUD bar, or null when no boss is alive. */
export function bossHealth(state: GameState): { hp: number; max: number } | null {
  return state.boss ? { hp: state.boss.hp, max: state.boss.maxHp } : null;
}

/** True during the final seconds before the next wave, when the HUD shows the countdown in the warning colour. */
export function isWaveWarning(state: GameState): boolean {
  return secondsUntilNextWave(state) <= WAVE_WARNING_SECONDS;
}
