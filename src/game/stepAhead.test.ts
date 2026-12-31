import { describe, expect, it } from 'vitest';
import { BOSS_SHOT_INTERVAL_TICKS, WAVE_DURATION_TICKS } from './constants';
import { noise, recordedRun, scriptedInput } from './recordedRun';
import { step, stepAhead } from './step';
import { enemyAt, groupPlayingState, input, member } from './testUtils';
import { pathField, pathFieldStats, withReplayedPaths } from './walls';
import type { GameState, InputState } from './types';

describe('Splitting the playing tick', () => {
  // Written down before the split: the random generator's state depends on every draw before it.
  it('leaves a recorded solo run as it was', () => {
    expect(recordedRun('solo', 3000)).toMatchObject({ rng: 1154272348, wave: 8, score: 3198, hits: 156, progressRevision: 3 });
  });

  it('leaves a recorded group run with a pause and a teleport as it was', () => {
    const s = recordedRun('group', 2700);
    expect(s).toMatchObject({ rng: -1738234113, wave: 7, score: 4233, hits: 231, progressRevision: 1, mapId: 'classic' });
    expect(member(s, 0).x).toBeCloseTo(593.1370849898485, 6);
  });
});

/** What only the server may change during a run. */
const decided = (s: GameState) => ({
  rng: s.rng,
  phase: s.phase,
  paused: s.paused,
  wave: s.wave,
  waveTicks: s.waveTicks,
  mapId: s.mapId,
  teleportTo: s.teleportTo,
  score: s.score,
  hits: s.hits,
  bossBonus: s.bossBonus,
  pickup: s.pickup,
  progress: s.progress,
  progressRevision: s.progressRevision,
  players: s.players.map((m) => [m.lives, m.shielded, m.invulnerableTicks, m.killsTowardLife, m.wavesTowardLife, m.out, m.inRun, m.outTick]),
});

describe('stepAhead', () => {
  it('decides nothing, however the run goes', () => {
    let compared = 0;
    const saved: GameState[] = [];
    recordedRun('group', 2700, (s, t) => {
      if (t % 300 === 299 && s.phase === 'playing' && !s.paused) saved.push(structuredClone(s));
    });
    for (const [i, s] of saved.entries()) {
      s.pickup = { kind: 'shield', x: member(s, 0).x, y: member(s, 0).y, ageTicks: 5 };
      const before = structuredClone(decided(s));
      for (let t = 0; t < 60; t++) stepAhead(s, s.players.map((_, p) => scriptedInput(p, t + Math.floor(noise(i) * 500))));
      expect(decided(s), `save ${i}`).toEqual(before);
      compared++;
    }
    expect(compared).toBeGreaterThan(5);
  });

  it('takes no life, shield or pickup, and does not end the run, wave or boss countdown', () => {
    const s = groupPlayingState(1);
    s.teleportMode = true;
    const m = member(s, 0);
    s.enemies = [enemyAt(m.x, m.y, 4)];
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    for (let t = 0; t < 5; t++) stepAhead(s, [input()]);
    expect([m.out, s.phase, s.wave, s.waveTicks]).toEqual([false, 'playing', 1, WAVE_DURATION_TICKS - 1]);
    s.enemies = [];
    s.boss = { x: m.x + 200, y: m.y, hp: 1, maxHp: 50, shotTicks: 3 };
    const fire = input({ fire: true, aim: { x: m.x + 200, y: m.y } });
    const rng = s.rng;
    for (let t = 0; t < 60; t++) stepAhead(s, [fire]);
    // Gone from the screen, but no bonus, kill or next map until the server says so.
    expect([s.boss, s.teleportTo, s.bossBonus, s.hits, m.killsTowardLife, s.rng]).toEqual([null, null, 0, 0, 0, rng]);
  });

  it('holds the boss volley and starts its countdown again', () => {
    const s = groupPlayingState(1);
    s.enemies = [];
    s.boss = { x: 60, y: 60, hp: 50, maxHp: 50, shotTicks: 1 };
    stepAhead(s, [input()]);
    expect([s.bossShots.length, s.boss.shotTicks]).toEqual([0, BOSS_SHOT_INTERVAL_TICKS]);
  });

  it('moves, shoots, throws, fires the laser and places a turret exactly like step', () => {
    const real = groupPlayingState(2, 3, 'divide');
    for (const m of real.players) Object.assign(m, { grenades: 2, lasers: 1, turrets: 1, invulnerableTicks: 1000 });
    const ahead = structuredClone(real);
    const at = member(real, 0);
    const script: Partial<InputState>[] = [
      { right: true, fire: true, aim: { x: at.x + 300, y: at.y } },
      { right: true, down: true, fire: true, grenade: true },
      { up: true, turret: true },
      { up: true, place: true, aim: { x: at.x + 80, y: at.y + 40 } },
      { left: true, fire: true, autoFire: true },
      { laser: true },
    ];
    for (let t = 0; t < 90; t++) {
      const inputs = [input(script[Math.floor(t / 15)]), input({ down: true })];
      if (t % 15 !== 0) Object.assign(inputs[0]!, { grenade: false, turret: false, place: false, laser: false });
      step(real, inputs);
      stepAhead(ahead, inputs);
      for (const key of ['enemies', 'shooters', 'bullets', 'grenades', 'blasts', 'laserBeams', 'turrets'] as const) expect(ahead[key], `${key} at ${t}`).toEqual(real[key]);
      expect(ahead.players.map((m) => [m.x, m.y, m.aimDir, m.shotsFired, m.grenades, m.lasers, m.turrets])).toEqual(real.players.map((m) => [m.x, m.y, m.aimDir, m.shotsFired, m.grenades, m.lasers, m.turrets]));
    }
    expect([member(ahead, 0).grenades, member(ahead, 0).lasers, ahead.turrets.length]).toEqual([1, 0, 1]);
  });

  it('finds the same ways as the server, and none twice when the same ticks are replayed', () => {
    const s = groupPlayingState(3, 5, 'fortress');
    s.turrets = [{ x: 900, y: 900, hp: 20, owner: 1, cooldownTicks: 0, bossTouchTicks: 0 }];
    const replay = () => {
      for (let i = 0; i < 6; i++) {
        member(s, 0).x = 1000 + 25 * i;
        for (const cls of ['small', 'boss'] as const) {
          let ahead!: Float64Array;
          withReplayedPaths(() => (ahead = pathField(s, cls)));
          expect(Buffer.from(ahead.buffer).equals(Buffer.from(pathField(s, cls).buffer)), `${cls} ${i}`).toBe(true);
        }
      }
    };
    replay();
    const before = pathFieldStats.computed;
    for (let i = 0; i < 6; i++) {
      member(s, 0).x = 1000 + 25 * i;
      withReplayedPaths(() => void (pathField(s, 'small'), pathField(s, 'boss')));
    }
    expect(pathFieldStats.computed).toBe(before);
  });

  it('does nothing in the shop or while paused', () => {
    const s = groupPlayingState(1);
    s.paused = true;
    const before = structuredClone(s);
    stepAhead(s, [input({ right: true, fire: true })]);
    expect(s).toEqual(before);
  });
});
