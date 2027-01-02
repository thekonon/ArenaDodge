/** The rules of an adventure: walk, shoot, teleport from room to room, use what you find (`items.ts`), survive its enemies (`enemies.ts`, `lives.ts`), and meet at the exit. */
import { MAX_GROUP_PLAYERS, SHOP_INPUT_GUARD_TICKS, TICKS_PER_SECOND } from '../game/constants';
import { areaAt, mapOf } from '../game/maps';
import { activePlayers, isActive, startPosition } from '../game/members';
import { movePlayer } from '../game/player';
import { fire, updateAim, withAutoFire } from '../game/shooting';
import { createInitialState, DEFAULT_PROGRESS } from '../game/state';
import type { Difficulty, GameMode, GameState, InputState, Member, PlayerRole, Progress, Vec } from '../game/types';
import { isClosed, updateArenas } from './arena';
import { someoneMayReturn, updateAway } from './away';
import { bossNear, callEnemies, inBusyRooms, openClearedDoors, placeEnemies, resetPractice, updateEnemies, updateRoomBullets } from './enemies';
import { craftFrom } from './crafting';
import { continueAdventure, meetBoss, reachCheckpoints } from './checkpoints';
import { explore } from './explored';
import { leaveLava } from './fireEnemies';
import { updateFights } from './fights';
import { splitSnowballs, updateFrost } from './frostEnemies';
import { updateIceWalls } from './frostKing';
import { closeHolesUnder, updateCracks } from './ground';
import { updateHeat, updateVolcanoes } from './heat';
import { resetItems, updateDynamite, updateItemsOf } from './items';
import { ARRIVAL_SAFETY_TICKS, bringBack, hurtPlayers, livesOf, rewardLives, updateShields } from './lives';
import { buyFrom, leaveCoins, takeCoins } from './shop';
import { updatePuzzles, usePuzzles } from './puzzles';
import { theWorld } from './theWorld';
import { fillMana, useSkill } from './skills';
import { growPlayerWaves, updateWeapons, useWeapons } from './weapons';
import { EXIT_RADIUS, roomAt, type Teleport, TELEPORT_LEAVE_RADIUS, TELEPORT_RADIUS } from './world';

type InputFor = (index: number) => InputState;

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * An adventure. Solo: under way, with a copy of the player's progress for their gun. A group's has no
 * players yet and begins when the first one joins.
 */
export function createAdventure(seed: number, progress: Progress = DEFAULT_PROGRESS, mode: GameMode = 'solo', difficulty: Difficulty = 'easy', role: PlayerRole = 'hunter'): GameState {
  const state = createInitialState(seed, { ...progress, turrets: 0 }, mode);
  state.game = 'adventure';
  state.difficulty = difficulty;
  state.mapId = 'world';
  for (const m of state.players) m.role = role;
  resetItems(state);
  placeEnemies(state);
  if (mode === 'solo') startAdventure(state);
  return state;
}

/** Puts a member at the start point, as number `index` of `count` around it. */
function placeAtStart(state: GameState, m: Member, index: number, count: number): void {
  Object.assign(m, startPosition(index, count, mapOf(state).start));
  m.inRun = true;
  m.out = false;
  m.outTick = null;
  m.lives = m.fullLives = livesOf(m);
  m.invulnerableTicks = ARRIVAL_SAFETY_TICKS;
  m.shielded = false;
  m.shieldTicks = 0;
  m.sparedTick = null;
  m.savedTick = null;
  m.arrivedOn = null;
  m.glide = null;
  m.dash = null;
  m.dashWait = 0;
  m.heat = 0;
  m.pushing = null;
  m.placing = null;
  m.aimDir = { x: 1, y: 0 };
  m.fireCooldownTicks = 0;
  m.shotsFired = 0;
  m.botTicks = 0;
  m.blastTicks = 0;
  m.ringTicks = 0;
  fillMana(m);
  m.skillTicks = 0;
  m.denied = null;
}

/** Begins the adventure (again) with everyone at the start. */
export function startAdventure(state: GameState): void {
  state.phase = 'playing';
  state.runTicks = 0;
  state.shopTicks = 0;
  state.bullets = [];
  state.explored = [];
  state.facing = null;
  state.continues = 0;
  state.away = [];
  resetItems(state);
  placeEnemies(state);
  state.players.forEach((m, i) => placeAtStart(state, m, i, state.players.length));
  state.runPlayerCount = state.players.length;
}

/** A member who has just been added: the very first one begins the adventure, a later one joins at the start point, also when all others are gone. */
export function joinAdventure(state: GameState, m: Member): void {
  // A group's game is in its shop until then.
  if (state.phase === 'shop') startAdventure(state);
  else placeAtStart(state, m, m.slot - 1, MAX_GROUP_PLAYERS);
}

/** Ends the adventure when nobody in it is alive, nor gone alive a moment ago. Returns whether it did. */
export function loseIfNobodyAlive(state: GameState): boolean {
  if (state.phase !== 'playing' || state.players.length === 0 || activePlayers(state).length > 0 || someoneMayReturn(state)) return false;
  state.phase = 'lost';
  state.shopTicks = 0;
  return true;
}

