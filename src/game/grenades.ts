/** Grenades: throwing one (key 1 or the touch button), its flight, and the blast where it lands. */
import { creditKill } from './lives';
import {
  BLAST_SHOW_TICKS,
  BOSS_RADIUS,
  GRENADE_BLAST_RADIUS,
  GRENADE_BOSS_DAMAGE,
  GRENADE_FLIGHT_TICKS,
  GRENADE_MAX_RANGE,
  GRENADE_TOUCH_RANGE,
} from './constants';
import { clamp, distance } from './math';
import { type GameMap, MAPS, mapOf } from './maps';
import type { GameState, InputState, Member, Vec, Wall } from './types';
import { clearLine, distanceToRect, wallHitT } from './walls';

/**
 * Where a grenade thrown now would land. With a cursor (and no aim stick or auto-fire in use) it is
 * the cursor, at most GRENADE_MAX_RANGE away; otherwise GRENADE_TOUCH_RANGE along the aim. Always in
 * the arena, and never inside a wall: a spot inside one moves back to just in front of it.
 */
export function grenadeTarget(input: InputState, m: Member, walls: readonly Wall[] = [], map: GameMap = MAPS.classic): Vec {
  let x: number;
  let y: number;
  if (input.aim && !input.aimDir && !input.autoFire) {
    const dx = input.aim.x - m.x;
    const dy = input.aim.y - m.y;
    const length = Math.hypot(dx, dy);
    const scale = length > GRENADE_MAX_RANGE ? GRENADE_MAX_RANGE / length : 1;
    x = m.x + dx * scale;
    y = m.y + dy * scale;
  } else {
    x = m.x + m.aimDir.x * GRENADE_TOUCH_RANGE;
    y = m.y + m.aimDir.y * GRENADE_TOUCH_RANGE;
  }
  const to = { x: clamp(x, 0, map.width), y: clamp(y, 0, map.height) };
  const inside = walls.find((w) => distanceToRect(to, w) === 0);
  if (!inside) return to;
  // Lobbed over any wall before it, so only where the throw enters this one matters.
  const entry = wallHitT([inside], m, to, 0);
  if (entry === Infinity) return to; // only touching its face
  const t = Math.max(0, entry - 1 / Math.hypot(to.x - m.x, to.y - m.y));
  return { x: m.x + (to.x - m.x) * t, y: m.y + (to.y - m.y) * t };
}

/** Throws one grenade if the input asks for it and the member holds any. Call after aiming. */
export function throwGrenade(state: GameState, input: InputState, m: Member): void {
  if (!input.grenade || m.grenades <= 0) return;
  m.grenades--;
  const to = grenadeTarget(input, m, state.walls, mapOf(state));
  state.grenades.push({ x: m.x, y: m.y, fromX: m.x, fromY: m.y, toX: to.x, toY: to.y, ageTicks: 0, owner: m.slot });
}

/** Ages blasts, moves grenades in flight, and explodes those that land this tick. */
export function updateGrenades(state: GameState): void {
  for (const b of state.blasts) b.ageTicks++;
  state.blasts = state.blasts.filter((b) => b.ageTicks < BLAST_SHOW_TICKS);

  const flying = [];
  for (const g of state.grenades) {
    g.ageTicks++;
    const t = Math.min(1, g.ageTicks / GRENADE_FLIGHT_TICKS);
    g.x = g.fromX + (g.toX - g.fromX) * t;
    g.y = g.fromY + (g.toY - g.fromY) * t;
    if (g.ageTicks >= GRENADE_FLIGHT_TICKS) explode(state, { x: g.toX, y: g.toY }, g.owner);
    else flying.push(g);
  }
  state.grenades = flying;
}

/**
 * Removes every enemy, shooter and enemy shot within reach, each kill scoring as if shot down, and
 * takes up to GRENADE_BOSS_DAMAGE from the boss without ever killing it. Players are not touched.
 * A wall between the blast and a thing (centre to centre) shelters it.
 */
export function explode(state: GameState, at: Vec, owner?: number): void {
  const open = (p: Vec) => clearLine(state.walls, at, p);
  const inReach = (p: Vec) => distance(p, at) <= GRENADE_BLAST_RADIUS && open(p);
  state.enemies = state.enemies.filter((e) => {
    if (!inReach(e)) return true;
    state.hits += e.tier;
    creditKill(state, owner);
    return false;
  });
  state.shooters = state.shooters.filter((sh) => {
    if (!inReach(sh)) return true;
    state.hits += sh.hp;
    creditKill(state, owner);
    return false;
  });
  state.bossShots = state.bossShots.filter((s) => !inReach(s));
  state.shooterShots = state.shooterShots.filter((s) => !inReach(s));
  const boss = state.boss;
  if (boss && distance(boss, at) <= GRENADE_BLAST_RADIUS + BOSS_RADIUS && open(boss)) {
    const applied = Math.max(0, Math.min(GRENADE_BOSS_DAMAGE, boss.hp - 1));
    boss.hp -= applied;
    state.hits += applied;
  }
  state.blasts.push({ x: at.x, y: at.y, ageTicks: 0 });
}
