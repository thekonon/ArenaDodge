import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { testRooms } from '../adventure/testRooms';
import { theWorld, useRooms } from '../adventure/theWorld';
import { addMember } from '../game/group';
import { groupPlayingState, member, playingState } from '../game/testUtils';
import { ARROW_INSET, BOSS_ARROW_COLOR, offscreenArrows } from './arrows';
import { playerLines, slotColor } from './players';

describe('Off-screen arrows', () => {
  it('none when everyone is on screen, and none on the old arena', () => {
    const g = groupPlayingState(2, 1, 'divide');
    expect(offscreenArrows(g, 1)).toEqual([]);
    const c = groupPlayingState(3, 1);
    member(c, 1).x = 950;
    c.boss = { x: 10, y: 10, hp: 5, maxHp: 5, shotTicks: 99 };
    expect(offscreenArrows(c, 1)).toEqual([]);
  });

  it('a teammate straight to the right: an arrow on the right edge, at mid height, pointing right', () => {
    const g = groupPlayingState(2, 1, 'divide');
    Object.assign(member(g, 0), { x: 960, y: 1440 });
    Object.assign(member(g, 1), { x: 2500, y: 1440 });
    const [a, ...rest] = offscreenArrows(g, 1);
    expect(rest).toEqual([]);
    expect(a!.x).toBeCloseTo(960 - ARROW_INSET);
    expect(a!.y).toBeCloseTo(320);
    expect(a!.angle).toBeCloseTo(0);
    expect(a!.color).toBe(slotColor(2));
    // And the teammate sees one back toward the first player, on the left edge.
    const [b] = offscreenArrows(g, 2);
    expect(b!.x).toBeCloseTo(ARROW_INSET);
    expect(b!.color).toBe(slotColor(1));
  });

  it('a boss off in a corner direction: the arrow meets the inset edge on the line from the centre', () => {
    const s = playingState(1, 'divide');
    const m = member(s, 0);
    Object.assign(m, { x: 960, y: 1440 });
    s.boss = { x: 960 + 2000, y: 1440 - 1000, hp: 5, maxHp: 5, shotTicks: 99 };
    const [a] = offscreenArrows(s);
    expect(a!.color).toBe(BOSS_ARROW_COLOR);
    // Direction (2000, −1000): it reaches the right inset edge first (466/2000 < 306/1000).
    expect(a!.x).toBeCloseTo(960 - ARROW_INSET);
    expect(a!.y).toBeCloseTo(320 - (466 * 1000) / 2000);
    expect(a!.angle).toBeCloseTo(Math.atan2(-1000, 2000));
  });

  it('a player who is out watches a teammate, and gets no arrow for the one they watch', () => {
    const g = groupPlayingState(3, 1, 'divide');
    Object.assign(member(g, 0), { x: 300, y: 1700, out: true });
    Object.assign(member(g, 1), { x: 2600, y: 300 });
    Object.assign(member(g, 2), { x: 300, y: 300 });
    const arrows = offscreenArrows(g, 1);
    expect(arrows.map((a) => a.color)).toEqual([slotColor(3)]);
  });
});

describe('arrows in an adventure', () => {
  beforeAll(() => useRooms(testRooms()));
  afterAll(() => useRooms(null));

  it('point to a teammate in the same room out of view, and never to one in another room', () => {
    const s = createAdventure(1, undefined, 'group');
    addMember(s, 'Ana');
    addMember(s, 'Ben');
    const ben = s.players[1]!;
    const hall = theWorld()!.rooms.find((r) => r.id === 'hall')!;
    Object.assign(ben, { x: hall.x + 1800, y: 640 });
    expect(offscreenArrows(s, 1)).toEqual([expect.objectContaining({ color: slotColor(2) })]);
    expect(playerLines(s, 1).map((l) => l.status)).toEqual(['The Hall', 'The Hall']);
    Object.assign(ben, { x: 300, y: 300 });
    expect(offscreenArrows(s, 1)).toEqual([]);
    expect(playerLines(s, 1).map((l) => l.status)).toEqual(['The Hall', 'Cellar']);
  });
});