/** One tick of an adventure, being played, complete or lost. */
export function stepAdventure(state: GameState, inputFor: InputFor): void {
  if (state.phase === 'complete' || state.phase === 'lost') {
    state.shopTicks++;
    // Not at once, so someone still shooting doesn't skip the screen.
    if (state.shopTicks < SHOP_INPUT_GUARD_TICKS) return;
    const lost = state.phase === 'lost';
    // The first one to choose counts for everyone.
    const choice = state.players.map((_, i) => inputFor(i)).find((keys) => keys.action || (lost && keys.reset));
    if (!choice) return;
    if (lost && choice.action) continueAdventure(state);
    else startAdventure(state);
    return;
  }
  if (state.players.length === 0) return;
  const bosses = state.bosses;
  updateAway(state);
  adventureTick(state, inputFor);
  const defeated = bosses.filter((b) => !state.bosses.includes(b));
  callEnemies(state, defeated);
  updateArenas(state, defeated);
  rewardLives(state, defeated);
  hurtPlayers(state);
  bringBack(state);
  // Before the rest: with nobody alive, fights would start over, and "everyone alive" would be at the exit. A lost adventure stays as it is, for a respawn.
  if (loseIfNobodyAlive(state)) return;
  updateFights(state);
  resetPractice(state);
  openClearedDoors(state);
  const alive = activePlayers(state).length;
  // With everyone here dead and someone alive who may return, nobody is at the exit.
  if (alive > 0 && playersAtExit(state) === alive) {
    state.phase = 'complete';
    state.shopTicks = 0;
  }
}

/**
 * Everything in a tick but what only the server decides for a group: who is hurt, brought back or gets a life, when
 * bosses call or bring enemies and leave power-ups, the waves of fights, who is back in a practice room, when an arena or fight room opens, the doors of
 * cleared rooms, and the end. In a browser running ahead bosses and mages begin no attack, and enemies leave no coins or small snowballs either (`starts`).
 */
export function adventureTick(state: GameState, inputFor: InputFor, starts = true): void {
  updateDynamite(state);
  updateShields(state);
  // Before they move: a command may have put someone over a hole.
  closeHolesUnder(state);
  state.players.forEach((m, i) => {
    if (!isActive(m)) return;
    const input = inputFor(i);
    const from = { x: m.x, y: m.y };
    movePlayer(state, input, m);
    updateHeat(state, m);
    usePuzzles(state, input, m, from);
    const gun = input.autoFire ? withAutoFire({ ...state, boss: bossNear(state, m) }, input, m) : input;
    updateAim(state, gun, m);
    fire(state, gun, m);
    useWeapons(state, gun, m);
    useSkill(state, input, m);
    // After shooting: the aim of this tick belongs to the room it was made in.
    useTeleport(state, m);
    updateItemsOf(state, input, m, starts);
    takeCoins(state, m);
    buyFrom(state, input, m);
    craftFrom(state, input, m);
  });
  reachCheckpoints(state);
  updateCracks(state);
  state.runTicks++;
  updateFrost(state);
  updateIceWalls(state);
  if (starts) updateVolcanoes(state);
  updateEnemies(state, starts);
  const enemies = [...state.enemies];
  const shooters = [...state.shooters];
  const before = [...enemies, ...shooters, ...state.bosses];
  growPlayerWaves(state);
  inBusyRooms(state, (view) => updateWeapons(view, starts));
  updateRoomBullets(state);
  updatePuzzles(state);
  if (starts) {
    leaveCoins(state, before);
    splitSnowballs(state, enemies);
    leaveLava(state, shooters);
  }
  explore(state);
}

function useTeleport(state: GameState, m: Member): void {
  const teleports = theWorld()?.teleports ?? [];
  if (m.arrivedOn !== null) {
    const pad = teleports.find((t) => t.key === m.arrivedOn);
    if (!pad || distance(m, pad) > TELEPORT_LEAVE_RADIUS) m.arrivedOn = null;
  }
  const pad = teleports.find((t) => t.to !== null && !isClosed(state, t) && t.key !== m.arrivedOn && distance(m, t) <= TELEPORT_RADIUS);
  const to = pad && teleports.find((t) => t.key === pad.to);
  if (!to) return;
  arrive(m, to, to);
  meetBoss(state, m);
}

/** Puts the member at p, safe for a moment. `pad`: the teleport there, which doesn't take them on until they have left it. */
export function arrive(m: Member, p: Vec, pad: Teleport | undefined): void {
  m.x = p.x;
  m.y = p.y;
  m.arrivedOn = pad?.key ?? null;
  m.glide = null;
  m.dash = null;
  m.invulnerableTicks = Math.max(m.invulnerableTicks, ARRIVAL_SAFETY_TICKS);
}

/** Whether the exit is there: one in an arena appears when its boss is defeated. */
export function exitThere(state: Pick<GameState, 'beaten'>): boolean {
  const guard = theWorld()?.exitGuard ?? null;
  return guard === null || state.beaten.includes(guard);
}

/** How many living players are standing at the exit. */
export function playersAtExit(state: GameState): number {
  const exit = theWorld()?.exit;
  return exit && exitThere(state) ? activePlayers(state).filter((m) => distance(m, exit) <= EXIT_RADIUS).length : 0;
}

/** "At the exit: 1 / 3" while some are there, otherwise null. */
export function exitLine(state: GameState): string | null {
  const there = playersAtExit(state);
  return state.phase === 'playing' && there > 0 ? `At the exit: ${there} / ${activePlayers(state).length}` : null;
}

/** The name of the room p is in. */
export function roomTitle(p: Vec): string {
  const world = theWorld();
  return (world && roomAt(world, p)?.title) ?? '';
}

/** Whether two things are in the same room (on a map: always). */
export function sameRoom(state: GameState, a: Vec, b: Vec): boolean {
  const [p, q] = [areaAt(state, a), areaAt(state, b)];
  return p.x === q.x && p.y === q.y;
}

/** The time played, as minutes and whole seconds: "2:05". */
export function adventureTime(state: Pick<GameState, 'runTicks'>): string {
  const seconds = Math.floor(state.runTicks / TICKS_PER_SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
