import { describe, expect, it } from 'vitest';
import { step } from './step';
import { input, playingState, runTicks } from './testUtils';

describe('Shooting within a tick', () => {
  it('a point-blank shot kills the enemy before it can touch the player', () => {
    const s = playingState();
    // After moving 1.5 units this tick the enemy would sit 25.5 from the player (overlap < 26).
    s.enemies = [{ x: 507, y: 320 }];
    step(s, input({ fire: true, aim: { x: 900, y: 320 } }));
    expect(s.phase).toBe('playing');
    expect(s.enemies).toHaveLength(0);
    expect(s.kills).toBe(1);
  });

  it('without the shot, the same enemy ends the run', () => {
    const s = playingState();
    s.enemies = [{ x: 507, y: 320 }];
    step(s, input({ aim: { x: 900, y: 320 } }));
    expect(s.phase).toBe('gameover');
  });
});

describe('Scoring with kills', () => {
  it('3 enemies shot in the first 5 s gives 125', () => {
    const s = playingState();
    s.player.invulnerableTicks = 1_000_000;
    s.enemies = [{ x: 600, y: 320 }, { x: 700, y: 320 }, { x: 800, y: 320 }];
    runTicks(s, { fire: true, aim: { x: 960, y: 320 } }, 5 * 60);
    expect(s.kills).toBe(3);
    expect(s.score).toBe(125);
  });

  it('an enemy absorbed by the shield scores nothing', () => {
    const s = playingState();
    s.player.shielded = true;
    s.enemies = [{ x: 485, y: 320 }];
    step(s, input());
    expect(s.player.shielded).toBe(false);
    expect(s.enemies).toHaveLength(0);
    expect(s.kills).toBe(0);
    expect(s.score).toBe(0);
  });
});
