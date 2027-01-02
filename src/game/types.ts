import type { ArmourKind, CraftedKind, GearSlot, ItemKind, Material, WeaponKind } from '../adventure/room';

/** An adventure ends `complete` when everyone alive has reached the exit, or `lost` when nobody is alive. */
export type Phase = 'start' | 'playing' | 'shop' | 'complete' | 'lost';

/** Solo: one player in the browser, as always. Group: up to 4 players, run by the game server. */
export type GameMode = 'solo' | 'group';

/** Survival: waves and a shop. Adventure: a world of rooms with an exit (see `src/adventure/`). */
export type GameKind = 'survival' | 'adventure';
/** How hard an adventure is (see `src/adventure/difficulty.ts`). */
export type Difficulty = 'easy' | 'medium' | 'hard';
/** A player's class in an adventure (see `src/adventure/arms.ts`). */
export type PlayerRole = 'hunter' | 'mage' | 'warrior';

/** Which map a run is played on (see `maps.ts`). */
export type MapId = 'classic' | 'divide' | 'ruins' | 'canyon' | 'fortress';
/** Where the game takes place: a map, or the adventure's rooms, which nobody can choose as a map. */
export type PlaceId = MapId | 'world';

export interface Vec {
  x: number;
  y: number;
}

/** Input for one tick. `action`, the shop keys and `reset` are true only on the tick their key was pressed. */
export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  action: boolean;
  /** Space is held (firing). Enter does not fire. */
  fire: boolean;
  /**
   * Touch auto-fire is on: while the aim stick isn't pushed (`aimDir` unset), the character aims at
   * the nearest enemy or boss and fires; with none in the arena it holds fire.
   */
  autoFire: boolean;
  /** Last known cursor position over the game, in arena units; null until the cursor has been over it. */
  aim: Vec | null;
  /** Shop: buy the next Extra Life level (key 1). */
  buy1: boolean;
  /** Shop: buy the next Movement Speed level (key 2). */
  buy2: boolean;
  /** Shop: buy the next Attack Speed level (key 3). */
  buy3: boolean;
  /** Shop: buy the next Piercing level (key 4). */
  buy4: boolean;
  /** Shop: buy the next cannon (key 5). */
  buy5: boolean;
  /** Shop: buy the next Cannon Speed level (key 6). */
  buy6: boolean;
  /** Shop: buy a turret (key 7). */
  buy7: boolean;
  /** Pause shop: buy a wall and start placing it (key 8). */
  buy8: boolean;
  /** Group's pause shop: revive the teammate who has been out longest (key 9). */
  buy9: boolean;
  /** Pause shop: get back all your missing lives (key 0). */
  buy0: boolean;
  /** During a run: start or stop placing a turret (key 3). */
  turret: boolean;
  /** During a run (touch): place a turret at once, ahead along the aim. */
  turretTap: boolean;
  /** Wall placement: turn the wall (R or a right-click). */
  rotate: boolean;
  /** Placement: put the turret or wall at `aim` (a fresh click, or the finger lifted). */
  place: boolean;
  /** Shop: open or close the cannon layout popup (key C). */
  layout: boolean;
  /** Shop after a run: open or close the "Choose map" popup (key M). */
  mapMenu: boolean;
  /** Group's shop after a run: switch teleport mode on or off (key T). */
  teleport: boolean;
  /** Shop: close the cannon layout popup (Esc). */
  close: boolean;
  /** The primary mouse button is held (used to drag cannons in the popup). */
  pointerDown: boolean;
  /** Shop: reset progress (key R; needs a second press to confirm). */
  reset: boolean;
  /**
   * Touch movement stick: direction and strength, length 0–1 (1 = full speed). When set with a length
   * above 0 it is used instead of the movement keys. Absent or null: the keys decide.
   */
  move?: Vec | null;
  /** Touch aim stick: the direction to aim along, used instead of the cursor. Absent or null: the cursor decides. */
  aimDir?: Vec | null;
  /** Throw a grenade (key 1 or the touch button); read only during a run. */
  grenade: boolean;
  /** Fire the laser (key 2 or the touch button); read only during a run. */
  laser: boolean;
  /** Dash (key Q or the touch button); read only in an adventure. */
  dash: boolean;
  /** The skill of one's class (key F or the touch button); read only in an adventure. */
  skill: boolean;
  /** Pause the run into the shop (key P or the touch button); in the pause shop it resumes (or marks ready). */
  pause: boolean;
  /** What to drop in a group's adventure, in order. Absent: nothing. */
  drop?: Drop[];
  /** What to do with gear and weapons in an adventure, in order (see `src/adventure/gear.ts`). Absent: nothing. */
  gear?: string[];
}

