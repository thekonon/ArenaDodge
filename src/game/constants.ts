/** All tunable numbers from the specs. Game logic works in arena units and fixed ticks. */

export const TICKS_PER_SECOND = 60;
/** Length of one simulation step in seconds. */
export const DT = 1 / TICKS_PER_SECOND;

/** What one player sees: the view the camera shows of the map, in arena units. */
export const SCREEN_WIDTH = 960;
export const SCREEN_HEIGHT = 640;

export const PLAYER_RADIUS = 14;
export const PLAYER_SPEED = 240;

/** A tier-k enemy has radius ENEMY_BASE_RADIUS + ENEMY_RADIUS_PER_TIER × k (12, 14, 16, 18). */
export const ENEMY_BASE_RADIUS = 10;
export const ENEMY_RADIUS_PER_TIER = 2;
export const ENEMY_MAX_TIER = 4;
/** A new enemy tier unlocks every this many waves (wave 3, 5, 7). */
export const TIER_UNLOCK_EVERY_WAVES = 2;
export const ENEMY_BASE_SPEED = 90;
export const ENEMY_SPEED_PER_WAVE = 15;
export const ENEMY_MAX_SPEED = 210;
export const ENEMY_MIN_SPAWN_DISTANCE = 200;

export const WAVE_DURATION_TICKS = 15 * TICKS_PER_SECOND;
/** Once a wave's enemies are all gone, at most this many seconds remain before the next wave. */
export const CLEARED_WAVE_SECONDS = 3;

/** From this wave, a quarter of each wave's enemies (rounded down, at least 1) are shooters. */
export const SHOOTERS_FROM_WAVE = 3;
/** Shooters move at this share of their wave's enemy speed. */
export const SHOOTER_SPEED_FACTOR = 0.6;
export const SHOOTER_RADIUS = 14;
/** A shooter takes min(SHOOTER_MAX_HITS, 1 + floor((wave − 3) / SHOOTER_HITS_EVERY_WAVES)) hits. */
export const SHOOTER_HITS_EVERY_WAVES = 4;
export const SHOOTER_MAX_HITS = 4;
export const SHOOTER_SHOT_INTERVAL_TICKS = 3 * TICKS_PER_SECOND;
/** The first shot comes a random 1–3 s after the shooter spawns. */
export const SHOOTER_FIRST_SHOT_MIN_TICKS = 1 * TICKS_PER_SECOND;
export const SHOOTER_FIRST_SHOT_MAX_TICKS = 3 * TICKS_PER_SECOND;
export const SHOOTER_SHOT_SPEED = 150;
/** A shot's body: a segment this long trailing behind its head, touching within the half width. */
export const SHOOTER_SHOT_LENGTH = 16;
export const SHOOTER_SHOT_HALF_WIDTH = 1.5;

/** Every BOSS_EVERY_WAVES-th wave also spawns a boss with BOSS_HP_PER_WAVE × wave health. */
export const BOSS_EVERY_WAVES = 5;
export const BOSS_HP_PER_WAVE = 10;
export const BOSS_RADIUS = 40;
/** Boss chase speed, units per second (half a wave-1 enemy's). */
export const BOSS_SPEED = 45;
/** A volley every 2 s, the first 2 s after the boss spawns. */
export const BOSS_SHOT_INTERVAL_TICKS = 2 * TICKS_PER_SECOND;
export const BOSS_SHOTS_PER_VOLLEY = 3;
/** Each shot is turned from the direction to the player by a random angle up to this, either way. */
export const BOSS_SHOT_SPREAD_DEG = 20;
export const BOSS_SHOT_SPEED = 200;
export const BOSS_SHOT_RADIUS = 5;
/** Killing a boss adds BOSS_BONUS_PER_WAVE × wave to the score. */
export const BOSS_BONUS_PER_WAVE = 30;

export const PICKUP_RADIUS = 10;
export const PICKUP_SPAWN_INTERVAL_TICKS = 10 * TICKS_PER_SECOND;
export const PICKUP_LIFETIME_TICKS = 7 * TICKS_PER_SECOND;
export const PICKUP_MIN_SPAWN_DISTANCE = 150;

