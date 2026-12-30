import { describe, expect, it } from 'vitest';
import { updateBoss } from './boss';
import { resolveEnemyCollisions } from './collisions';
import { ENEMY_MIN_SPAWN_DISTANCE, PICKUP_SPAWN_INTERVAL_TICKS, PLAYER_RADIUS, SCORE_PER_HIT, WAVE_DURATION_TICKS } from './constants';
import { bossHpForWave, enemyCountForWave, moveEnemies, spawnWave } from './enemies';
import { distance } from './math';
import { updatePowerUps } from './powerups';
import { currentFireInterval } from './shooting';
import { step } from './step';
import { createInitialState } from './state';
import { enemyAt, groupPlayingState, groupState, input, member, progressOf } from './testUtils';
import type { GameState, InputState } from './types';
import { NO_INPUT } from './types';

/** A fixed, busy input script; its result on seed 42 was recorded from the single-player code before co-op. */
function scriptedInput(t: number): InputState {
  const phase = Math.floor(t / 90) % 4;
  return {
    ...NO_INPUT,
    action: t === 0,
    fire: true,
    up: phase === 0,
    right: phase === 1,
    down: phase === 2,
    left: phase === 3,
    aim: { x: (t * 37) % 960, y: (t * 53) % 640 },
  };
}

function replay(state: GameState): unknown[] {
  for (let t = 0; t < 4000; t++) {
    step(state, [scriptedInput(t)]);
    if (state.phase !== 'playing' && t > 0) break;
  }
  const p = member(state, 0);
  return [
    state.phase,
    state.runTicks,
    state.wave,
    state.score,
    state.rng,
    state.hits,
    state.enemies.length,
    p.shotsFired,
    p.x,
    p.y,
    state.enemies[0],
    state.boss?.hp ?? null,
    state.shooters.length,
    state.shooterShots.length,
  ];
}

/**
 * The same script on seed 42, stopped on the last tick of wave 2 (or when the run ends). First recorded
 * before shooters were added; re-recorded on 2026-12-29 when wave 2 got walls. Wave 1 was checked to
 * end in exactly the same state as before; from wave 2 the walls change the run, which now ends there.
 * Those recordings are now the old arena's (`classic`); the Divide ones were recorded on 2026-12-30.
 */
function replayToEndOfWave2(state: GameState): unknown[] {
  for (let t = 0; t < 4000; t++) {
    step(state, [scriptedInput(t)]);
    if (state.phase !== 'playing' && t > 0) break;
    if (state.wave === 2 && state.waveTicks === WAVE_DURATION_TICKS - 1) break;
  }
  const p = member(state, 0);
  return [state.phase, state.runTicks, state.wave, state.score, state.rng, state.hits, p.shotsFired, p.x, p.y, state.enemies];
}

const CLASSIC_WAVES_1_2 = [
  'shop',
  726,
  2,
  320,
  744565506,
  4,
  73,
  720.3962078653276,
  228.59433501147902,
  [
    { x: 719.3398141832879, y: 204.40800662049259, tier: 1 },
    { x: 800.6128521175754, y: 395.49352828880546, tier: 1 },
    { x: 717.8342235747082, y: 473.3573299968152, tier: 1 },
    { x: 214.39364464077798, y: 324.4241149065657, tier: 1 },
    { x: 781.919267305509, y: 351.44060496440426, tier: 1 },
    { x: 250.93091469822323, y: 310.00025006709933, tier: 1 },
  ],
];

/**
 * The script's run on seed 42 on the old arena. First recorded from the single-player code before
 * co-op; re-recorded on 2026-12-29 when shooters arrived from wave 3, and again the same day when wave 2
 * got walls: the script walks into them and the run now ends in wave 2 (wave 1 checked unchanged).
 */
const CLASSIC_RUN = [
  'shop',
  726,
  2,
  320,
  744565506,
  4,
  6,
  73,
  720.3962078653276,
  228.59433501147902,
  { x: 719.3398141832879, y: 204.40800662049259, tier: 1 },
  null,
  0,
  0,
];

/**
 * The same two replays on Divide, where a run is played since the scrolling map came (recorded on
 * 2026-12-30). The script's aim is the same map points as before, so on Divide it mostly fires up and
 * to the left from the start room. Enemies come from just off-screen and walk around the walls.
 * Re-recorded the same day when spawns got a short way in: enemies no longer appear behind the
 * walls (the first recording had four waiting on the far side of the upright wall), so they reach
 * the player sooner and the run now ends in wave 2.
 */
const WAVES_1_2 = [
  'shop',
  1280,
  2,
  410,
  1823989555,
  4,
  128,
  1320,
  1168,
  [
    { x: 1226.136050376972, y: 1227.3997644286928, tier: 1 },
    { x: 1109.1340985760992, y: 1190.057118350743, tier: 1 },
    { x: 1225.129262244262, y: 1233.6573128927623, tier: 1 },
    { x: 1306.5363522484477, y: 1188.9313891350093, tier: 1 },
    { x: 1195.5715844231067, y: 1235.4713130865284, tier: 1 },
  ],
];

