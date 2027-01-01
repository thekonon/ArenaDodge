/** The three weapons of an adventure that exist once: the laser bot, the blast wave, which pushes enemies away and deflects their rings and shots, and the ring cannon. */
import { BOSS_RADIUS, BULLET_SPEED, DT, PLAYER_RADIUS, SHOOTER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { damageBoss } from '../game/boss';
import { enemyRadius } from '../game/enemies';
import { distance } from '../game/math';
import { cannonDir, pushBullet } from '../game/shooting';
import type { BlastWave, Boss, Enemy, GameState, InputState, Member, PlayerWave, Shooter, ThrownRing, Vec, Wall } from '../game/types';
import { clearLine, distanceToRect } from '../game/walls';
import { countOf, extraDamage } from './carried';
import { rulesOf } from './difficulty';
import { SHIELD_DOWN_TICKS, shieldStops } from './frostEnemies';
import { inParts, rangesOf, RING_DIRECTIONS, ringPoint } from './waveBoss';

export const BOT_DAMAGE = 5;
/** As far as enemies notice players, so that it wakes nobody who wouldn't have woken. */
export const BOT_REACH = 400;
/** How far from its owner it flies, and how long once around them takes. */
const BOT_ORBIT = 40;
const BOT_TURN_TICKS = 3 * TICKS_PER_SECOND;
/** How long its laser is seen. */
export const BOT_SHOT_SHOW_TICKS = TICKS_PER_SECOND / 3;

export const PLAYER_WAVE_REACH = 250;
export const PLAYER_WAVE_EVERY_TICKS = 5 * TICKS_PER_SECOND;
const PLAYER_WAVE_STEP = (PLAYER_WAVE_REACH - PLAYER_RADIUS) / (TICKS_PER_SECOND / 2);
const PLAYER_WAVE_DAMAGE = 1;

/** What a boss loses to its own ring: so much, and more for each point of the player's extra damage. */
const THROWN_DAMAGE = 20;
const THROWN_DAMAGE_PER_EXTRA = 4;
/** Units per tick: 400 a second. */
const THROWN_STEP = 400 * DT;

/** An enemy is pushed so many units in each of so many ticks: 120 in a quarter of a second. */
const PUSH_STEP = 8;
const PUSH_TICKS = TICKS_PER_SECOND / 4;

export const RING_EVERY_TICKS = 2 * TICKS_PER_SECOND;
export const RING_BULLETS = 12;

/** Where a player's bot is: told from the time, so that it is in the same place on every screen. */
export function botAt(m: Vec & Pick<Member, 'slot'>, runTicks: number): Vec {
  const a = ((runTicks / BOT_TURN_TICKS + m.slot / 4) % 1) * 2 * Math.PI;
  return { x: m.x + BOT_ORBIT * Math.cos(a), y: m.y + BOT_ORBIT * Math.sin(a) };
}

/** One tick of what a living player does with the blast wave and the ring cannon, right after their gun. */
export function useWeapons(state: GameState, input: InputState, m: Member): void {
  for (const ticks of ['botTicks', 'blastTicks', 'ringTicks'] as const) if (m[ticks] > 0) m[ticks]--;
  if (input.fire && m.ringTicks <= 0 && countOf(m, 'ring-cannon') > 0) {
    m.ringTicks = RING_EVERY_TICKS;
    for (let i = 0; i < RING_BULLETS; i++) pushBullet(state, m, cannonDir(m.aimDir, (i * 360) / RING_BULLETS), 1 + extraDamage(m));
  }
  if (input.laser && m.blastTicks <= 0 && countOf(m, 'blast-wave') > 0) {
    m.blastTicks = PLAYER_WAVE_EVERY_TICKS;
    state.playerWaves = [...state.playerWaves, { x: m.x, y: m.y, radius: PLAYER_RADIUS, owner: m.slot, hit: [], extra: extraDamage(m) }];
  }
}

/** Once per tick: the players' rings grow, and the bots' lasers fade. */
export function growPlayerWaves(state: GameState): void {
  if (state.playerWaves.length > 0) {
    for (const w of state.playerWaves) w.radius += PLAYER_WAVE_STEP;
    // Half a step for rounding.
    state.playerWaves = state.playerWaves.filter((w) => w.radius < PLAYER_WAVE_REACH + PLAYER_WAVE_STEP / 2);
  }
  if (state.botShots.length > 0) {
    state.botShots = state.botShots.map((s) => ({ ...s, ageTicks: s.ageTicks + 1 })).filter((s) => s.ageTicks < BOT_SHOT_SHOW_TICKS);
  }
}

/** Takes up to `damage` hits from an enemy, which may defeat it. */
function hurtEnemy(view: GameState, foe: Enemy, damage: number): void {
  const applied = Math.min(damage, foe.tier);
  view.hits += applied;
  foe.awake = true;
  if (applied >= foe.tier) view.enemies = view.enemies.filter((e) => e !== foe);
  else foe.tier = (foe.tier - applied) as Enemy['tier'];
}
function hurtShooter(view: GameState, foe: Shooter, damage: number): void {
  const applied = Math.min(damage, foe.hp);
  view.hits += applied;
  foe.awake = true;
  foe.hp -= applied;
  if (foe.hp <= 0) view.shooters = view.shooters.filter((e) => e !== foe);
}

/** Whether the ring reaches something of radius r at p in this tick, with no wall between it and where the ring began. */
const reaches = (w: PlayerWave, p: Vec, r: number, walls: readonly Wall[]): boolean => {
  const d = distance(w, p);
  return d - r <= w.radius && d + r >= w.radius - PLAYER_WAVE_STEP && clearLine(walls, w, p);
};

/** Away from where the ring began. */
function push(foe: Enemy | Shooter, from: Vec): void {
  const d = distance(from, foe);
  foe.push = { x: d === 0 ? 1 : (foe.x - from.x) / d, y: d === 0 ? 0 : (foe.y - from.y) / d, ticks: PUSH_TICKS };
  // A sentry's marked laser would move along with it.
  if (foe.kind === 'sentry' && 'attack' in foe) foe.attack = null;
}

/** The part of a ring that the player's wave meets, with no wall between that and either start, is gone from it. A boss's is thrown back. */
function deflectRing(view: GameState, w: PlayerWave, ring: BlastWave): void {
  // Nothing of it is near enough.
  if (Math.abs(distance(w, ring) - ring.radius) > w.radius) return;
  const room = view.room!;
  const all = Array.from({ length: RING_DIRECTIONS }, (_, d) => d);
  const met = all.filter((d) => {
    if (inParts(ring.gone, d)) return false;
    const p = ringPoint(ring, d);
    if (distance(w, p) > w.radius || p.x < room.x || p.y < room.y || p.x > room.x + room.w || p.y > room.y + room.h) return false;
    return clearLine(view.walls, w, p) && clearLine(view.walls, ring, p);
  });
  if (met.length === 0) return;
  const now = new Set(met);
  ring.gone = rangesOf(all.filter((d) => now.has(d) || inParts(ring.gone, d)));
  if (ring.reach !== undefined || !view.boss) return;
  const first = !ring.by?.includes(w.owner);
  if (first) ring.by = [...(ring.by ?? []), w.owner];
  view.thrown.push({ x: ring.x, y: ring.y, radius: ring.radius, parts: rangesOf(met), damage: first ? THROWN_DAMAGE + THROWN_DAMAGE_PER_EXTRA * (w.extra ?? 0) : 0, owner: w.owner });
}

/** Shots that the player's wave reaches fly back the way they came, as bullets of the player. */
function deflectShots<T extends Vec & { vx: number; vy: number }>(view: GameState, w: PlayerWave, shots: readonly T[]): T[] {
  return shots.filter((shot) => {
    if (distance(w, shot) > w.radius || !clearLine(view.walls, w, shot)) return true;
    const speed = Math.hypot(shot.vx, shot.vy) || 1;
    view.bullets.push({ x: shot.x, y: shot.y, vx: (-shot.vx / speed) * BULLET_SPEED, vy: (-shot.vy / speed) * BULLET_SPEED, damage: 1 + (w.extra ?? 0), owner: w.owner });
    return false;
  });
}

/** Dozens of parts can be on their way at once: two decimals keep updates of groups small. */
const short = (n: number): number => Math.round(n * 100) / 100;

/** One tick of a part that was thrown back: it closes in around the boss. Returns whether it is there. */
function closeIn(part: ThrownRing, boss: Boss): boolean {
  const away = distance(part, boss);
  const step = Math.min(THROWN_STEP, away);
  if (away > 0) Object.assign(part, { x: short(part.x + ((boss.x - part.x) / away) * step), y: short(part.y + ((boss.y - part.y) / away) * step) });
  part.radius = Math.max(BOSS_RADIUS, short(part.radius - THROWN_STEP));
  return step === away && part.radius === BOSS_RADIUS;
}

/** One tick of the blast waves and bots of a room (`view`: that room's part of the state), and of whoever is hit by them.
 * Without `starts` (in a browser running ahead) a boss loses nothing to what was thrown back: that is the server's to tell. */
export function updateWeapons(view: GameState, starts = true): void {
  const room = view.room!;
  for (const w of view.playerWaves) {
    if (w.x < room.x || w.x > room.x + room.w) continue;
    /** Each only once, whether it is pushed along with the ring or not. */
    const first = (foe: Vec & { id?: number }, r: number) => {
      if (foe.id === undefined || w.hit.includes(foe.id) || !reaches(w, foe, r, view.walls)) return false;
      w.hit.push(foe.id);
      return true;
    };
    for (const e of view.enemies) {
      if (!first(e, enemyRadius(e.tier))) continue;
      push(e, w);
      hurtEnemy(view, e, PLAYER_WAVE_DAMAGE);
    }
    for (const e of view.shooters) {
      if (!first(e, SHOOTER_RADIUS)) continue;
      push(e, w);
      // It reaches guards from every side, and knocks their shields down.
      if (e.kind === 'guard') e.shieldDown = SHIELD_DOWN_TICKS;
      hurtShooter(view, e, PLAYER_WAVE_DAMAGE);
    }
    for (const ring of view.waves) deflectRing(view, w, ring);
    view.waves = view.waves.filter(({ gone }) => !(gone?.[0]?.[0] === 0 && gone[0][1] === RING_DIRECTIONS - 1));
    view.shooterShots = deflectShots(view, w, view.shooterShots);
    view.bossShots = deflectShots(view, w, view.bossShots);
    if (view.boss && first(view.boss, BOSS_RADIUS)) {
      if (view.boss.facing !== undefined) view.boss.shieldDown = SHIELD_DOWN_TICKS;
      damageBoss(view, PLAYER_WAVE_DAMAGE, w.owner);
    }
  }
  view.thrown = view.thrown.filter((part) => {
    if (!view.boss || !closeIn(part, view.boss)) return true;
    if (starts && part.damage > 0) damageBoss(view, part.damage, part.owner);
    return false;
  });
  for (const m of view.players) if (m.botTicks <= 0 && countOf(m, 'laser-bot') > 0) fireBot(view, m);
}

function fireBot(view: GameState, m: Member): void {
  const near = [...view.enemies, ...view.shooters, ...(view.boss ? [view.boss] : [])]
    .map((foe) => ({ foe, d: distance(m, foe) }))
    .filter(({ d }) => d <= BOT_REACH)
    .sort((a, b) => a.d - b.d);
  // Seen from its owner: the bot itself may be above a wall.
  const target = near.find(({ foe }) => clearLine(view.walls, m, foe))?.foe;
  if (!target) return;
  m.botTicks = rulesOf(view).botEvery;
  view.botShots.push({ from: botAt(m, view.runTicks), to: { x: target.x, y: target.y }, ageTicks: 0 });
  const damage = BOT_DAMAGE + extraDamage(m);
  if ('tier' in target) hurtEnemy(view, target, damage);
  else if (shieldStops(target, target.x - m.x, target.y - m.y)) return;
  else if (target === view.boss) damageBoss(view, damage, m.slot);
  else hurtShooter(view, target as Shooter, damage);
}

/** One tick of an enemy's way after it was pushed. It stops where a wall, a closed door or the room's edge is. */
export function movePushed(view: GameState, foe: Enemy | Shooter, r: number): void {
  if (!foe.push) return;
  const room = view.room!;
  const { x, y } = foe.push;
  let free = true;
  for (let i = 0; i < PUSH_STEP && free; i++) {
    const to = { x: foe.x + x, y: foe.y + y };
    free =
      to.x >= room.x + r && to.y >= room.y + r && to.x <= room.x + room.w - r && to.y <= room.y + room.h - r &&
      // One that touches a wall already may still be pushed away from it.
      view.walls.every((w) => distanceToRect(to, w) >= Math.min(r, distanceToRect(foe, w)));
    if (free) Object.assign(foe, to);
  }
  if (!free || --foe.push.ticks <= 0) delete foe.push;
}