/** The number of an item (see `src/adventure/carried.ts`) to drop, or some coins. */
export type Drop = number | 'coins';

/** Long-term progress that survives runs and page reloads. */
export interface Progress {
  coins: number;
  /** Movement Speed upgrade level, 0–5. */
  speedLevel: number;
  /** Attack Speed upgrade level, 0–5. */
  fireLevel: number;
  /** Piercing upgrade level, 0–3. */
  pierceLevel: number;
  /** Cannon Speed upgrade level, 0–4: how often the cannons fire. */
  cannonSpeedLevel: number;
  /** Angle of each owned cannon from the aim, clockwise on screen, in degrees (15–345, steps of 15). Length 0–4. */
  cannons: number[];
  /** Turrets held in solo, 0–TURRET_MAX_HELD (a group's members hold their own in `Member.turrets`). */
  turrets: number;
  /** Extra Life level, 0–LIFE_MAX_LEVEL: every run starts with 1 + this many lives. */
  lifeLevel: number;
}

export interface Player extends Vec {
  shielded: boolean;
  /** Adventure: ticks until the shield power has the shield ready again; 0 while it is ready or not owned. */
  shieldTicks: number;
  /** Ticks of post-shield invulnerability left. */
  invulnerableTicks: number;
  /** Ticks of Rapid Fire left; active while > 0. */
  rapidFireTicks: number;
  /** Ticks of Speed Boost left; active while > 0. */
  speedBoostTicks: number;
}

/** Someone gone from an adventure, as they were; `slot` is a number of their own. */
export interface Away {
  member: Member;
  /** Ticks until the others get what they may need of theirs; 0 once they have. */
  ticks: number;
}

/** One player of the run: their character, their own gun state and their own shop screen state. */
/** What a skill point can go into. */
export type Stat = 'attacks' | 'speed' | 'mana' | 'lives';

