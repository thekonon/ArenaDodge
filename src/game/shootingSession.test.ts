import { describe, expect, it } from 'vitest';
import { step } from './step';
import { enemyAt, input, playingState, runTicks } from './testUtils';

describe('Shooting within a tick', () => {
  it('a point-blank shot kills the enemy before it can touch the player', () => {
    const s = playingState();
    // After moving 1.5 units this tick the enemy would sit 25.5 from the player (overlap < 26).
    s.enemies = [enemyAt(507, 320)];
    step(s, input({ fire: true, aim: { x: 900, y: 320 } }));
    expect(s.phase).toBe('playing');
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(1);
  });

  it('without the shot, the same enemy ends the run', () => {
    const s = playingState();
    s.enemies = [enemyAt(507, 320)];
    step(s, input({ aim: { x: 900, y: 320 } }));
    expect(s.phase).toBe('shop');
  });
});

describe('Scoring with kills', () => {
  it('3 enemies shot in the first 5 s gives 75 (30 for time, 45 for kills)', () => {
    const s = playingState();
    s.players[0]!.invulnerableTicks = 1_000_000;
    // A 4th enemy behind the player stays alive, as in a real wave 1, so the wave isn't cleared early.
    s.enemies = [enemyAt(600, 320), enemyAt(700, 320), enemyAt(800, 320), enemyAt(40, 40)];
    runTicks(s, { fire: true, aim: { x: 960, y: 320 } }, 5 * 60);
    expect(s.hits).toBe(3);
    expect(s.score).toBe(75);
  });

  it('an enemy absorbed by the shield scores nothing', () => {
    const s = playingState();
    s.players[0]!.shielded = true;
    s.enemies = [enemyAt(485, 320)];
    step(s, input());
    expect(s.players[0]!.shielded).toBe(false);
    expect(s.enemies).toHaveLength(0);
    expect(s.hits).toBe(0);
    expect(s.score).toBe(0);
  });
});
