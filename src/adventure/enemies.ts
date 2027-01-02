/**
 * An adventure's enemies: they wait until they notice someone, stay in their room, and are back at their places
 * when nobody is left there. How they move, shoot and find their way is Survival's own code: each room with a
 * player is handed to it as a game of its own (`roomView`).
 */
import {
  BOSS_RADIUS, BOSS_SHOT_INTERVAL_TICKS, BOSS_SHOT_RADIUS, PLAYER_RADIUS, SHOOTER_FIRST_SHOT_MAX_TICKS, SHOOTER_FIRST_SHOT_MIN_TICKS, SHOOTER_RADIUS, TICKS_PER_SECOND,
} from '../game/constants';
import { updateBoss } from '../game/boss';
import { enemyRadius, moveEnemies } from '../game/enemies';
import { clamp, distance } from '../game/math';
import { activePlayers, isActive } from '../game/members';
import { updateShooters } from '../game/shooters';
import { updateBullets } from '../game/shooting';
import { updateTurrets } from '../game/turrets';
import type { Boss, ComingFoe, Enemy, EnemyTier, GameState, Member, PlacedFoe, Shooter, Vec } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { closedGates, DOOR_HINT_REACH, open } from './items';
import { updateLaserBoss } from './laserBoss';
import { updateChargeBoss } from './chargeBoss';
import { updateMainBoss } from './mainBoss';
import { keepIceWalls, updateFrostKing } from './frostKing';
import { blockWalls } from './blocks';
import { withIceWalls, withMoreWalls } from './iceWalls';
import { targetsIn } from './puzzles';
import { moveRunners, updateKingdomShooters, wakePacks } from './kingdomEnemies';
import { facingOnArrival, GUARD_WAITS_FACING, shieldStops } from './frostEnemies';
import { fullHealth, healEvery, restoreBoss, stayAwake } from './arena';
import { rulesOf } from './difficulty';
import { stillToCome } from './fights';
import { isBossKind, isSpecialKind } from './room';
import { theWorld } from './theWorld';
import { updateVolcanoKing } from './volcanoKing';
import { movePushed } from './weapons';
import { updateWaveBoss, moveWaves } from './waveBoss';
import { inRoomArea as inside, roomAt, roomWallsWith, type World } from './world';

/** An enemy notices a player this close to it with nothing in between. */
export const NOTICE_RANGE = 400;
/** The Survival wave whose speeds enemies have here: chasers 120 units per second, shooters 72. */
const SPEED_WAVE = 3;
/** How long marks show where called enemies are about to appear. */
export const COMING_TICKS = TICKS_PER_SECOND;

type Foe = Vec & PlacedFoe & { tier?: number; hp?: number };

/** Ticks until a shooter's first shot once it is awake: 1–3 s, told from its number so that every copy of the game agrees. */
const firstShot = (id: number) => SHOOTER_FIRST_SHOT_MIN_TICKS + ((id * 47) % (SHOOTER_FIRST_SHOT_MAX_TICKS - SHOOTER_FIRST_SHOT_MIN_TICKS + 1));

/** Numbers of enemies that a boss brings begin here, beyond the world's list. */
const FIRST_BROUGHT = 1000;

/** Puts an enemy of the world into the state, at its first place and with all its hits, or as many as it has left. */
export function placeFoe(state: GameState, world: World, id: number, awake: boolean, hits = world.enemies[id]!.hits): void {
  const { kind, x, y } = world.enemies[id]!;
  const foe = { x, y, id, awake };
  if (kind === 'chaser') state.enemies.push({ ...foe, tier: hits as EnemyTier });
  else if (kind === 'runner' || kind === 'snowball') state.enemies.push({ ...foe, kind, tier: hits as EnemyTier });
  else if (kind === 'shooter') state.shooters.push({ ...foe, hp: hits, shotTicks: firstShot(id) });
  else if (kind === 'sentry' || kind === 'bomber' || kind === 'mage' || kind === 'hound' || kind === 'spitter' || kind === 'golem') state.shooters.push({ ...foe, kind, hp: hits, shotTicks: firstShot(id) });
  else if (kind === 'guard') state.shooters.push({ ...foe, kind, hp: hits, shotTicks: 0, facing: awake ? facingOnArrival(state, foe) : GUARD_WAITS_FACING });
  else state.bosses.push({ ...foe, hp: hits, maxHp: hits, shotTicks: BOSS_SHOT_INTERVAL_TICKS, ...(isSpecialKind(kind) ? { awakeTicks: 0, dealt: 0, given: 0 } : {}) });
}

