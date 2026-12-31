import { expect, it } from 'vitest';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import { theWorld, worldMistakes } from './theWorld';

it('the rooms in the world folder have no mistakes', () => {
  expect(worldMistakes()).toEqual([]);
  expect(theWorld()!.rooms.length).toBeGreaterThan(0);
  for (const room of theWorld()!.rooms) expect(room.w * room.h).toBeGreaterThanOrEqual(SCREEN_WIDTH * SCREEN_HEIGHT);
});