export interface Member extends Player {
  /** 1–4; picks the colour tint. Solo is always slot 1. */
  slot: number;
  /** Shown on the name tag and in the player list ('' in solo). */
  name: string;
  /** Playing in the current or last run (false for a member who joined during it and watches). */
  inRun: boolean;
  /** Hit during this run: removed from the arena until revived or the next run. */
  out: boolean;
  /** The run tick they went out on (the longest out is revived first), or null while not out. */
  outTick: number | null;
  /** Group shop: has pressed Space to start the next run. */
  ready: boolean;
  /** Unit vector this player is aiming along. */
  aimDir: Vec;
  /**
   * Ticks until this player's gun can fire again. Whole numbers at rank 0; with a rank bonus the
   * interval is fractional and the remainder carries over to the next shot.
   */
  fireCooldownTicks: number;
  /** Grenades held, 0–GRENADE_MAX_HELD; every run starts with none. */
  grenades: number;
  /** Lasers held, 0–LASER_MAX_HELD; every run starts with none. */
  lasers: number;
  /** Account rank 0–10 (0 for guests): ×(1 + 0.03 × rank) movement speed and fire rate. Changes only between runs. */
  rank: number;
  /** Main-gun shots this player fired this run; drives Piercing and the cannons. */
  shotsFired: number;
  /** True after the first R press in the shop; a second press resets progress (solo only). */
  resetArmed: boolean;
  /** Shop: whether this player's cannon layout popup is open. */
  layoutOpen: boolean;
  /** Shop after a run: whether this player's "Choose map" popup is open. */
  mapMenuOpen: boolean;
  /** Popup: index of the cannon being dragged, or null. */
  dragCannon: number | null;
  /** Popup: an angle changed during the current drag (save on release). */
  dragChanged: boolean;
  /** Pointer state on the previous tick, so a press can be told from a hold. */
  pointerWasDown: boolean;
  /** Turrets this member holds in a group, 0–TURRET_MAX_HELD (solo uses `Progress.turrets`). */
  turrets: number;
  /** Lives held this run, counting the current one: a hit costs one while 2 or more are left. */
  lives: number;
  /** Adventure: the most lives they can have now, which every extra life raises (Survival's maximum is `maxLives`). */
  fullLives: number;
  /** Kills this run since the last life from kills; reaching `killsPerLife(wave)` gives a life. */
  killsTowardLife: number;
  /** Waves passed this run since the last wave refill (0–4); the 5th gives a life. */
  wavesTowardLife: number;
  /** What this member is placing: a turret (during a run) or a wall (in the pause shop), or nothing. */
  placing: 'turret' | 'wall' | null;
  /** Adventure: the teleport they arrived on and haven't left yet, which doesn't take them back; else null. */
  arrivedOn: string | null;
  /** Adventure, in rooms with ice: how fast they move, in units per second, or null while they stand (see `src/adventure/ground.ts`). */
  glide: Vec | null;
  /** Adventure: the block they walk against (its puzzle and its place there), which way, and for how many ticks already. */
  pushing?: { puzzle: number; block: number; dx: number; dy: number; ticks: number } | null;
  /** Adventure: the dash they are in, with its direction (length 1), or null; and ticks until the next one. */
  dash: (Vec & { ticks: number }) | null;
  dashWait: number;
  /** Adventure: how hot they are, from 0 to 100 (see `src/adventure/heat.ts`). */
  heat: number;
  /** Adventure: what they carry, as numbers in the world's list of items. */
  items: number[];
  /** Adventure: their class, and the weapon in their hands. */
  role: PlayerRole;
  weapon: WeaponKind;
  /** Adventure: what they wear in each slot (it is also in `items`), and the numbers of the upgrades in each weapon (these aren't). */
  worn: Partial<Record<GearSlot, ItemKind>>;
  fitted: Partial<Record<WeaponKind, number[]>>;
  /** Adventure: their coins (Survival's are in the wallet, `Progress.coins`). */
  purse: number;
  /** Adventure: what they have made of the group's materials (see `src/adventure/crafting.ts`). */
  crafted: CraftedKind[];
  /** Adventure: how many upgrade gems they have put into which weapon or piece of armour. */
  gems: Partial<Record<WeaponKind | ArmourKind, number>>;
  /** Adventure: what is merged into which piece of their class's armour (see `src/adventure/merging.ts`). It isn't in `items`, and stays theirs without the piece. */
  merged: Partial<Record<ArmourKind, ItemKind>>;
  /** Adventure: the kinds of gear they have dropped, which never again fill their lives when picked up. */
  shed: ItemKind[];
  /** Adventure: ticks until their laser bot, blast wave and ring cannon are ready again. */
  botTicks: number;
  blastTicks: number;
  ringTicks: number;
  /** Adventure: when a hit in a practice room last cost them nothing (in `runTicks`), or null. */
  sparedTick: number | null;
  /** Adventure, alone: when a heart last brought them back (in `runTicks`), or null. */
  savedTick: number | null;
  /** Adventure: their level, and how many skill points they have put into what (see `src/adventure/levels.ts`). */
  level: number;
  points: Record<Stat, number>;
  /** Adventure: their mana, in parts (see `src/adventure/skills.ts`), and ticks until they can use their skill again. */
  mana: number;
  skillTicks: number;
  /** Adventure: what didn't work last and when (in `runTicks`): a skill without enough mana, or a potion with nothing missing. */
  denied: { what: 'skill' | 'lives' | 'mana'; tick: number } | null;
  /** The wall being placed stands upright (20 wide, 160 tall) instead of lying. */
  wallVertical: boolean;
}

/** A placed turret: draws enemies to itself and shoots at them until its HP run out. */
export interface Turret extends Vec {
  hp: number;
  /** Slot of the member who placed it. */
  owner: number;
  /** Ticks until it can fire again. */
  cooldownTicks: number;
  /** Ticks the boss has touched it since its last HP loss to the boss. */
  bossTouchTicks: number;
  /** Adventure: the item it was placed from. */
  item?: number;
}

/** 1 = red (1 hit) … 4 = white (4 hits). Radius and colour follow from the tier. */
export type EnemyTier = 1 | 2 | 3 | 4;