/** Where a called or brought enemy is about to appear. */
export const comingAt = (world: World, c: ComingFoe): Vec | undefined => (c.x !== undefined && c.y !== undefined ? { x: c.x, y: c.y } : world.enemies[c.id]);

/** A called enemy, or one that a boss brings, is there. */
function appear(state: GameState, world: World, c: ComingFoe, awake: boolean): void {
  if (c.kind === undefined) return placeFoe(state, world, c.id, awake);
  const foe = { ...comingAt(world, c)!, id: c.id, room: c.room, awake };
  const own = c.kind === 'chaser' || c.kind === 'shooter' ? {} : { kind: c.kind };
  if (c.kind === 'chaser' || c.kind === 'runner') state.enemies.push({ ...foe, ...own, tier: 1 } as Enemy);
  else state.shooters.push({ ...foe, ...own, hp: 1, shotTicks: firstShot(c.id) } as Shooter);
}

/** Every enemy of the world waiting at its first place, but for those a boss has to call or that come in waves. */
export function placeEnemies(state: GameState): void {
  state.enemies = [];
  state.shooters = [];
  state.boss = null;
  state.bosses = [];
  state.shooterShots = [];
  state.bossShots = [];
  state.waves = [];
  state.playerWaves = [];
  state.thrown = [];
  state.frost = [];
  keepIceWalls(state, () => false);
  state.botShots = [];
  state.stabs = [];
  state.coming = [];
  state.nextFoe = FIRST_BROUGHT;
  state.beaten = [];
  state.reached = [];
  state.fights = [];
  const world = theWorld();
  world?.enemies.forEach(({ appears, wave }, id) => {
    if (!appears && wave === null) placeFoe(state, world, id, false);
  });
  if (world) for (const boss of state.bosses.filter(isSpecialBoss)) boss.hp = boss.maxHp = fullHealth(state, world, boss);
}

/** Practice rooms that nobody is in are as new: whoever was defeated there is back. */
export function resetPractice(state: GameState): void {
  const world = theWorld();
  if (!world) return;
  world.rooms.forEach((room, index) => {
    if (!room.practice || activePlayers(state).some((m) => inside(room, m))) return;
    const ids = world.enemies.flatMap((e, id) => (e.room === index ? [id] : []));
    const there = new Map(allFoes(state).map((foe) => [foe.id, foe.tier ?? foe.hp]));
    if (ids.every((id) => there.get(id) === world.enemies[id]!.hits)) return;
    const stays = (foe: PlacedFoe) => !ids.includes(foe.id ?? -1);
    state.enemies = state.enemies.filter(stays);
    state.shooters = state.shooters.filter(stays);
    for (const id of ids) placeFoe(state, world, id, false);
  });
}

const allFoes = (state: GameState): Foe[] => [...state.enemies, ...state.shooters, ...state.bosses];
/** What tells an enemy's room, also one that is still to appear. */
export type Numbered = Pick<PlacedFoe, 'id' | 'room'>;
export const roomOf = (world: World, foe: Numbered): number => foe.room ?? world.enemies[foe.id ?? -1]?.room ?? -1;

/** How many enemies of a room (by number) are there or about to appear. */
export const enemiesThere = (state: GameState, world: World, room: number): number => [...allFoes(state), ...state.coming].filter((foe) => roomOf(world, foe) === room).length;

/** How many enemies of a room (by number) are left, with those of waves that haven't come yet. */
export function enemiesLeft(state: GameState, room: number): number {
  const world = theWorld();
  return world ? enemiesThere(state, world, room) + stillToCome(state, world, room) : 0;
}

/** Back to its place, to wait again. */
function goHome(world: World, foe: Foe & Partial<Pick<Boss, 'shotTicks' | 'attack' | 'lasers'>>): void {
  const home = world.enemies[foe.id ?? -1];
  if (!home) return;
  foe.x = home.x;
  foe.y = home.y;
  foe.awake = false;
  delete foe.push;
  delete foe.slow;
  if (foe.shotTicks !== undefined) foe.shotTicks = isBossKind(home.kind) ? BOSS_SHOT_INTERVAL_TICKS : firstShot(foe.id!);
  if (home.kind === 'guard') {
    Object.assign(foe, { facing: GUARD_WAITS_FACING, shotTicks: 0 });
    delete (foe as Partial<Shooter>).shieldDown;
  }
  if (isBossKind(home.kind)) { if (foe.attack) foe.attack = null; } else delete foe.attack;
  if (foe.lasers) foe.lasers = null;
}