export const SHIELD_INVULNERABLE_TICKS = 1 * TICKS_PER_SECOND;

/** Extra Life: levels 0–3 raise the lives a run starts with from 1 to 4; level N costs LIFE_PRICES[N - 1]. */
export const LIFE_MAX_LEVEL = 3;
export const LIFE_PRICES = [400, 800, 1200] as const;
/** Safety after losing a life, like after a shield breaks but longer. */
export const LIFE_INVULNERABLE_TICKS = 2 * TICKS_PER_SECOND;
/**
 * A life back for this many kills, by the wave being played: 100 in waves 1–19, 200 in 20–30 and
 * 400 from wave 31 (the last band whose `fromWave` has been reached applies).
 */
export const KILLS_PER_LIFE_BANDS = [
  { fromWave: 1, kills: 100 },
  { fromWave: 20, kills: 200 },
  { fromWave: 31, kills: 400 },
] as const;
/** A life back for every this many waves passed. */
export const WAVES_PER_LIFE = 5;

export const SCORE_PER_SECOND = 6;
export const SCORE_PER_WAVE = 60;

/** Attempts at finding a spawn point far enough from the player before accepting the last one. */
export const SPAWN_ATTEMPTS = 20;

/** On maps that spawn off-screen: how far past a player's view (beyond the mover's radius) enemies appear. */
export const SPAWN_BAND = 300;

/**
 * On maps that spawn off-screen: a spot is used only if its walking way round the walls to the nearest
 * player is at most SPAWN_DETOUR_FACTOR × the straight distance + SPAWN_DETOUR_SLACK (the slack covers
 * the path grid's rounding), so nothing appears behind a wall. More attempts there, since part of the
 * band can be behind a wall.
 */
export const SPAWN_DETOUR_FACTOR = 1.3;
export const SPAWN_DETOUR_SLACK = 60;
export const OFFSCREEN_SPAWN_ATTEMPTS = 60;

export const BULLET_SPEED = 600;
export const BULLET_RADIUS = 4;
export const FIRE_INTERVAL_TICKS = 10;
export const SCORE_PER_HIT = 15;

export const WAVE_WARNING_SECONDS = 3;

export const BOOST_DURATION_TICKS = 10 * TICKS_PER_SECOND;

/** Grenades a player can hold at once. */
export const GRENADE_MAX_HELD = 3;
/** With a cursor, a grenade lands at it but at most this far from the thrower. */
export const GRENADE_MAX_RANGE = 300;
/** Without a cursor (touch), a grenade lands this far along the aim direction. */
export const GRENADE_TOUCH_RANGE = 200;
export const GRENADE_FLIGHT_TICKS = TICKS_PER_SECOND / 2;
export const GRENADE_BLAST_RADIUS = 120;
/** Health a blast takes from the boss; never its last point. */
export const GRENADE_BOSS_DAMAGE = 10;
/** How long a blast stays on screen (drawing only). */
export const BLAST_SHOW_TICKS = 20;

/** Lasers a player can hold at once. */
export const LASER_MAX_HELD = 1;
/** Health a laser takes from the boss (it can be the last). */
export const LASER_BOSS_DAMAGE = 30;
/** How long laser beams stay on screen (drawing only). */
export const LASER_SHOW_TICKS = 20;

/** Walls stand on waves where wave % WALL_EVERY_WAVES === WALL_FIRST_WAVE % WALL_EVERY_WAVES, from WALL_FIRST_WAVE. */
export const WALL_FIRST_WAVE = 2;
export const WALL_EVERY_WAVES = 3;
export const WALL_MIN_COUNT = 4;
export const WALL_MAX_COUNT = 6;
export const WALL_MIN_LENGTH = 120;
export const WALL_MAX_LENGTH = 260;
export const WALL_THICKNESS = 20;
/** Walls keep this far from the arena edges and from each other (wider than the boss). */
export const WALL_GAP = 100;
/** Walls keep this far clear of the edge of anything in the arena when they appear. */
export const WALL_CLEARANCE = 40;
export const WALL_ATTEMPTS = 500;
/** Cell size of the grid enemies use to find their way around walls. */
export const PATH_CELL = 20;
export const SPEED_BOOST_MULTIPLIER = 1.5;

