/** The laser: fired with key 2 (or the touch button), it clears the whole arena at once and hurts the boss. */
import { creditKill } from './lives';
import { LASER_BOSS_DAMAGE, LASER_SHOW_TICKS } from './constants';
import { damageBoss } from './boss';
import type { GameState, InputState, Member, Vec } from './types';

/**
 * Fires the member's laser if the input asks for it and they hold one: every enemy and shooter in
 * the arena is removed (walls or not), each scoring as if shot down, every enemy shot vanishes, and
 * the boss takes LASER_BOSS_DAMAGE, which can defeat it. Players are not touched.
 */
export function fireLaser(state: GameState, input: InputState, m: Member): void {
  if (!input.laser || m.lasers <= 0) return;
  m.lasers--;
  const targets: Vec[] = [
    ...state.enemies.map((e) => ({ x: e.x, y: e.y })),
    ...state.shooters.map((sh) => ({ x: sh.x, y: sh.y })),
    ...(state.boss ? [{ x: state.boss.x, y: state.boss.y }] : []),
  ];
  for (const e of state.enemies) {
    state.hits += e.tier;
    creditKill(state, m.slot);
  }
  for (const sh of state.shooters) {
    state.hits += sh.hp;
    creditKill(state, m.slot);
  }
  state.enemies = [];
  state.shooters = [];
  state.bossShots = [];
  state.shooterShots = [];
  damageBoss(state, LASER_BOSS_DAMAGE, m.slot);
  state.laserBeams.push({ x: m.x, y: m.y, targets, ageTicks: 0 });
}

/** Ages the laser beams on screen and drops the faded ones. */
export function updateLaserBeams(state: GameState): void {
  for (const b of state.laserBeams) b.ageTicks++;
  state.laserBeams = state.laserBeams.filter((b) => b.ageTicks < LASER_SHOW_TICKS);
}