/** Brought by a boss, or with a wave of a fight. */
const isBrought = (world: World, foe: Numbered) => foe.room !== undefined || (world.enemies[foe.id ?? -1]?.wave ?? null) !== null;

/**
 * Hands one room to Survival's code as a game of its own. The things in its lists are the state's own; what
 * `run` adds to the lists or takes from them is taken over.
 */
function inRoom(state: GameState, world: World, index: number, players: Member[], run: (view: GameState) => void): void {
  const room = world.rooms[index]!;
  const here = (p: Vec) => inside(room, p);
  const ofRoom = (foe: PlacedFoe) => roomOf(world, foe) === index;
  const boss = state.bosses.find(ofRoom) ?? null;
  const view: GameState = {
    ...state,
    room,
    wave: SPEED_WAVE,
    walls: withIceWalls(withMoreWalls(roomWallsWith(world, index, state.opened), blockWalls(state, index)), state.iceWalls.filter(here)),
    builtWalls: [],
    players,
    turrets: state.turrets.filter(here),
    enemies: state.enemies.filter(ofRoom),
    shooters: state.shooters.filter(ofRoom),
    boss,
    walkFar: boss !== null && isSpecialBoss(boss) && rulesOf(state).boss.walkFar,
    shooterShots: state.shooterShots.filter(here),
    bossShots: state.bossShots.filter(here),
    waves: state.waves.filter(here),
    thrown: state.thrown.filter(here),
    frost: state.frost.filter(here),
    iceWalls: state.iceWalls.filter(here),
    bullets: state.bullets.filter(here),
  };
  // Copies: some of that code takes things out of the lists themselves.
  const before = {
    enemies: [...view.enemies], shooters: [...view.shooters], turrets: [...view.turrets], shooterShots: [...view.shooterShots],
    bossShots: [...view.bossShots], bullets: [...view.bullets], waves: [...view.waves], thrown: [...view.thrown], frost: [...view.frost], iceWalls: [...view.iceWalls], boss: view.boss,
  };
  run(view);
  state.rng = view.rng;
  state.hits = view.hits;
  /** The list with this room's part as it is now. The order of the others stays. */
  const merged = <T>(all: T[], was: readonly T[], now: readonly T[]): T[] => {
    if (was.length === 0 && now.length === 0) return all;
    const old = new Set(was);
    return [...all.filter((x) => !old.has(x)), ...now];
  };
  state.enemies = merged(state.enemies, before.enemies, view.enemies);
  state.shooters = merged(state.shooters, before.shooters, view.shooters);
  state.turrets = merged(state.turrets, before.turrets, view.turrets);
  state.shooterShots = merged(state.shooterShots, before.shooterShots, view.shooterShots.filter(here));
  state.bossShots = merged(state.bossShots, before.bossShots, view.bossShots.filter((s) => inside(room, s, BOSS_SHOT_RADIUS)));
  state.bullets = merged(state.bullets, before.bullets, view.bullets);
  if (before.boss && !view.boss) {
    state.bosses = state.bosses.filter((b) => b !== before.boss);
    // Its waves are gone with it (its lasers belong to it).
    view.waves = [];
    view.thrown = [];
  }
  state.waves = merged(state.waves, before.waves, view.waves);
  state.thrown = merged(state.thrown, before.thrown, view.thrown);
  state.frost = merged(state.frost, before.frost, view.frost);
  state.iceWalls = merged(state.iceWalls, before.iceWalls, view.iceWalls);
}

/** The rooms with a living player, by number, and who is there. */
function busyRooms(state: GameState, world: World): Map<number, Member[]> {
  const rooms = new Map<number, Member[]>();
  for (const m of activePlayers(state)) {
    const index = world.rooms.indexOf(roomAt(world, m)!);
    if (index >= 0) rooms.set(index, [...(rooms.get(index) ?? []), m]);
  }
  return rooms;
}

/** Runs something for each room with a living player. */
export function inBusyRooms(state: GameState, run: (view: GameState) => void): void {
  const world = theWorld();
  if (!world) return;
  for (const [index, players] of busyRooms(state, world)) inRoom(state, world, index, players, run);
}

/**
 * Once per tick, after the players: enemies notice players, chase them and shoot, and turrets shoot back, in each
 * room with a living player; all other rooms are quiet. Without `starts` bosses begin no attack and hold their
 * fire (that is the server's to tell a browser running ahead).
 */
