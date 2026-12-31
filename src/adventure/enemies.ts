/**
 * An adventure's enemies: they wait until they notice someone, stay in their room, and are back at their places
 * when nobody is left there. How they move, shoot and find their way is Survival's own code: each room with a
 * player is handed to it as a game of its own (`roomView`).
 */
import { BOSS_RADIUS, BOSS_SHOT_INTERVAL_TICKS, BOSS_SHOT_RADIUS, PLAYER_RADIUS, SHOOTER_FIRST_SHOT_MAX_TICKS, SHOOTER_FIRST_SHOT_MIN_TICKS, SHOOTER_RADIUS } from '../game/constants';
import { updateBoss } from '../game/boss';
import { enemyRadius, moveEnemies } from '../game/enemies';
import { clamp, distance } from '../game/math';
import { activePlayers, isActive } from '../game/members';
import { updateShooters } from '../game/shooters';
import { updateTurrets } from '../game/turrets';
import type { EnemyTier, GameState, Member, PlacedFoe, Vec } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { closedGates, DOOR_HINT_REACH, open } from './items';
import { theWorld } from './theWorld';
import { type Room, roomAt, roomWallsWith, type World } from './world';

/** An enemy notices a player this close to it with nothing in between. */
export const NOTICE_RANGE = 400;
/** The Survival wave whose speeds enemies have here: chasers 120 units per second, shooters 72. */
const SPEED_WAVE = 3;

type Foe = Vec & PlacedFoe;

/** Ticks until a shooter's first shot once it is awake: 1–3 s, told from its number so that every copy of the game agrees. */
const firstShot = (id: number) => SHOOTER_FIRST_SHOT_MIN_TICKS + ((id * 47) % (SHOOTER_FIRST_SHOT_MAX_TICKS - SHOOTER_FIRST_SHOT_MIN_TICKS + 1));

/** Every enemy of the world at its first place, waiting, with all its hits. */
export function placeEnemies(state: GameState): void {
  state.enemies = [];
  state.shooters = [];
  state.boss = null;
  state.shooterShots = [];
  state.bossShots = [];
  theWorld()?.enemies.forEach(({ kind, hits, x, y }, id) => {
    const foe = { x, y, id, awake: false };
    if (kind === 'chaser') state.enemies.push({ ...foe, tier: hits as EnemyTier });
    else if (kind === 'shooter') state.shooters.push({ ...foe, hp: hits, shotTicks: firstShot(id) });
    else state.boss = { ...foe, hp: hits, maxHp: hits, shotTicks: BOSS_SHOT_INTERVAL_TICKS };
  });
}

const allFoes = (state: GameState): Foe[] => [...state.enemies, ...state.shooters, ...(state.boss ? [state.boss] : [])];
const roomOf = (world: World, foe: PlacedFoe): number => world.enemies[foe.id ?? -1]?.room ?? -1;

/** How many enemies of a room (by number) are left. */
export function enemiesLeft(state: GameState, room: number): number {
  const world = theWorld();
  return world ? allFoes(state).filter((foe) => roomOf(world, foe) === room).length : 0;
}

/** Back to its place, to wait again. */
function goHome(world: World, foe: Foe & { shotTicks?: number }): void {
  const home = world.enemies[foe.id ?? -1];
  if (!home) return;
  foe.x = home.x;
  foe.y = home.y;
  foe.awake = false;
  if (home.kind !== 'chaser') foe.shotTicks = home.kind === 'boss' ? BOSS_SHOT_INTERVAL_TICKS : firstShot(foe.id!);
}

const inside = (room: Room, p: Vec, margin = 0) => p.x >= room.x + margin && p.x <= room.x + room.w - margin && p.y >= room.y + margin && p.y <= room.y + room.h - margin;

/**
 * Once per tick, after the players: enemies notice players, chase them and shoot, and turrets shoot back, in each
 * room with a living player; all other rooms are quiet. Without `volleys` the boss holds its fire (a browser
 * running ahead can't know the random spread).
 */