/** What an enemy of an adventure has on top. */
export interface PlacedFoe {
  /** Its number in the world's list of enemies. */
  id?: number;
  /** The number of its room, for one that a boss brought: its own number isn't in the list. */
  room?: number;
  /** It has noticed a player or was hit; until then it stands still. */
  awake?: boolean;
  /** One of a kingdom's own enemies (`adventure/kingdomEnemies.ts`, `frostEnemies.ts`): runners and snowballs are among the enemies, the others among the shooters. */
  kind?: KingdomKind;
  /** A player's blast wave is pushing it: the direction (length 1), and for how long. */
  push?: Vec & { ticks: number };
  /** Frost rounds have hit it: it walks slowly for so many ticks. */
  slow?: number;
}
export type KingdomKind = 'runner' | 'sentry' | 'bomber' | 'snowball' | 'small-snowball' | 'guard' | 'mage' | 'hound' | 'spitter' | 'golem';

export interface Enemy extends Vec, PlacedFoe {
  tier: EnemyTier;
  /** A small snowball that has just appeared: ticks until it can hurt players. */
  harmless?: number;
}

export interface Bullet extends Vec {
  /** Velocity in arena units per second, fixed when fired. */
  vx: number;
  vy: number;
  /** Damage left to deal: 1 for a normal bullet, 2 for a piercing one. Removed at 0. */
  damage: number;
  /** Slot of the player whose gun, cannon or turret fired it: its kills count for them. */
  owner?: number;
  /** Adventure: how many walls it still bounces off, and whether it slows down whoever it hits (`adventure/frostPowers.ts`). */
  bounces?: number;
  frost?: boolean;
  /** Adventure: the fourth shot of someone with a Power core. */
  strong?: boolean;
  /** Adventure: a ball of this weapon, or the gust of a stab, which only hits targets. */
  arm?: WeaponKind | 'gust';
}

/** The boss of a boss wave: a big, slow circle with health points instead of a tier. */
export interface Boss extends Vec, PlacedFoe {
  hp: number;
  maxHp: number;
  /** Ticks until its next volley, or an arena boss's next attack. */
  shotTicks: number;
  /** An arena's boss: the attack it is making. */
  attack?: BossAttack | null;
  /** The main boss: lasers that it fires during another attack. */
  lasers?: BossAttack | null;
  /** The main boss: which of its attacks comes next. */
  next?: number;
  /** Adventure: it has called its room's other enemies. */
  called?: boolean;
  /** It has had half its health or less in this fight: ground that waited for that is there. */
  weakened?: boolean;
  /** The Frost King, once he is weakened: where his shield looks, and for how many ticks it is down. */
  facing?: number;
  shieldDown?: number;
  /** An arena's boss: the crowd of this fight has come. */
  crowded?: boolean;
  /** An arena's boss: how long it has been awake, all the damage dealt to it in this fight, and the power-ups left for that. */
  awakeTicks?: number;
  dealt?: number;
  given?: number;
}

/** Lasers, or what `what` says. */
export interface BossAttack {
  /** Ticks left of it, or of the stage of a charge. */
  ticks: number;
  /** Where the middle laser or the charge points. */
  angle: number;
  what?: 'wave' | 'charge' | 'ice-walls' | 'blizzard' | 'volcanoes' | 'rocks';
  /** A charge: how far it has got, and where it ends. */
  stage?: 'marked' | 'running' | 'stunned';
  to?: Vec;
  /** How many more charges or rings follow. */
  left?: number;
}

/** A blast wave: a ring growing from where it began. */
export interface BlastWave extends Vec {
  radius: number;
  /** A bomber's: it is gone when it is this big. */
  reach?: number;
  /** The directions in which players have deflected it, and the slots of those who have. */
  gone?: DirectionRange[];
  by?: number[];
}

/** From one direction of a ring up to and with another (see `RING_DIRECTIONS` in `src/adventure/waveBoss.ts`). */
export type DirectionRange = [from: number, to: number];

/** A part of a boss's ring that a player has thrown back: it closes in on the boss. */
export interface ThrownRing extends Vec {
  radius: number;
  parts: DirectionRange[];
  /** What the boss loses when it arrives. */
  damage: number;
  owner: number;
}

