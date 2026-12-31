import { describe, expect, it } from 'vitest';
import { menuOpenAfter, menuView } from './adventureMenu';

const playing = { game: 'adventure', phase: 'playing' } as const;
const complete = { game: 'adventure', phase: 'complete' } as const;
const survival = { game: 'survival', phase: 'playing' } as const;

describe('Adventure menu', () => {
  it('opens and closes with a press while playing, and stays as it is without one', () => {
    expect(menuOpenAfter(false, true, playing)).toBe(true);
    expect(menuOpenAfter(true, true, playing)).toBe(false);
    expect(menuOpenAfter(true, false, playing)).toBe(true);
    expect(menuOpenAfter(false, false, playing)).toBe(false);
  });

  it('closes when the adventure is complete or left, and never opens in Survival', () => {
    expect(menuOpenAfter(true, false, complete)).toBe(false);
    expect(menuOpenAfter(false, true, complete)).toBe(false);
    expect(menuOpenAfter(true, false, null)).toBe(false);
    expect(menuOpenAfter(false, true, survival)).toBe(false);
  });

  it('shows the menu, Leave on the complete screen, or nothing', () => {
    expect(menuView(true, playing)).toBe('menu');
    expect(menuView(false, playing)).toBeNull();
    expect(menuView(false, complete)).toBe('complete');
    expect(menuView(true, survival)).toBeNull();
    expect(menuView(false, null)).toBeNull();
  });
});
