import { describe, expect, it } from 'vitest';
import { resolveEnemyCollisions } from './collisions';
import { playingState } from './testUtils';

function enemyOnPlayer(s: ReturnType<typeof playingState>) {
  return { x: s.player.x + 5, y: s.player.y };
}

describe('Touching an enemy ends the run', () => {
  it('an unshielded overlap ends the run', () => {
    const s = playingState();
    s.enemies = [enemyOnPlayer(s)];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('gameover');
  });

  it('a near miss does not', () => {
    const s = playingState();
    s.enemies = [{ x: s.player.x + 26.5, y: s.player.y }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
  });

  it('circles exactly touching at the edge do not count as overlapping', () => {
    const s = playingState();
    s.enemies = [{ x: s.player.x + 26, y: s.player.y }];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
  });
});

describe('Shield absorbs one hit', () => {
  it('a shielded hit uses the shield and removes that enemy', () => {
    const s = playingState();
    s.player.shielded = true;
    const hit = enemyOnPlayer(s);
    const other = { x: 50, y: 50 };
    s.enemies = [hit, other];
    resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
    expect(s.player.shielded).toBe(false);
    expect(s.enemies).toEqual([other]);
  });

  it('another enemy within 1 s of the shield breaking does not end the run', () => {
    const s = playingState();
    s.player.shielded = true;
    s.enemies = [enemyOnPlayer(s)];
    resolveEnemyCollisions(s);
    s.enemies = [enemyOnPlayer(s)];
    for (let t = 0; t < 59; t++) resolveEnemyCollisions(s);
    expect(s.phase).toBe('playing');
  });

  it('after the safety window an enemy ends the run', () => {
    const s = playingState();
    s.player.shielded = true;
    s.enemies = [enemyOnPlayer(s)];
    resolveEnemyCollisions(s);
    s.enemies = [enemyOnPlayer(s)];
    for (let t = 0; t < 61; t++) resolveEnemyCollisions(s);
    expect(s.phase).toBe('gameover');
  });
});
