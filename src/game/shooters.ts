import {
  SHOOTER_RADIUS,
  DT,
  SHOOTER_SHOT_INTERVAL_TICKS,
  SHOOTER_SHOT_LENGTH,
  SHOOTER_SHOT_SPEED,
  SHOOTER_SPEED_FACTOR,
} from './constants';
import { enemySpeedForWave } from './enemies';
import { shorten } from './shooting';
import { nearestTarget } from './members';
import type { GameState, ShooterShot, Vec } from './types';
import { type GameMap, mapOf } from './maps';
import { chaseStep, clearLine } from './walls';
import { shooterShotHitsTurret } from './turrets';
import { shotHitsBuiltWall } from './builtWalls';

/** The tail of a shot's body: SHOOTER_SHOT_LENGTH behind its head, against its direction of flight. */
export function shotTail(shot: ShooterShot): Vec {
  const speed = Math.hypot(shot.vx, shot.vy);
  if (speed === 0) return { x: shot.x, y: shot.y };
  return { x: shot.x - (shot.vx / speed) * SHOOTER_SHOT_LENGTH, y: shot.y - (shot.vy / speed) * SHOOTER_SHOT_LENGTH };
}

/** Whether the whole shot is past the arena edge (the head is more than a body length outside). */
function shotGone(shot: ShooterShot, map: GameMap): boolean {
  const m = SHOOTER_SHOT_LENGTH;
  return shot.x < -m || shot.y < -m || shot.x > map.width + m || shot.y > map.height + m;
}

/**
 * Shooters walk toward the nearest player still in the run (or turret) at 60% of the wave's enemy speed, and
 * each fires a shot at that player every 3 s. Then every shot flies on, and leaves once past the edge.
 */
export function updateShooters(state: GameState): void {
  const step = enemySpeedForWave(state.wave) * SHOOTER_SPEED_FACTOR * DT;
  for (const sh of state.shooters) {
    const target = nearestTarget(state, sh);
    chaseStep(state, sh, SHOOTER_RADIUS, 'small', target, step);

    if (--sh.shotTicks > 0) continue;
    sh.shotTicks = SHOOTER_SHOT_INTERVAL_TICKS;
    const ax = target.x - sh.x;
    const ay = target.y - sh.y;
    const aim = Math.hypot(ax, ay);
    // On top of the target there's no direction: fire straight down.
    const dir = aim === 0 ? { x: 0, y: 1 } : { x: ax / aim, y: ay / aim };
    state.shooterShots.push({ x: sh.x, y: sh.y, vx: dir.x * SHOOTER_SHOT_SPEED, vy: dir.y * SHOOTER_SHOT_SPEED });
  }

  const blocked = new Set<ShooterShot>();
  for (const shot of state.shooterShots) {
    const from = { x: shot.x, y: shot.y };
    shot.x += shot.vx * DT;
    shot.y += shot.vy * DT;
    // The head leads, so a wall stops the shot the moment its head reaches it. A built wall or a
    // turret stops it too, and loses 1 HP.
    if (!clearLine(state.walls, from, shot)) blocked.add(shot);
    else if (shotHitsBuiltWall(state, from, shot, 0) || shooterShotHitsTurret(state, shotTail(shot), shot)) blocked.add(shot);
  }
  const map = mapOf(state);
  state.shooterShots = state.shooterShots.filter((shot) => !blocked.has(shot) && !shotGone(shot, map));
  if (state.game === 'adventure') state.shooterShots.forEach(shorten);
}