const RECORDED_RUN = [
  'shop',
  1280,
  2,
  410,
  1823989555,
  4,
  5,
  128,
  1320,
  1168,
  { x: 1226.136050376972, y: 1227.3997644286928, tier: 1 },
  null,
  0,
  0,
];

describe('solo is unchanged', () => {
  it('waves 1–2 play exactly as recorded', () => {
    expect(replayToEndOfWave2(createInitialState(42))).toEqual(WAVES_1_2);
  });

  it('replays the recorded run exactly', () => {
    expect(replay(createInitialState(42))).toEqual(RECORDED_RUN);
  });

  it('on the old arena, both replays still play exactly as recorded there', () => {
    expect(replayToEndOfWave2(createInitialState(42, undefined, 'solo', 'classic'))).toEqual(CLASSIC_WAVES_1_2);
    expect(replay(createInitialState(42, undefined, 'solo', 'classic'))).toEqual(CLASSIC_RUN);
  });

  it('a group with one player plays exactly like solo (P = 1 means no scaling)', () => {
    const state = groupState(['Ana'], 42, undefined, 'divide');
    step(state, [input()]); // leave the shop's start guard behind
    state.shopTicks = 1000;
    state.phase = 'start'; // so the script's first Space starts the run, like solo
    expect(replay(state)).toEqual(RECORDED_RUN);
  });
});

describe('who plays a group run', () => {
  it('starts every member near the centre, not on top of each other', () => {
    const s = groupPlayingState(2);
    expect(s.players.every((m) => m.inRun && !m.out)).toBe(true);
    expect(distance(member(s, 0), member(s, 1))).toBeGreaterThan(2 * PLAYER_RADIUS);
    for (const m of s.players) expect(distance(m, { x: 480, y: 320 })).toBeLessThanOrEqual(60.0001);
  });

  it('each character follows only its own input', () => {
    const s = groupPlayingState(2);
    const a = { ...member(s, 0) };
    const b = { ...member(s, 1) };
    step(s, [input({ right: true }), input()]);
    expect(member(s, 0).x).toBeGreaterThan(a.x);
    expect(member(s, 1).x).toBe(b.x);
    expect(member(s, 1).y).toBe(b.y);
  });

  it('shares upgrade levels: every player fires at the group Attack Speed', () => {
    const s = groupPlayingState(2);
    s.progress = progressOf({ fireLevel: 3, cannons: [90, 270] });
    expect(currentFireInterval(s, member(s, 0))).toBe(7);
    expect(currentFireInterval(s, member(s, 1))).toBe(7);
    s.enemies = [];
    const aim = { x: 480, y: 0 };
    step(s, [input({ fire: true, aim }), input({ fire: true, aim })]);
    // Each player's 1st shot: no cannons yet (cannons fire on every 5th shot at level 0).
    expect(s.bullets).toHaveLength(2);
  });
});

describe('enemies, boss and spawns follow the nearest active player', () => {
  it('an enemy moves toward the nearer player', () => {
    const s = groupPlayingState(2);
    Object.assign(member(s, 0), { x: 200, y: 320 });
    Object.assign(member(s, 1), { x: 800, y: 320 });
    s.enemies = [enemyAt(300, 320)];
    moveEnemies(s);
    expect(s.enemies[0]!.x).toBeLessThan(300);
  });

  it('ignores a player who is out', () => {
    const s = groupPlayingState(2);
    Object.assign(member(s, 0), { x: 200, y: 320, out: true });
    Object.assign(member(s, 1), { x: 800, y: 320 });
    s.enemies = [enemyAt(300, 320)];
    moveEnemies(s);
    expect(s.enemies[0]!.x).toBeGreaterThan(300);
  });

  it('the boss aims its volley at the nearest active player', () => {
    const s = groupPlayingState(2);
    s.boss = { x: 480, y: 320, hp: 50, maxHp: 50, shotTicks: 1 };
    Object.assign(member(s, 0), { x: 330, y: 320 }); // 150 to the left
    Object.assign(member(s, 1), { x: 880, y: 320 }); // 400 to the right
    updateBoss(s);
    expect(s.bossShots).toHaveLength(3);
    for (const shot of s.bossShots) {
      const deg = (Math.atan2(shot.vy, shot.vx) * 180) / Math.PI;
      expect(Math.abs(Math.abs(deg) - 180)).toBeLessThanOrEqual(20.0001);
    }
  });

  it('spawns enemies away from every player', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = groupPlayingState(2, seed);
      Object.assign(member(s, 0), { x: 20, y: 320 });
      Object.assign(member(s, 1), { x: 940, y: 320 });
      s.wave = 3;
      spawnWave(s);
      for (const e of s.enemies) {
        for (const m of s.players) expect(distance(e, m)).toBeGreaterThanOrEqual(ENEMY_MIN_SPAWN_DISTANCE);
      }
    }
  });
});

