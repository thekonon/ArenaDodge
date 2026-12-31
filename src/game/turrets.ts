/** Turrets: placing one (key 3 and a click, or the touch button), what it shoots, and what wears it down. */
import { creditKill } from './lives';
import {
  BOSS_RADIUS,
  BOSS_SHOT_RADIUS,
  BULLET_SPEED,
  SHOOTER_SHOT_HALF_WIDTH,
  TURRET_BOSS_TOUCH_TICKS,
  TURRET_FIRE_INTERVAL_TICKS,
  TURRET_HP,
  TURRET_RADIUS,
  TURRET_RANGE,
  TURRET_SPACING,
  TURRET_TOUCH_MIN,
  TURRET_TOUCH_RANGE,
  TURRET_TOUCH_STEP,
} from './constants';
import { enemyRadius } from './enemies';
import { areaAt } from './maps';
import { circlesOverlap, closestOnSegment, distance } from './math';
import { heldTurrets, setHeldTurrets } from './shop';
import type { GameState, InputState, Member, Turret, Vec } from './types';
import { blockers, clearLine, distanceToRect } from './walls';

/** Whether a turret can stand at p: its whole radius in the map (in an adventure, in the room `by` is in), clear of every wall and other turret. */
export function turretFits(state: GameState, p: Vec, by: Vec = p): boolean {
  const area = areaAt(state, by);
  const r = TURRET_RADIUS;
  if (!(p.x >= area.x + r && p.y >= area.y + r && p.x <= area.x + area.w - r && p.y <= area.y + area.h - r)) return false;
  if (blockers(state).some((w) => distanceToRect(p, w) < r)) return false;
  return !state.turrets.some((t) => distance(t, p) < TURRET_SPACING);
}

/** Puts one of the member's held turrets at p if it fits there. Returns whether it did. */
function placeTurret(state: GameState, m: Member, p: Vec): boolean {
  if (heldTurrets(state, m) <= 0 || !turretFits(state, p)) return false;
  setHeldTurrets(state, m, heldTurrets(state, m) - 1);
  state.turrets = [
    ...state.turrets,
    { x: p.x, y: p.y, hp: TURRET_HP, owner: m.slot, cooldownTicks: 0, bossTouchTicks: 0 },
  ];
  return true;
}

/**
 * Where the touch button puts a turret: TURRET_TOUCH_RANGE ahead of the member along the aim, or the
 * first point back toward them (every TURRET_TOUCH_STEP, down to TURRET_TOUCH_MIN) where one fits.
 */
export function turretTapPoint(state: GameState, m: Member): Vec | null {
  for (let d = TURRET_TOUCH_RANGE; d >= TURRET_TOUCH_MIN; d -= TURRET_TOUCH_STEP) {
    const p = { x: m.x + m.aimDir.x * d, y: m.y + m.aimDir.y * d };
    if (turretFits(state, p, m)) return p;
  }
  return null;
}

/**
 * One tick of a member's turret placing during a run. The touch button places one at once. Key 3
 * (with a turret held) shows the ghost; then `place` puts the turret at the aim if it fits there (a
 * miss changes nothing), and key 3 again or Esc stops placing.
 */
export function updateTurretPlacement(state: GameState, input: InputState, m: Member): void {
  if (input.turretTap) {
    const p = turretTapPoint(state, m);
    if (p) placeTurret(state, m, p);
  }
  if (m.placing === 'turret') {
    if (input.turret || input.close || heldTurrets(state, m) <= 0) m.placing = null;
    else if (input.place && input.aim && placeTurret(state, m, input.aim)) m.placing = null;
    return;
  }
  if (input.turret && m.placing === null && heldTurrets(state, m) > 0) m.placing = 'turret';
}

/** The nearest enemy, shooter or boss within range of the turret with a clear line past the walls, or null. */
function turretTarget(state: GameState, t: Turret): Vec | null {
  let best: Vec | null = null;
  let bestDist = TURRET_RANGE;
  for (const e of [...state.enemies, ...state.shooters, ...(state.boss ? [state.boss] : [])]) {
    const d = distance(t, e);
    if (d <= bestDist && clearLine(state.walls, t, e)) {
      best = e;
      bestDist = d;
    }
  }
  return best;
}

/**
 * Once per playing tick, after the enemies moved: each close-combat enemy touching a turret is
 * destroyed and takes 1 HP off it, and the boss touching one takes 1 HP every 0.5 s. Turrets at 0
 * HP are removed. Then each turret left fires a normal bullet at its target when its cooldown is up.
 */
export function updateTurrets(state: GameState): void {
  if (state.turrets.length === 0) return;
  for (const t of state.turrets) {
    for (let i = 0; i < state.enemies.length && t.hp > 0; i++) {
      const e = state.enemies[i]!;
      if (!circlesOverlap(t, TURRET_RADIUS, e, enemyRadius(e.tier))) continue;
      state.enemies.splice(i--, 1);
      creditKill(state, t.owner);
      t.hp--;
    }
    const boss = state.boss;
    if (boss && t.hp > 0 && circlesOverlap(t, TURRET_RADIUS, boss, BOSS_RADIUS)) {
      if (++t.bossTouchTicks >= TURRET_BOSS_TOUCH_TICKS) {
        t.bossTouchTicks = 0;
        t.hp--;
      }
    } else {
      t.bossTouchTicks = 0;
    }
  }
  removeDestroyedTurrets(state);

  for (const t of state.turrets) {
    if (t.cooldownTicks > 0) t.cooldownTicks--;
    if (t.cooldownTicks > 0) continue;
    const target = turretTarget(state, t);
    if (!target) continue;
    const d = distance(t, target);
    const dir = d === 0 ? { x: 1, y: 0 } : { x: (target.x - t.x) / d, y: (target.y - t.y) / d };
    state.bullets.push({
      x: t.x + dir.x * TURRET_RADIUS,
      y: t.y + dir.y * TURRET_RADIUS,
      vx: dir.x * BULLET_SPEED,
      vy: dir.y * BULLET_SPEED,
      damage: 1,
      owner: t.owner,
    });
    t.cooldownTicks = TURRET_FIRE_INTERVAL_TICKS;
  }
}

function removeDestroyedTurrets(state: GameState): void {
  if (state.turrets.some((t) => t.hp <= 0)) state.turrets = state.turrets.filter((t) => t.hp > 0);
}

/**
 * A shooter shot (the segment tail→head) meeting a turret: the first turret it touches loses 1 HP
 * (and is removed at 0). Returns whether a turret was hit, so the shot is removed.
 */
export function shooterShotHitsTurret(state: GameState, tail: Vec, head: Vec): boolean {
  const hit = state.turrets.find((t) => closestOnSegment(t, tail, head).dist < TURRET_RADIUS + SHOOTER_SHOT_HALF_WIDTH);
  return hit ? damageTurret(state, hit) : false;
}

/** A boss shot at p meeting a turret: as for a shooter shot. */
export function bossShotHitsTurret(state: GameState, p: Vec): boolean {
  const hit = state.turrets.find((t) => circlesOverlap(t, TURRET_RADIUS, p, BOSS_SHOT_RADIUS));
  return hit ? damageTurret(state, hit) : false;
}

function damageTurret(state: GameState, t: Turret): true {
  t.hp--;
  removeDestroyedTurrets(state);
  return true;
}