/** A player's blast wave: a ring that hurts enemies. */
export interface PlayerWave extends Vec {
  radius: number;
  /** The slot of whoever sent it. */
  owner: number;
  /** The numbers of the enemies it has reached. */
  hit: number[];
  /** Its owner's extra damage, for what it deflects. */
  extra?: number;
  /** The wave of a ball that has hit something: how far it grows and what it deals. It pushes and deflects nothing. */
  burst?: { reach: number; damage: number; arm: WeaponKind };
}

/** A warrior's stab. It hits in the tick in which it is made, and is seen for a moment. */
export interface Stab extends Vec {
  /** The direction, length 1. */
  dx: number;
  dy: number;
  arm: WeaponKind;
  damage: number;
  owner: number;
  ageTicks: number;
  strong?: boolean;
  /** A warrior's skill: all around them, and farther than some weapons reach. */
  whirl?: true;
}

/** A laser bot's shot, for drawing. */
export interface BotShot {
  from: Vec;
  to: Vec;
  ageTicks: number;
}

/** A called enemy that is about to appear at its place. */
export interface ComingFoe {
  /** Its number in the world's list of enemies, or a new one with everything else about it: a boss brings it. */
  id: number;
  ticks: number;
  kind?: 'chaser' | 'runner' | 'shooter' | 'bomber' | 'sentry';
  room?: number;
  x?: number;
  y?: number;
}

/** A shot fired by the boss; flies straight until it leaves the arena. */
export interface BossShot extends Vec {
  vx: number;
  vy: number;
}

/** A slow enemy that walks at the players and fires slow shots at them. */
export interface Shooter extends Vec, PlacedFoe {
  /** Bullet hits it can still take. */
  hp: number;
  /** Ticks until its next shot. */
  shotTicks: number;
  /** A sentry aiming or firing its laser, a bomber about to explode or a fire spitter about to spit: the ticks left of it. */
  attack?: { ticks: number; angle: number } | null;
  /** An ice guard: the direction it looks in, and for how many ticks its shield is down. */
  facing?: number;
  shieldDown?: number;
}

/** A shooter's shot: its position is the head of a short segment trailing back along its velocity. */
export interface ShooterShot extends Vec {
  vx: number;
  vy: number;
  /** A splinter of one of the Frost King's walls; only drawn differently. */
  shard?: true;
  /** A fireball: the same. */
  fire?: true;
}

export type PickupKind = 'shield' | 'rapidFire' | 'speed' | 'grenade' | 'laser';

/** A thrown grenade: flies in a straight line from `from` to `to`, then explodes there. */
export interface ThrownGrenade extends Vec {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ageTicks: number;
  /** Slot of the player who threw it: its kills count for them. */
  owner?: number;
}