describe('waves scale with players', () => {
  it('uses round((2 + 2N) × (1 + 0.5 × (P − 1))) enemies and scales the boss the same way', () => {
    expect(enemyCountForWave(1, 4)).toBe(10);
    expect(enemyCountForWave(5, 2)).toBe(18);
    expect(enemyCountForWave(3, 1)).toBe(8);
    expect(bossHpForWave(5, 2)).toBe(75);
    expect(bossHpForWave(10, 1)).toBe(100);
  });

  it('four players get 10 enemies in wave 1', () => {
    expect(groupPlayingState(4).enemies).toHaveLength(10);
  });

  it('two players get 18 enemies and a 75-health boss on wave 5', () => {
    const s = groupPlayingState(2);
    s.wave = 5;
    spawnWave(s);
    expect(s.enemies.length + s.shooters.length).toBe(18);
    expect(s.shooters).toHaveLength(4);
    expect(s.boss?.hp).toBe(75);
  });

  it('keeps P for the whole run, even when players are out', () => {
    const s = groupPlayingState(2);
    member(s, 1).out = true;
    s.wave = 2;
    spawnWave(s);
    expect(s.enemies).toHaveLength(9);
  });
});

describe('out for the run', () => {
  it('puts a hit player out while the run goes on', () => {
    const s = groupPlayingState(2);
    s.enemies = [enemyAt(member(s, 0).x, member(s, 0).y)];
    resolveEnemyCollisions(s);
    expect(member(s, 0).out).toBe(true);
    expect(member(s, 1).out).toBe(false);
    expect(s.phase).toBe('playing');
  });

  it('ends the run when the last player is hit, banking the team score once', () => {
    const s = groupPlayingState(2);
    member(s, 0).out = true;
    s.score = 1200;
    s.progress.coins = 300;
    s.enemies = [enemyAt(member(s, 1).x, member(s, 1).y)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('shop');
    expect(s.progress.coins).toBe(1500);
    resolveEnemyCollisions(s);
    expect(s.progress.coins).toBe(1500);
  });

  it('a player who is out does not move or shoot', () => {
    const s = groupPlayingState(2);
    s.enemies = [];
    const out = member(s, 0);
    out.out = true;
    const at = { x: out.x, y: out.y };
    step(s, [input({ right: true, fire: true }), input()]);
    expect({ x: out.x, y: out.y }).toEqual(at);
    expect(s.bullets).toHaveLength(0);
  });

  it('a shield only protects its own player', () => {
    const s = groupPlayingState(2);
    member(s, 0).shielded = true;
    s.enemies = [enemyAt(member(s, 0).x, member(s, 0).y), enemyAt(member(s, 1).x, member(s, 1).y)];
    resolveEnemyCollisions(s);
    expect(member(s, 0).out).toBe(false);
    expect(member(s, 0).shielded).toBe(false);
    expect(member(s, 1).out).toBe(true);
  });
});

describe('team score', () => {
  it('counts every player’s hits', () => {
    const s = groupPlayingState(2);
    s.enemies = [enemyAt(member(s, 0).x + 60, member(s, 0).y), enemyAt(member(s, 1).x + 60, member(s, 1).y)];
    const aims = [0, 1].map((i) => ({ x: member(s, i).x + 300, y: member(s, i).y }));
    for (let t = 0; t < 10; t++) step(s, [input({ fire: true, aim: aims[0]! }), input({ fire: true, aim: aims[1]! })]);
    expect(s.hits).toBe(2);
    expect(s.score).toBe(2 * SCORE_PER_HIT);
  });
});

describe('pickups in a group', () => {
  it('goes to the player who touches it, and only they get the effect', () => {
    const s = groupPlayingState(2);
    s.pickup = { x: member(s, 1).x, y: member(s, 1).y, kind: 'rapidFire', ageTicks: 0 };
    updatePowerUps(s);
    expect(s.pickup).toBeNull();
    expect(member(s, 1).rapidFireTicks).toBeGreaterThan(0);
    expect(member(s, 0).rapidFireTicks).toBe(0);
  });

  it('offers no Shield while every active player is shielded', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = groupPlayingState(2, seed);
      for (const m of s.players) m.shielded = true;
      s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
      updatePowerUps(s);
      expect(s.pickup?.kind).not.toBe('shield');
    }
  });

  it('can offer a Shield while one player is unshielded', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const s = groupPlayingState(2, seed);
      member(s, 0).shielded = true;
      s.pickupTimerTicks = PICKUP_SPAWN_INTERVAL_TICKS - 1;
      updatePowerUps(s);
      kinds.add(s.pickup!.kind);
    }
    expect(kinds.has('shield')).toBe(true);
  });
});