export function updateEnemies(state: GameState, starts: boolean): void {
  const world = theWorld();
  if (!world) return;
  const busy = busyRooms(state, world);
  const left = (foe: Numbered) => !busy.has(roomOf(world, foe));
  for (const foe of allFoes(state)) if (left(foe)) goHome(world, foe);
  for (const boss of state.bosses) if (left(boss) && isSpecialBoss(boss)) restoreBoss(boss, fullHealth(state, world, boss));
  // Those that a boss or a wave brought have no place to go back to.
  const stays = (foe: Numbered) => !(isBrought(world, foe) && left(foe));
  if (![...state.enemies, ...state.shooters, ...state.coming].every(stays)) {
    state.enemies = state.enemies.filter(stays);
    state.shooters = state.shooters.filter(stays);
    state.coming = state.coming.filter(stays);
  }
  for (const c of state.coming) c.ticks--;
  // Where nobody is, a called enemy is there at once, and waits.
  const here = state.coming.filter((c) => c.ticks <= 0 || !busy.has(roomOf(world, c)));
  if (here.length > 0) {
    state.coming = state.coming.filter((c) => !here.includes(c));
    for (const c of here) appear(state, world, c, busy.has(roomOf(world, c)));
  }
  // Between rooms there is no room: a shot that left its own is gone too.
  const inBusyRoom = (p: Vec) => {
    const room = roomAt(world, p);
    return room !== undefined && busy.has(world.rooms.indexOf(room));
  };
  state.shooterShots = state.shooterShots.filter(inBusyRoom);
  state.bossShots = state.bossShots.filter(inBusyRoom);
  state.waves = state.waves.filter(inBusyRoom);
  state.thrown = state.thrown.filter(inBusyRoom);
  keepIceWalls(state, inBusyRoom);
  for (const [index, players] of busy) {
    inRoom(state, world, index, players, (view) => {
      const turrets = [...view.turrets];
      updateRoom(view, world, starts);
      const destroyed = turrets.filter((t) => !view.turrets.includes(t));
      // Like dynamite, a destroyed one can be found at its first place again.
      if (destroyed.length > 0) state.taken = state.taken.filter((i) => !destroyed.some((t) => t.item === i));
    });
  }
}

/** Everyone in one room moves and attacks. */
function updateRoom(view: GameState, world: World, starts: boolean): void {
  const { enemies, shooters, boss, walls, players } = view;
  const room = view.room!;
  if (enemies.length + shooters.length + view.shooterShots.length + view.bossShots.length + view.waves.length === 0 && !boss) return;
  for (const foe of [...enemies, ...shooters, ...(boss ? [boss] : [])]) {
    foe.awake ||= players.some((m) => distance(m, foe) <= NOTICE_RANGE && clearLine(walls, m, foe));
  }
  for (const foe of [...enemies, ...shooters, ...(boss ? [boss] : [])]) if (foe.slow && --foe.slow <= 0) delete foe.slow;
  for (const e of enemies) if (e.harmless && --e.harmless <= 0) delete e.harmless;
  for (const e of [...shooters, ...(boss ? [boss] : [])]) if (e.shieldDown) e.shieldDown--;
  wakePacks(enemies);
  wakePacks(shooters, 'hound');
  const kind = boss ? world.enemies[boss.id ?? -1]?.kind : undefined;
  // Nobody can hide from an arena's boss: they can't leave either.
  if (boss && isSpecialKind(kind)) {
    boss.awake = true;
    stayAwake(boss, healEvery(view, world, boss));
  }
  const awake = boss?.awake ? boss : null;
  // Whoever is pushed does nothing of their own in that tick, but a bomber about to explode does.
  const pushed = new Set<PlacedFoe>([...enemies, ...shooters].filter((e) => e.push && !(e.kind === 'bomber' && 'attack' in e && e.attack)));
  const acts = (e: PlacedFoe) => e.awake && !pushed.has(e);
  for (const e of enemies) movePushed(view, e, enemyRadius(e.tier));
  for (const e of shooters) movePushed(view, e, SHOOTER_RADIUS);
  // Survival's code knows only its own kinds.
  const own = <T extends PlacedFoe>(list: readonly T[]) => list.filter((e) => acts(e) && e.kind);
  Object.assign(view, { enemies: enemies.filter((e) => acts(e) && !e.kind), shooters: shooters.filter((e) => acts(e) && !e.kind), boss: kind === 'boss' ? awake : null });
  moveEnemies(view);
  updateShooters(view);
  Object.assign(view, { enemies: own(enemies), shooters: own(shooters) });
  moveRunners(view);
  const exploded = updateKingdomShooters(view, starts);
  updateBoss(view, starts);
  moveWaves(view);
  view.boss = awake;
  if (awake && kind === 'laser-boss') updateLaserBoss(view, starts);
  if (awake && kind === 'wave-boss') updateWaveBoss(view, starts);
  if (awake && kind === 'charge-boss') updateChargeBoss(view, starts);
  if (awake && kind === 'main-boss') updateMainBoss(view, starts);
  if (awake && kind === 'frost-king') updateFrostKing(view, starts);
  if (awake && kind === 'volcano-king') updateVolcanoKing(view, starts);
  view.turrets = view.turrets.filter((t) => t.hp > 0);
  // Pressed against a wall next to the room's edge, an enemy could be pushed out over it.
  const keepIn = (foe: Vec, r: number) => {
    foe.x = clamp(foe.x, room.x + r, room.x + room.w - r);
    foe.y = clamp(foe.y, room.y + r, room.y + room.h - r);
  };
  for (const e of enemies) if (e.awake) keepIn(e, enemyRadius(e.tier));
  for (const e of shooters) if (e.awake) keepIn(e, SHOOTER_RADIUS);
  if (awake) keepIn(awake, BOSS_RADIUS);

  // Turrets shoot at everyone they see, awake or not.
  Object.assign(view, { enemies, shooters: shooters.filter((e) => !exploded.includes(e)), boss });
  updateTurrets(view);
}