export function updateEnemies(state: GameState, volleys: boolean): void {
  const world = theWorld();
  if (!world) return;
  const living = activePlayers(state);
  const busy = new Set(living.flatMap((m) => roomAt(world, m) ?? []));
  for (const foe of allFoes(state)) if (!busy.has(world.rooms[roomOf(world, foe)]!)) goHome(world, foe);
  // Between rooms there is no room: a shot that left its own is gone too.
  const inBusyRoom = (p: Vec) => {
    const room = roomAt(world, p);
    return room !== undefined && busy.has(room);
  };
  state.shooterShots = state.shooterShots.filter(inBusyRoom);
  state.bossShots = state.bossShots.filter(inBusyRoom);
  for (const room of busy) updateRoom(state, world, room, living, volleys);
}

function updateRoom(state: GameState, world: World, room: Room, living: readonly Member[], volleys: boolean): void {
  const index = world.rooms.indexOf(room);
  const here = (p: Vec) => inside(room, p);
  const ofRoom = (foe: PlacedFoe) => roomOf(world, foe) === index;
  const enemies = state.enemies.filter(ofRoom);
  const shooters = state.shooters.filter(ofRoom);
  const boss = state.boss && ofRoom(state.boss) ? state.boss : null;
  const turrets = state.turrets.filter(here);
  const shooterShots = state.shooterShots.filter(here);
  const bossShots = state.bossShots.filter(here);
  if (enemies.length + shooters.length + shooterShots.length + bossShots.length === 0 && !boss) return;

  const walls = roomWallsWith(world, index, state.opened);
  const players = living.filter(here);
  for (const foe of [...enemies, ...shooters, ...(boss ? [boss] : [])]) {
    foe.awake ||= players.some((m) => distance(m, foe) <= NOTICE_RANGE && clearLine(walls, m, foe));
  }

  /** The room as a game of its own. The things in its lists are the state's own; the lists are put back below. */
  const view: GameState = {
    ...state,
    room,
    wave: SPEED_WAVE,
    walls,
    builtWalls: [],
    players,
    turrets,
    enemies: enemies.filter((e) => e.awake),
    shooters: shooters.filter((e) => e.awake),
    boss: boss?.awake ? boss : null,
    shooterShots,
    bossShots,
  };
  moveEnemies(view);
  updateShooters(view);
  updateBoss(view, volleys);
  // Pressed against a wall next to the room's edge, an enemy could be pushed out over it.
  const keepIn = (foe: Vec, r: number) => {
    foe.x = clamp(foe.x, room.x + r, room.x + room.w - r);
    foe.y = clamp(foe.y, room.y + r, room.y + room.h - r);
  };
  for (const e of view.enemies) keepIn(e, enemyRadius(e.tier));
  for (const e of view.shooters) keepIn(e, SHOOTER_RADIUS);
  if (view.boss) keepIn(view.boss, BOSS_RADIUS);

  // Turrets shoot at everyone they see, awake or not.
  Object.assign(view, { enemies, shooters, boss });
  updateTurrets(view);
  state.rng = view.rng;
  state.enemies = state.enemies.filter((e) => !ofRoom(e) || view.enemies.includes(e));
  state.shooterShots = [...state.shooterShots.filter((s) => !here(s) && !shooterShots.includes(s)), ...view.shooterShots.filter(here)];
  state.bossShots = [...state.bossShots.filter((s) => !here(s) && !bossShots.includes(s)), ...view.bossShots.filter((s) => inside(room, s, BOSS_SHOT_RADIUS))];
  const destroyed = turrets.filter((t) => !view.turrets.includes(t));
  if (destroyed.length > 0) {
    state.turrets = state.turrets.filter((t) => !destroyed.includes(t));
    // Like dynamite, it can be found at its first place again.
    state.taken = state.taken.filter((i) => !destroyed.some((t) => t.item === i));
  }
}

/** Opens the doors of rooms whose enemies are all defeated. */
export function openClearedDoors(state: GameState): void {
  open(state, closedGates(state, (g) => g.opens === 'cleared' && enemiesLeft(state, g.room) === 0));
}

/** How many enemies are left behind the door for a cleared room next to the member, or null when there is no such door. */
export function clearedDoorHint(state: GameState, m: Member): number | null {
  if (!isActive(m)) return null;
  const [near] = closedGates(state, (g) => g.opens === 'cleared' && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_HINT_REACH);
  return near === undefined ? null : enemiesLeft(state, theWorld()!.gates[near]!.room);
}