export const UPGRADE_MAX_LEVEL = 5;
export const UPGRADE_PRICE_STEP = 150;
/** Piercing: levels 0–3, level N costs PIERCE_PRICE_STEP × N. */
export const PIERCE_MAX_LEVEL = 3;
export const PIERCE_PRICE_STEP = 300;
/** At Piercing level L, every PIERCE_EVERY_SHOTS[L]-th main-gun shot is piercing (0 = never). */
export const PIERCE_EVERY_SHOTS = [0, 5, 3, 1] as const;
/** Damage of a piercing bullet; a normal bullet deals 1. */
export const PIERCE_DAMAGE = 2;
/** Extra cannons (cannon 1 is the former Side Gun), bought one at a time. */
export const CANNON_MAX = 4;
export const CANNON_PRICES = [500, 750, 1000, 1250] as const;
/** Starting angle of each newly bought cannon, in order. */
export const CANNON_DEFAULT_ANGLES = [180, 90, 270, 45] as const;
/** At Cannon Speed level L, every owned cannon fires once on every CANNON_EVERY_SHOTS_BY_LEVEL[L]-th main-gun shot. */
export const CANNON_EVERY_SHOTS_BY_LEVEL = [5, 4, 3, 2, 1] as const;
export const CANNON_SPEED_MAX_LEVEL = 4;
export const CANNON_SPEED_PRICE_STEP = 400;
/** Cannon angle from the aim, clockwise on screen, in degrees: 15–345 in steps of 15 (0 is the main gun). */
export const CANNON_ANGLE_STEP = 15;
/** Cannon layout popup geometry, in arena units. In the popup the aim points straight up. */
export const LAYOUT_CENTER = { x: 480, y: 330 } as const;
export const LAYOUT_RING_RADIUS = 150;
export const LAYOUT_DOT_RADIUS = 16;
export const LAYOUT_PICK_RADIUS = 24;
export const SPEED_PER_LEVEL = 24;

/** Turrets: bought in any shop, held up to TURRET_MAX_HELD, placed during a run. */
export const TURRET_PRICE = 300;
export const TURRET_MAX_HELD = 2;
export const TURRET_HP = 20;
export const TURRET_RADIUS = 16;
/** A turret fires at the nearest enemy within this range with a clear line, once every interval. */
export const TURRET_RANGE = 350;
export const TURRET_FIRE_INTERVAL_TICKS = 1 * TICKS_PER_SECOND;
/** While the boss touches a turret, it loses 1 HP every this many ticks. */
export const TURRET_BOSS_TOUCH_TICKS = TICKS_PER_SECOND / 2;
/** Turrets keep at least this far apart, centre to centre. */
export const TURRET_SPACING = 2 * TURRET_RADIUS;
/** On touch, a turret goes this far ahead along the aim (or nearer, down to TURRET_TOUCH_MIN, in steps). */
export const TURRET_TOUCH_RANGE = 120;
export const TURRET_TOUCH_MIN = 30;
export const TURRET_TOUCH_STEP = 10;

/** Built walls: bought in the pause shop and placed at once, at most BUILT_WALL_MAX standing per player. */
export const WALL_PRICE = 200;
/** Bringing a teammate who is out back into the paused run. */
export const REVIVE_PRICE = 10_000;
/** Pause shop: the price of getting back each missing life. */
export const RESTORE_PRICE = 1_000;
export const BUILT_WALL_LENGTH = 160;
export const BUILT_WALL_THICKNESS = 20;
export const BUILT_WALL_HP = 10;
export const BUILT_WALL_MAX = 2;
/** A built wall keeps this far from every other wall and turret. */
export const BUILT_WALL_GAP = 2;
/** Start presses are ignored this long after the shop opens (0.5 s). */
export const SHOP_INPUT_GUARD_TICKS = TICKS_PER_SECOND / 2;

/** Most players a group can have connected at once. */
export const MAX_GROUP_PLAYERS = 4;
/** Each player beyond the first adds this share of a wave's enemies and its boss's health. */
export const EXTRA_PLAYER_SCALE = 0.5;
/** Group runs start the players spread on a circle of this radius around the arena centre. */
export const PLAYER_START_SPREAD = 60;