/** Moves the bullets in every room that has some, with whatever they hit there. */
export function updateRoomBullets(state: GameState): void {
  const world = theWorld();
  if (!world || state.bullets.length === 0) return;
  const rooms = new Set(state.bullets.flatMap((b) => roomAt(world, b) ?? []));
  // Between rooms there is nothing to fly through.
  state.bullets = state.bullets.filter((b) => roomAt(world, b) !== undefined);
  for (const room of rooms) inRoom(state, world, world.rooms.indexOf(room), [], (view) => updateBullets(view, shieldStops, targetsIn(state, world.rooms.indexOf(room))));
}

/** The boss of the room p is in, or null. On a map: Survival's boss. */
export function bossNear(state: GameState, p: Vec): Boss | null {
  if (state.game !== 'adventure') return state.boss;
  const world = theWorld();
  const room = world && roomAt(world, p);
  return (room && state.bosses.find((b) => roomOf(world, b) === world.rooms.indexOf(room))) ?? null;
}

/** A boss with half its health or less is weakened from now on. It, or a plain one just defeated, calls the enemies of its room that wait for that, once. */
export function callEnemies(state: GameState, defeated: readonly Boss[]): void {
  const world = theWorld();
  if (!world) return;
  for (const b of state.bosses) if (b.hp <= b.maxHp / 2) b.weakened = true;
  for (const boss of [...state.bosses.filter((b) => b.hp <= b.maxHp / 2), ...defeated.filter((b) => !isSpecialBoss(b))]) {
    if (boss.called) continue;
    boss.called = true;
    const room = roomOf(world, boss);
    state.coming = [...state.coming, ...world.enemies.flatMap((e, id) => (e.appears && e.room === room ? [{ id, ticks: COMING_TICKS }] : []))];
  }
}

/** Whether the boss's room is an arena, and defeating it gives everyone a life. */
export function isSpecialBoss(boss: Boss): boolean {
  return isSpecialKind(theWorld()?.enemies[boss.id ?? -1]?.kind);
}

/** Opens the doors of rooms whose enemies are all defeated, and with open rooms all such doors outside of arenas. */
export function openClearedDoors(state: GameState): void {
  const isArena = (room: number) => theWorld()!.enemies.some((e) => e.room === room && isSpecialKind(e.kind));
  const free = (room: number) => rulesOf(state).openRooms && !isArena(room);
  open(state, closedGates(state, (g) => g.opens === 'cleared' && (free(g.room) || enemiesLeft(state, g.room) === 0)));
}

/** How many enemies are left behind the door for a cleared room next to the member, or null when there is no such door. */
export function clearedDoorHint(state: GameState, m: Member): number | null {
  if (!isActive(m)) return null;
  const [near] = closedGates(state, (g) => g.opens === 'cleared' && distanceToRect(m, g) <= PLAYER_RADIUS + DOOR_HINT_REACH);
  return near === undefined ? null : enemiesLeft(state, theWorld()!.gates[near]!.room);
}
