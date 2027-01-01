/** What Easy, Medium and Hard change in an adventure. The rest of the game asks this table and never compares names. */
import { BOSS_SPEED, TICKS_PER_SECOND } from '../game/constants';
import type { Difficulty, GameState } from '../game/types';

/** Enemies that a boss brings: how many of each kind. */
export type Crowd = Readonly<Record<'chaser' | 'runner' | 'shooter' | 'bomber' | 'sentry', number>>;

/** The bosses of arenas. Speeds are in units per second. */
export interface BossRules {
  speed: number;
  /** How many strips at once, 30 degrees apart, and the ticks from one warning to the next. */
  lasers: number;
  laserEvery: number;
  /** How many rings a blast wave has, and the ticks from one warning to the next. */
  rings: number;
  waveEvery: number;
  /** How many charges in a row, and the ticks from the end of being stunned to the next warning. */
  charges: number;
  chargeSpeed: number;
  chargePause: number;
  /** The great bosses: ticks from the end of an attack to the next warning, and how many times the health its room gives it. */
  mainPause: number;
  mainHealth: number;
  /** The Frost King: how many walls he raises, how many rounds a blizzard has, and how many circles a round. */
  iceWalls: number;
  rounds: number;
  circles: number;
  /** The Volcano King: how many volcanoes he raises. */
  volcanoes: number;
  /** With half its health the main boss fires lasers during blast waves and while it is stunned, and the Volcano King raises volcanoes while his fissures burn. */
  doubleAttacks: boolean;
  /** In its arena everyone comes to players from as far away as in a fight room, so that nobody can hide in a corner. */
  walkFar: boolean;
  /** What comes at once at half health, also for the great bosses. */
  crowd: Crowd | null;
  mainCrowd: Crowd | null;
  /** How many power-ups a fight brings, or null: one for each 100 damage or tenth of the health. */
  powerUps: number | null;
}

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
  /** Ticks from one shot of a laser bot to the next. */
  botEvery: number;
  /** How often a group can continue from a checkpoint in one adventure, or null: without limit. */
  continues: number | null;
  /** In a hot room, how long it takes from no heat to the most. */
  heatTicks: number;
  boss: BossRules;
}

const seconds = (n: number): number => n * TICKS_PER_SECOND;
const CROWD_20: Crowd = { chaser: 10, runner: 4, shooter: 3, bomber: 2, sentry: 1 };
const CROWD_30: Crowd = { chaser: 15, runner: 7, shooter: 4, bomber: 2, sentry: 2 };
const CROWD_40: Crowd = { chaser: 20, runner: 9, shooter: 6, bomber: 3, sentry: 2 };
const EASY_BOSS: BossRules = {
  speed: BOSS_SPEED, lasers: 3, laserEvery: seconds(4), rings: 1, waveEvery: seconds(5), charges: 1, chargeSpeed: 700, chargePause: seconds(2),
  mainPause: seconds(2), mainHealth: 1, iceWalls: 4, rounds: 2, circles: 8, volcanoes: 3, doubleAttacks: false, walkFar: false, crowd: null, mainCrowd: null, powerUps: null,
};
const MEDIUM_BOSS: BossRules = {
  speed: 70, lasers: 5, laserEvery: seconds(3), rings: 2, waveEvery: seconds(4), charges: 2, chargeSpeed: 850, chargePause: seconds(1.25),
  mainPause: seconds(1.25), mainHealth: 1.5, iceWalls: 5, rounds: 3, circles: 10, volcanoes: 4, doubleAttacks: true, walkFar: true, crowd: CROWD_20, mainCrowd: CROWD_30, powerUps: 6,
};
const HARD_BOSS: BossRules = {
  speed: 95, lasers: 5, laserEvery: seconds(2.25), rings: 2, waveEvery: seconds(3.25), charges: 3, chargeSpeed: 1000, chargePause: seconds(0.75),
  mainPause: seconds(0.75), mainHealth: 1.5, iceWalls: 6, rounds: 4, circles: 12, volcanoes: 5, doubleAttacks: true, walkFar: true, crowd: CROWD_30, mainCrowd: CROWD_40, powerUps: 3,
};

export const DIFFICULTIES: Readonly<Record<Difficulty, DifficultyRules>> = {
  easy: { name: 'Easy', about: "Bosses don't heal, and enemies leave all their coins.", bossesHeal: false, halfCoins: false, openRooms: false, botEvery: seconds(1), continues: null, heatTicks: seconds(50), boss: EASY_BOSS },
  medium: { name: 'Medium', about: 'Bosses are stronger and heal, and enemies leave half the coins.', bossesHeal: true, halfCoins: true, openRooms: false, botEvery: seconds(3), continues: 3, heatTicks: seconds(40), boss: MEDIUM_BOSS },
  hard: { name: 'Hard', about: 'Like Medium with even stronger bosses, but you can run past fights: only arenas lock you in.', bossesHeal: true, halfCoins: true, openRooms: true, botEvery: seconds(3), continues: 1, heatTicks: seconds(30), boss: HARD_BOSS },
};
export const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** What a message, save file or the browser's storage says; anything unknown, or nothing as in older ones, is Easy. */
export const parseDifficulty = (raw: unknown): Difficulty => DIFFICULTY_ORDER.find((d) => d === raw) ?? 'easy';

export const rulesOf = (state: Pick<GameState, 'difficulty'>): DifficultyRules => DIFFICULTIES[state.difficulty];
