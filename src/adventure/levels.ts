/** A character's level in an adventure: bought in shops, each giving a skill point, which players put into one of four things in their bag. */
import type { Member, Stat } from '../game/types';

export const MAX_LEVEL = 16;
/** So many points go into one thing at most. */
export const MAX_POINTS = 5;
const FIRST_PRICE = 50;
const PRICE_STEP = 25;

/** In the order the bag shows them. */
export const STATS = ['attacks', 'speed', 'mana', 'lives'] as const satisfies readonly Stat[];
/** What each point adds: a share of the usual attacks and speed, mana at most, and lives at most. */
export const PER_POINT: Record<Stat, number> = { attacks: 0.1, speed: 0.05, mana: 20, lives: 1 };

export const noPoints = (): Record<Stat, number> => ({ attacks: 0, speed: 0, mana: 0, lives: 0 });

/** What the next level costs, or null at the highest. */
export const levelPrice = (m: Pick<Member, 'level'>): number | null => (m.level >= MAX_LEVEL ? null : FIRST_PRICE + PRICE_STEP * (m.level - 1));

/** The skill points that the member has not spent yet. */
export const pointsLeft = (m: Pick<Member, 'level' | 'points'>): number => m.level - 1 - STATS.reduce((sum, s) => sum + m.points[s], 0);

/** What the member's points give of something. */
export const pointsGive = (m: Pick<Member, 'points'>, stat: Stat): number => PER_POINT[stat] * m.points[stat];

export const canLearn = (m: Pick<Member, 'level' | 'points'>, stat: Stat): boolean => pointsLeft(m) > 0 && m.points[stat] < MAX_POINTS;

/** Puts a point into it, if the member has one and it takes one. */
export function learn(m: Member, stat: Stat): void {
  if (!canLearn(m, stat)) return;
  m.points = { ...m.points, [stat]: m.points[stat] + 1 };
  // Like every extra life, it is there at once.
  if (stat === 'lives') {
    m.lives += PER_POINT.lives;
    m.fullLives += PER_POINT.lives;
  }
}