/** A wall: an axis-aligned rectangle with its top-left corner at (x, y). Nothing passes through it. */
export interface Wall {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A wall a player placed: blocks movement like a wall, but enemy shots wear it down. */
export interface BuiltWall extends Wall {
  hp: number;
  /** Slot of the member who placed it. */
  owner: number;
}

/** A grenade blast that just happened; kept briefly so it can be drawn. No effect on play. */
export interface Blast extends Vec {
  ageTicks: number;
}

/** A laser that just fired: beams from where its player stood to everything it hit. Drawing only. */
export interface LaserBeam extends Vec {
  targets: Vec[];
  ageTicks: number;
}

export interface Pickup extends Vec {
  kind: PickupKind;
  /** Ticks since the pickup appeared. */
  ageTicks: number;
}

/** An adventure's item lying where a player left it. */
export interface DroppedItem extends Vec {
  item: number;
  /** The slot of the member who died with it: they get it back when the group continues from a checkpoint. */
  from?: number;
  /** The slot of the member who dropped it and hasn't gone away from it yet: until then they don't pick it up. */
  by?: number;
}

/** Dynamite burning in an adventure. */
export interface Fuse extends DroppedItem {
  /** Ticks until it explodes. */
  ticks: number;
}

/** Coins on the ground of an adventure. */
export interface CoinPile extends Vec {
  value: number;
  /** The slot of the member who died with them, or who dropped them, as for an item. */
  from?: number;
  by?: number;
}

/** A block where it counts now. While `ticks` are left it is still on its way there from a square further back: `dx`, `dy` is the way it was pushed. */
export interface BlockState extends Vec {
  dx?: number;
  dy?: number;
  ticks?: number;
}

/** What has changed in a puzzle; what isn't there is as at first. */
export interface PuzzleState {
  /** Its number in the world's list. */
  puzzle: number;
  /** So many of its plates are lit, in their order. */
  lit?: number;
  /** For each of its targets the `runTicks` at which it goes out; 0: it hasn't been hit. */
  until?: number[];
  /** All its blocks, once one has been moved. */
  blocks?: BlockState[];
}

/** A plate of breaking ice that isn't whole: cracked at first, then a hole. */
export interface Crack {
  /** Its number in the world's list of plates. */
  plate: number;
  /** Since somebody stepped on it. */
  ticks: number;
}

/** One of the Frost King's walls: marked at first, then it stands, then it shatters. */
export interface IceWall extends Wall {
  /** Since it was marked. */
  ticks: number;
}

/** A circle of a frost mage, the Frost King, a volcano or the Volcano King: marked at first, then snow or lava. */
export interface FrostCircle extends Vec {
  /** Since it was marked. */
  ticks: number;
  /** It leaves lava instead of snow, for so many ticks. */
  fire?: number;
  /** One of the Volcano King's volcanoes: it throws fireballs meanwhile. */
  volcano?: true;
}

/** A fight under way in a room whose enemies come in waves. */
export interface Fight {
  /** The number of the room. */
  room: number;
  /** The wave that is there or marked, from 1. */
  wave: number;
}

export interface GameState {
  mode: GameMode;
  game: GameKind;
  /** Adventure: chosen before it began, and kept when it starts again. */
  difficulty: Difficulty;
  /** The map being played now: the chosen one, or in teleport mode wherever the group has got to. */
  mapId: PlaceId;
  /** The map runs start on, as chosen in the lobby or shop (saved with a group). */
  chosenMapId: MapId;
  /** Group setting: each defeated boss sends the group to another random map. Always false in solo. */
  teleportMode: boolean;
  /** Where the group goes when the next wave starts (a boss was just defeated), or null. */
  teleportTo: MapId | null;
  phase: Phase;
  /** Seeded RNG state (mulberry32). */
  rng: number;
  /** Ticks elapsed in the current run. */
  runTicks: number;
  wave: number;
  /** Ticks elapsed in the current wave. */
  waveTicks: number;
  score: number;
  /** Every player, in slot order of joining. Solo has exactly one. Inputs to `step` follow this order. */
  players: Member[];
  /** Adventure: players who are gone and can come back (see `src/adventure/away.ts`). */
  away: Away[];
  /** In a browser: the names of those who went only just now. */
  awayNames?: string[];
  /** How many players started this run (P); fixed for the run, it scales the waves. */
  runPlayerCount: number;
  enemies: Enemy[];
  /** Survival's boss, while one is alive (boss waves only). In an adventure null, except in one room's part of it. */
  boss: Boss | null;
  /** Adventure: every boss that isn't defeated, at most one per room. */
  bosses: Boss[];
  /** Adventure: blast waves on their way. */
  waves: BlastWave[];
  /** Adventure: the players' own blast waves, and recent shots of their laser bots. */
  playerWaves: PlayerWave[];
  thrown: ThrownRing[];
  /** Adventure: the circles of frost mages (see `src/adventure/frostEnemies.ts`). */
  frost: FrostCircle[];
  /** Adventure: the Frost King's walls, marked or standing (see `src/adventure/iceWalls.ts`). */
  iceWalls: IceWall[];
  botShots: BotShot[];
  /** Adventure: warriors' stabs, for a moment. */
  stabs: Stab[];
  /** Adventure: called enemies about to appear. */
  coming: ComingFoe[];
  /** Adventure: the number the next enemy that a boss brings gets, and the arenas and fight rooms (by room number) that are won. */
  nextFoe: number;
  beaten: number[];
  /** Adventure: the rooms of the checkpoints up to the last one that was reached by arriving, by number, in that order. */
  reached: number[];
  /** Adventure: the arena with a living boss that someone entered last, by room number, or null once a checkpoint was reached since: the group continues right before it. */
  facing: number | null;
  /** Adventure: how often the group has continued (see `src/adventure/checkpoints.ts`). */
  continues: number;
  /** Adventure: fights under way in rooms whose enemies come in waves. */
  fights: Fight[];
  /** Adventure: what has been seen of each room (see `src/adventure/explored.ts`). */
  explored: string[];
  /** Adventure: coins on the ground. */
  coins: CoinPile[];
  /** Adventure, with half coins: the last odd amount was rounded up, so the next one is rounded down. */
  roundedUp: boolean;
  /** Adventure, with open rooms: the enemies of fight rooms, as numbers in the world's list, that have left their coins. */
  paid: number[];
  bossShots: BossShot[];
  /** Shooters of the current wave (from wave 3). */
  shooters: Shooter[];
  /** Shooter shots in flight; they outlive their shooter and the wave. */
  shooterShots: ShooterShot[];
  /** Boss kill bonus points earned this run. */
  bossBonus: number;
  pickup: Pickup | null;
  /** Grenades in flight. */
  grenades: ThrownGrenade[];
  /** Recent grenade blasts, for drawing. */
  blasts: Blast[];
  /** Recent laser shots, for drawing. */
  laserBeams: LaserBeam[];
  /** This wave's walls (wall waves only; empty otherwise). */
  walls: Wall[];
  /** Turrets standing in this run. */
  turrets: Turret[];
  /** Walls the players placed in this run; the list is replaced (never resized in place) when one comes or goes. */
  builtWalls: BuiltWall[];
  /** Adventure: the items that aren't at their first place any more, as numbers in the world's list. */
  taken: number[];
  /** Adventure: items left on the ground by players who went away. */
  dropped: DroppedItem[];
  /** Adventure: the doors, cracked walls and gates that are open, as numbers in the world's list of gates. */
  opened: number[];
  /** Adventure: the materials that the group has found. */
  stock: Record<Material, number>;
  /** Adventure: puzzles somebody has begun, and the blocks of solved ones (see `src/adventure/puzzles.ts`). */
  puzzles: PuzzleState[];
  /** Adventure: the levers that aren't as at first, as numbers in the world's list. */
  levers: number[];
  /** Adventure: burning dynamite. */
  fuses: Fuse[];
  /** Adventure: the plates of breaking ice that aren't whole. */
  cracks: Crack[];
  /** Ticks since the last pickup spawn check. */
  pickupTimerTicks: number;
  bullets: Bullet[];
  /** Bullet hits on enemies this run (knock-downs and kills); each scores SCORE_PER_HIT. */
  hits: number;
  progress: Progress;
  /** Bumped on every change to `progress`, so the browser layer knows when to save. */
  progressRevision: number;
  /** Coins the last run added to the wallet, for the shop screen. */
  lastRunCoins: number;
  /** The run is paused into the shop (phase stays 'playing'): no game time passes until it resumes. */
  paused: boolean;
  /** The part of this run's score already banked into the wallet (by pausing), so nothing is banked twice. */
  bankedScore: number;
  /** Ticks since the shop, or the adventure's complete or lost screen, opened (screen time, not game time). */
  shopTicks: number;
  /** Only in one room's part of an adventure (see `src/adventure/enemies.ts`): the room, which paths then stay in. */
  room?: Wall & { waves?: number; practice?: boolean };
  /** …and whether its enemies walk as far as those of a fight room. */
  walkFar?: boolean;
}

export const NO_INPUT: Readonly<InputState> = Object.freeze({
  up: false,
  down: false,
  left: false,
  right: false,
  action: false,
  fire: false,
  autoFire: false,
  aim: null,
  buy1: false,
  buy2: false,
  buy3: false,
  buy4: false,
  buy5: false,
  buy6: false,
  buy7: false,
  buy8: false,
  buy9: false,
  buy0: false,
  turret: false,
  turretTap: false,
  rotate: false,
  place: false,
  layout: false,
  mapMenu: false,
  teleport: false,
  close: false,
  pointerDown: false,
  reset: false,
  move: null,
  aimDir: null,
  grenade: false,
  laser: false,
  dash: false,
  skill: false,
  pause: false,
});
