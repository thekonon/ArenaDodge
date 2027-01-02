import { expect, it } from 'vitest';
import type { Bullet } from '../game/types';
import { createAdventure } from './adventure';
import { toSnapshot } from '../net/messages';
import { unpackBullets } from './packedBullets';

it('bullets arrive exactly as they were sent, in about half the size', () => {
  const s = createAdventure(1);
  const plain: Bullet = { x: 73476.64, y: -1.9656666666666673, vx: -304.59, vy: 516.94, damage: 18, owner: 4 };
  const { owner: _, ...nobodys } = plain;
  s.bullets = [plain, nobodys, { ...plain, frost: true, strong: true, bounces: 2 }, { ...plain, arm: 'gust', damage: 0 }];
  const sent = toSnapshot(s);
  expect(sent.bullets).toEqual([]);
  expect(unpackBullets(JSON.parse(JSON.stringify(sent.shots)))).toStrictEqual(s.bullets);
  expect(JSON.stringify(sent.shots!.slice(0, 1)).length).toBeLessThan(JSON.stringify([plain]).length * 0.65);
});
