import { describe, expect, it } from 'vitest';
import { WAVE_DURATION_TICKS } from './constants';
import { advanceWave } from './enemies';
import { activeBoosts, bossHealth, grenadeCount, isWaveWarning, laserCount, livesHud, secondsUntilNextWave, teleportMessage } from './hud';
import { playingState } from './testUtils';

describe('Teleport countdown', () => {
  it('names the map and counts 3, 2, 1; nothing when no teleport is coming', () => {
    const s = playingState();
    expect(teleportMessage(s)).toBeNull();
    s.teleportTo = 'ruins';
    const at = [180, 121, 120, 61, 60, 1].map((left) => {
      s.waveTicks = WAVE_DURATION_TICKS - left;
      return teleportMessage(s);
    });
    expect(at).toEqual([3, 3, 2, 2, 1, 1].map((n) => `Teleporting to Ruins in ${n}`));
  });
});

describe('HUD grenade count', () => {
  it('shows how many grenades the viewed player holds', () => {
    const s = playingState();
    expect(grenadeCount(s)).toBe(0);
    s.players[0]!.grenades = 1;
    expect(grenadeCount(s, s.players[0])).toBe(1);
  });

  it('shows the laser while the player holds one', () => {
    const s = playingState();
    expect(laserCount(s)).toBe(0);
    s.players[0]!.lasers = 1;
    expect(laserCount(s, s.players[0])).toBe(1);
    expect(laserCount(s, undefined)).toBe(1); // the solo player by default
  });
});

describe('HUD next-wave countdown', () => {
  it('shows 15 at the start of a wave', () => {
    expect(secondsUntilNextWave(playingState())).toBe(15);
  });

  it('rounds up: 8 after 7.5 s', () => {
    const s = playingState();
    s.waveTicks = 450;
    expect(secondsUntilNextWave(s)).toBe(8);
  });

  it('shows 1 in the final second, never 0', () => {
    const s = playingState();
    s.waveTicks = 870;
    expect(secondsUntilNextWave(s)).toBe(1);
    s.waveTicks = WAVE_DURATION_TICKS - 1;
    expect(secondsUntilNextWave(s)).toBe(1);
  });

  it('is in the warning colour with 3 s left', () => {
    const s = playingState();
    s.waveTicks = WAVE_DURATION_TICKS - 3 * 60;
    expect(secondsUntilNextWave(s)).toBe(3);
    expect(isWaveWarning(s)).toBe(true);
  });

  it('is in the normal colour with 4 s left', () => {
    const s = playingState();
    s.waveTicks = WAVE_DURATION_TICKS - 4 * 60;
    expect(secondsUntilNextWave(s)).toBe(4);
    expect(isWaveWarning(s)).toBe(false);
  });

  it('restarts at 15 when wave 3 begins', () => {
    const s = playingState();
    s.wave = 2;
    for (let t = 0; t < WAVE_DURATION_TICKS; t++) advanceWave(s);
    expect(s.wave).toBe(3);
    expect(secondsUntilNextWave(s)).toBe(15);
  });
});

describe('HUD active boosts', () => {
  it('shows Rapid Fire with 7 s at 6.5 s remaining, and not Speed Boost', () => {
    const s = playingState();
    s.players[0]!.rapidFireTicks = 390;
    expect(activeBoosts(s)).toEqual([{ kind: 'rapidFire', seconds: 7 }]);
  });

  it('lists nothing once boosts have run out', () => {
    const s = playingState();
    s.players[0]!.rapidFireTicks = 0;
    s.players[0]!.speedBoostTicks = 0;
    expect(activeBoosts(s)).toEqual([]);
  });

  it('lists both when both are active', () => {
    const s = playingState();
    s.players[0]!.rapidFireTicks = 600;
    s.players[0]!.speedBoostTicks = 1;
    expect(activeBoosts(s)).toEqual([
      { kind: 'rapidFire', seconds: 10 },
      { kind: 'speed', seconds: 1 },
    ]);
  });
});

describe('Boss health bar', () => {
  it('is null with no boss alive', () => {
    expect(bossHealth(playingState())).toBeNull();
  });

  it('shows the boss health and maximum', () => {
    const s = playingState();
    s.boss = { x: 100, y: 100, hp: 37, maxHp: 50, shotTicks: 60 };
    expect(bossHealth(s)).toEqual({ hp: 37, max: 50 });
  });
});

describe('HUD lives', () => {
  it('shows nothing about lives at Extra Life level 0', () => {
    const s = playingState();
    expect(livesHud(s, s.players[0]!)).toBeNull();
  });

  it('shows held and empty hearts, and how far the next life is', () => {
    const s = playingState();
    s.progress.lifeLevel = 3;
    Object.assign(s.players[0]!, { lives: 2, killsTowardLife: 63, wavesTowardLife: 2 });
    expect(livesHud(s, s.players[0]!)).toEqual({ hearts: '♥♥♡♡', next: 'next ♥: 37 kills · 3 waves' });
  });
});
