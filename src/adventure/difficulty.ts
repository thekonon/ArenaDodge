/** What Easy, Medium and Hard change in an adventure. The rest of the game asks this table and never compares names. */
import type { Difficulty, GameState } from '../game/types';

export interface DifficultyRules {
  name: string;
  /** What the lobby says about it. */
  about: string;
  /** An arena's boss regains health while it is awake. */
  bossesHeal: boolean;
  /** Enemies and bosses leave half the coins. */
  halfCoins: boolean;
  /** Fight rooms and doors for cleared rooms are open, except in arenas. */
  openRooms: boolean;
}

export const DIFFICULTIES: Readonly<Record<Difficulty, DifficultyRules>> = {
  easy: { name: 'Easy', about: "Bosses don't heal, and enemies leave all their coins.", bossesHeal: false, halfCoins: false, openRooms: false },
  medium: { name: 'Medium', about: 'Bosses heal, and enemies leave half the coins.', bossesHeal: true, halfCoins: true, openRooms: false },
  hard: { name: 'Hard', about: 'Like Medium, but you can run past fights: only boss arenas lock you in.', bossesHeal: true, halfCoins: true, openRooms: true },
};
export const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** What a message, save file or the browser's storage says; anything unknown, or nothing as in older ones, is Easy. */
export const parseDifficulty = (raw: unknown): Difficulty => DIFFICULTY_ORDER.find((d) => d === raw) ?? 'easy';

export const rulesOf = (state: Pick<GameState, 'difficulty'>): DifficultyRules => DIFFICULTIES[state.difficulty];
