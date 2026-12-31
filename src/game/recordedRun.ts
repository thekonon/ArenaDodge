/** Test helper: fixed, made-up play over many ticks, to check that a change leaves the rules as they were. */
import { createInitialState, startRun } from './state';
import { step } from './step';
import { groupState, input, progressOf } from './testUtils';
import type { GameState, InputState } from './types';

/** A repeatable number from 0 to 1 for n (not the game's own generator). */
export function noise(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}

/** What player p does on tick t: turns about 3 times a second, shoots at the nearest enemy, and uses items at times. */
export function scriptedInput(p: number, t: number): InputState {
  const turn = Math.floor(noise(1000 * (p + 1) + Math.floor((t + 7 * p) / 20)) * 9);
  const now = (every: number, at: number) => (t + 31 * p) % every === at;
  return input({
    up: turn % 3 === 0,
    down: turn % 3 === 1,
    left: turn < 3,
    right: turn >= 6,
    fire: t % 300 < 200,
    autoFire: t % 300 < 250,
    aim: { x: 500 + 400 * noise(t >> 5), y: 300 + 200 * noise(t >> 4) },
    grenade: now(170, 3),
    laser: now(410, 9),
    turretTap: now(500, 50),
    turret: now(700, 20),
    place: now(700, 40),
    pause: p === 0 && t % 2520 === 1200,
    // Everyone at once, so a group is ready together.
    action: t % 60 === 0,
  });
}

/** Plays `ticks` ticks of a solo or group game with scripted input; runs that end are started again. `seen` gets the state after each tick. */
export function recordedRun(kind: 'solo' | 'group', ticks: number, seen: (s: GameState, t: number) => void = () => {}): GameState {
  const progress = progressOf({ lifeLevel: 3, fireLevel: 5, pierceLevel: 3, cannonSpeedLevel: 4, cannons: [15, 90, 270, 345], turrets: 2 });
  const s = kind === 'solo' ? createInitialState(5, progress, 'solo', 'classic') : groupState(['Ana', 'Ben', 'Cy'], 9, progress, 'divide');
  s.teleportMode = kind === 'group';
  startRun(s);
  for (const m of s.players) Object.assign(m, { grenades: 2, lasers: 1, turrets: 2 });
  for (let t = 0; t < ticks; t++) {
    step(s, s.players.map((_, p) => scriptedInput(p, t)));
    seen(s, t);
  }
  return s;
}
