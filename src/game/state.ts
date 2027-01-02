import { spawnWave } from './enemies';
import { createMember, isActive, maxLives, resetShopUi, startPosition } from './members';
import { DEFAULT_MAP_ID, MAPS, mapOf } from './maps';
import type { GameMode, GameState, MapId, Progress } from './types';

export const DEFAULT_PROGRESS: Readonly<Progress> = Object.freeze({
  coins: 0,
  speedLevel: 0,
  fireLevel: 0,
  pierceLevel: 0,
  cannonSpeedLevel: 0,
  // Frozen too: the cannon list is only ever replaced, never changed in place.
  cannons: Object.freeze([]) as unknown as number[],
  turrets: 0,
  lifeLevel: 0,
});

/**
 * A new game. Solo starts on the start screen with its one player; a group starts in its shop with
 * no players yet (the server adds them as they join).
 */
export function createInitialState(
  seed: number,
  progress: Progress = DEFAULT_PROGRESS,
  mode: GameMode = 'solo',
  mapId: MapId = DEFAULT_MAP_ID,
): GameState {
  return {
    mode,
    game: 'survival',
    difficulty: 'easy',
    mapId,
    chosenMapId: mapId,
    teleportMode: false,
    teleportTo: null,
    phase: mode === 'solo' ? 'start' : 'shop',
    rng: seed | 0,
    runTicks: 0,
    wave: 1,
    waveTicks: 0,
    score: 0,
    players: mode === 'solo' ? [{ ...createMember(1, '', MAPS[mapId].start), inRun: true }] : [],
    away: [],
    runPlayerCount: 1,
    enemies: [],
    boss: null,
    bosses: [],
    waves: [],
    playerWaves: [],
    thrown: [],
    botShots: [],
    stabs: [],
    coming: [],
    nextFoe: 0,
    beaten: [],
    reached: [],
    facing: null,
    continues: 0,
    fights: [],
    explored: [],
    coins: [],
    roundedUp: false,
    paid: [],
    bossShots: [],
    shooters: [],
    shooterShots: [],
    bossBonus: 0,
    pickup: null,
    pickupTimerTicks: 0,
    grenades: [],
    blasts: [],
    laserBeams: [],
    walls: [...MAPS[mapId].walls],
    turrets: [],
    builtWalls: [],
    taken: [],
    dropped: [],
    opened: [],
    stock: { steel: 0, crystal: 0, feather: 0, hide: 0, iron: 0, gem: 0 },
    puzzles: [],
    levers: [],
    fuses: [],
    cracks: [],
    frost: [],
    iceWalls: [],
    bullets: [],
    hits: 0,
    progress: { ...progress, cannons: [...progress.cannons] },
    progressRevision: 0,
    lastRunCoins: 0,
    paused: false,
    bankedScore: 0,
    shopTicks: 0,
  };
}

/**
 * Resets everything except the RNG and long-term progress, and begins wave 1. Every member plays,
 * spread around the map's start point (solo: exactly on it).
 */
export function startRun(state: GameState): void {
  // Teleports may have taken the last run elsewhere: every run starts on the chosen map.
  state.mapId = state.chosenMapId;
  state.teleportTo = null;
  const count = state.players.length;
  state.players.forEach((m, i) => {
    Object.assign(m, startPosition(i, count, mapOf(state).start));
    m.inRun = true;
    m.out = false;
    m.outTick = null;
    m.shielded = false;
    m.invulnerableTicks = 0;
    m.rapidFireTicks = 0;
    m.speedBoostTicks = 0;
    m.aimDir = { x: 1, y: 0 };
    m.fireCooldownTicks = 0;
    m.shotsFired = 0;
    m.grenades = 0;
    m.lasers = 0;
    m.placing = null;
    m.lives = maxLives(state);
    m.killsTowardLife = 0;
    m.wavesTowardLife = 0;
    resetShopUi(m);
  });
  state.runPlayerCount = state.players.filter(isActive).length;
  state.phase = 'playing';
  state.runTicks = 0;
  state.wave = 1;
  state.waveTicks = 0;
  state.score = 0;
  state.enemies = [];
  state.boss = null;
  state.bossShots = [];
  state.shooters = [];
  state.shooterShots = [];
  state.bossBonus = 0;
  state.paused = false;
  state.bankedScore = 0;
  state.pickup = null;
  state.pickupTimerTicks = 0;
  state.grenades = [];
  state.blasts = [];
  state.laserBeams = [];
  state.walls = [...mapOf(state).walls];
  // Turrets and built walls last for one run; held turrets stay held.
  state.turrets = [];
  state.builtWalls = [];
  state.bullets = [];
  state.hits = 0;
  spawnWave(state);
}
