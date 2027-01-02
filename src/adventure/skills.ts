/** Mana, the skill of each class that uses it, and the potions that players drink. */
import { PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { cannonDir, pushBullet } from '../game/shooting';
import type { GameState, InputState, Member, PlayerRole } from '../game/types';
import { hitDamage } from './arms';
import { extraDamage, firstOf } from './carried';
import { pointsGive } from './levels';
import { missingLives } from './lives';
import { without } from './items';
import { hasTargets } from './puzzles';

/** Mana is counted in parts, one of which comes back in each tick: 5 mana in a second. In whole numbers, so that browsers and the server always agree. */
const PARTS = TICKS_PER_SECOND / 5;
const FIRST_MANA = 100;
export const SKILL_COST = 40;
/** So long after one skill comes the next. */
export const SKILL_EVERY_TICKS = TICKS_PER_SECOND;

export const maxMana = (m: Pick<Member, 'points'>): number => FIRST_MANA + pointsGive(m, 'mana');
/** The member's mana as players see it. */
export const manaOf = (m: Pick<Member, 'mana'>): number => Math.floor(m.mana / PARTS);
export function fillMana(m: Member): void {
  m.mana = maxMana(m) * PARTS;
}
export const canCast = (m: Pick<Member, 'mana'>): boolean => m.mana >= SKILL_COST * PARTS;

/** `times`: what one hit deals at weapon level 0, and so much more for each level. */
export const SKILLS: Record<PlayerRole, { name: string; times: number }> = {
  hunter: { name: 'Volley', times: 2 },
  mage: { name: 'Fire nova', times: 16 },
  warrior: { name: 'Whirl', times: 30 },
};
const VOLLEY = { count: 9, fan: 50 };
export const NOVA_REACH = 200;
export const WHIRL = { reach: 150, arc: 360 };

/** One tick of a living player's mana and skill, after their attacks. */
export function useSkill(state: GameState, input: InputState, m: Member): void {
  m.mana = Math.min(maxMana(m) * PARTS, m.mana + 1);
  if (m.skillTicks > 0) m.skillTicks--;
  if (!input.skill || m.skillTicks > 0) return;
  if (!canCast(m)) return deny(state, m, 'skill');
  m.mana -= SKILL_COST * PARTS;
  m.skillTicks = SKILL_EVERY_TICKS;
  const damage = hitDamage(SKILLS[m.role], extraDamage(m));
  if (m.role === 'hunter') {
    for (let i = 0; i < VOLLEY.count; i++) pushBullet(state, m, cannonDir(m.aimDir, (i / (VOLLEY.count - 1) - 0.5) * VOLLEY.fan), damage);
  } else if (m.role === 'mage') {
    state.playerWaves = [...state.playerWaves, { x: m.x, y: m.y, radius: PLAYER_RADIUS, owner: m.slot, hit: [], burst: { reach: NOVA_REACH, damage, arm: 'fire-staff' } }];
  } else {
    state.stabs = [...state.stabs, { x: m.x, y: m.y, dx: m.aimDir.x, dy: m.aimDir.y, arm: m.weapon, damage, owner: m.slot, ageTicks: 0, whirl: true }];
    if (hasTargets(state, m)) pushBullet(state, m, m.aimDir, 0, false, 'gust');
  }
}

/** The member is told for a moment why nothing happened. */
function deny(state: Pick<GameState, 'runTicks'>, m: Member, what: 'skill' | 'lives' | 'mana'): void {
  m.denied = { what, tick: state.runTicks };
}

export type Potion = 'health' | 'mana';
export const POTIONS = ['health', 'mana'] as const satisfies readonly Potion[];
/** More of a kind than this nobody can buy. */
export const MAX_POTIONS = 5;

/** Whether the potion would do anything for the member now. */
export const needsPotion = (m: Member, potion: Potion): boolean => (potion === 'health' ? missingLives(m) > 0 : m.mana < maxMana(m) * PARTS);

/** The member drinks one, if they have it and it does something. */
export function drink(state: Pick<GameState, 'runTicks'>, m: Member, potion: Potion): void {
  const item = firstOf(m.items, `${potion}-potion`);
  if (item === undefined) return;
  if (!needsPotion(m, potion)) return deny(state, m, potion === 'health' ? 'lives' : 'mana');
  without(m, item);
  if (potion === 'health') m.lives++;
  else fillMana(m);
}
