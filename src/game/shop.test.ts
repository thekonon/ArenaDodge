import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from './constants';
import { resolveEnemyCollisions } from './collisions';
import { buyUpgrade, endRun, fireRateAtLevel, needsCannon, speedAtLevel, upgradeCost } from './shop';
import { DEFAULT_PROGRESS } from './state';
import { step } from './step';
import { enemyAt, groupPlayingState, input, playingState, progressOf, runTicks } from './testUtils';
import type { GameState } from './types';

function inShop(progress = progressOf({ coins: 0, speedLevel: 0, fireLevel: 0 })): GameState {
  const s = playingState();
  s.progress = { ...progress };
  endRun(s); // score 0, so the wallet is unchanged
  return s;
}

describe('Upgrade prices', () => {
  const speedCost = (speedLevel: number) => upgradeCost(progressOf({ speedLevel }), 'speed');
  const fireCost = (fireLevel: number) => upgradeCost(progressOf({ fireLevel }), 'fire');
  it('first level costs 150', () => expect(speedCost(0)).toBe(150));
  it('level 4 from level 3 costs 600', () => expect(fireCost(3)).toBe(600));
  it('levels cost 150, 300, 450, 600, 750', () => {
    expect([0, 1, 2, 3, 4].map(speedCost)).toEqual([150, 300, 450, 600, 750]);
  });
  it('a maxed upgrade has no price', () => {
    expect(speedCost(5)).toBeNull();
    expect(fireCost(5)).toBeNull();
  });
});

describe('Piercing upgrade', () => {
  const pierceCost = (pierceLevel: number) => upgradeCost(progressOf({ pierceLevel }), 'pierce');
  it('costs 300, 600, 900, then nothing at level 3', () => {
    expect([0, 1, 2, 3].map(pierceCost)).toEqual([300, 600, 900, null]);
  });

  it('key 4 with 400 coins buys level 1 and leaves 100', () => {
    const s = inShop(progressOf({ coins: 400 }));
    step(s, input({ buy4: true }));
    expect(s.progress).toEqual(progressOf({ coins: 100, pierceLevel: 1 }));
  });

  it('cannot go past level 3', () => {
    const s = inShop(progressOf({ coins: 5000, pierceLevel: 3 }));
    expect(buyUpgrade(s, 'pierce')).toBe(false);
    expect(s.progress.coins).toBe(5000);
  });
});

describe('Cannons upgrade', () => {
  it('key 5 with 700 coins buys cannon 1 (the former Side Gun) at 180°, leaving 200', () => {
    const s = inShop(progressOf({ coins: 700 }));
    step(s, input({ buy5: true }));
    expect(s.progress).toEqual(progressOf({ coins: 200, cannons: [180] }));
  });

  it('key 5 with 1,000 coins and 1 cannon buys cannon 2 at 90°, leaving 250', () => {
    const s = inShop(progressOf({ coins: 1000, cannons: [180] }));
    step(s, input({ buy5: true }));
    expect(s.progress).toEqual(progressOf({ coins: 250, cannons: [180, 90] }));
  });

  it('cannons cost 500, 750, 1,000, 1,250, then MAX', () => {
    const costs = [[], [180], [180, 90], [180, 90, 270], [180, 90, 270, 45]].map((cannons) =>
      upgradeCost(progressOf({ cannons }), 'cannon'),
    );
    expect(costs).toEqual([500, 750, 1000, 1250, null]);
  });

  it('all 4 owned: key 5 changes nothing', () => {
    const s = inShop(progressOf({ coins: 5000, cannons: [180, 90, 270, 45] }));
    step(s, input({ buy5: true }));
    expect(s.progress).toEqual(progressOf({ coins: 5000, cannons: [180, 90, 270, 45] }));
  });

  it('buying never changes the default progress', () => {
    const s = inShop(progressOf({ coins: 700 }));
    step(s, input({ buy5: true }));
    expect(DEFAULT_PROGRESS.cannons).toEqual([]);
  });

  it('shop keys do nothing during a run', () => {
    const s = playingState();
    s.progress = progressOf({ coins: 5000, cannons: [180] });
    step(s, input({ buy4: true, buy5: true, layout: true }));
    expect(s.progress).toEqual(progressOf({ coins: 5000, cannons: [180] }));
    expect(s.players[0]!.layoutOpen).toBe(false);
  });
});

describe('Cannon Speed upgrade', () => {
  const cannonSpeedCost = (cannonSpeedLevel: number) => upgradeCost(progressOf({ cannonSpeedLevel }), 'cannonSpeed');
  it('costs 400, 800, 1,200, 1,600, then nothing at level 4', () => {
    expect([0, 1, 2, 3, 4].map(cannonSpeedCost)).toEqual([400, 800, 1200, 1600, null]);
  });

  it('key 6 with 1,000 coins at level 1 buys level 2 and leaves 200', () => {
    const s = inShop(progressOf({ coins: 1000, cannonSpeedLevel: 1, cannons: [180] }));
    step(s, input({ buy6: true }));
    expect(s.progress).toEqual(progressOf({ coins: 200, cannonSpeedLevel: 2, cannons: [180] }));
  });

  it('maxed: key 6 at level 4 changes nothing', () => {
    const s = inShop(progressOf({ coins: 5000, cannonSpeedLevel: 4 }));
    step(s, input({ buy6: true }));
    expect(s.progress).toEqual(progressOf({ coins: 5000, cannonSpeedLevel: 4 }));
  });

  it('cannot be bought before owning a cannon, and can right after the first one', () => {
    const s = inShop(progressOf({ coins: 900 }));
    expect(needsCannon(s.progress, 'cannonSpeed')).toBe(true);
    const revision = s.progressRevision;
    step(s, input({ buy6: true }));
    expect(s.progress).toEqual(progressOf({ coins: 900 }));
    expect(s.progressRevision).toBe(revision);
    step(s, input({ buy5: true }));
    expect(needsCannon(s.progress, 'cannonSpeed')).toBe(false);
    step(s, input({ buy6: true }));
    expect(s.progress).toEqual(progressOf({ coins: 0, cannonSpeedLevel: 1, cannons: [180] }));
  });

  it('levels from an older save stay and wait for a cannon; at the last level there is nothing to wait for', () => {
    const s = inShop(progressOf({ coins: 5000, cannonSpeedLevel: 2 }));
    step(s, input({ buy6: true }));
    expect(s.progress).toEqual(progressOf({ coins: 5000, cannonSpeedLevel: 2 }));
    expect(needsCannon(s.progress, 'cannonSpeed')).toBe(true);
    expect(needsCannon(progressOf({ cannonSpeedLevel: 4 }), 'cannonSpeed')).toBe(false);
  });

  it('no other upgrade needs a cannon', () => {
    for (const u of ['life', 'speed', 'fire', 'pierce', 'cannon'] as const) expect(needsCannon(progressOf({}), u)).toBe(false);
  });

  it("in a group, one member's first cannon lets another buy it, also in the pause shop", () => {
    const s = groupPlayingState(2);
    s.paused = true;
    s.progress = progressOf({ coins: 900 });
    step(s, [input(), input({ buy6: true })]);
    expect(s.progress.coins).toBe(900);
    step(s, [input({ buy5: true }), input()]);
    step(s, [input(), input({ buy6: true })]);
    expect(s.progress).toEqual(progressOf({ coins: 0, cannonSpeedLevel: 1, cannons: [180] }));
  });

  it('not with too few coins', () => {
    const s = inShop(progressOf({ coins: 399, cannons: [180] }));
    expect(buyUpgrade(s, 'cannonSpeed')).toBe(false);
    expect(s.progress.cannonSpeedLevel).toBe(0);
  });
});

describe('Upgrade effects shown in the shop', () => {
  it('Movement Speed: 240 at level 0, 312 at level 3, 360 at level 5', () => {
    expect([0, 3, 5].map(speedAtLevel)).toEqual([240, 312, 360]);
  });
  it('Attack Speed: 6/s at level 0, 12/s at level 5', () => {
    expect(fireRateAtLevel(0)).toBe(6);
    expect(fireRateAtLevel(5)).toBe(12);
  });
});

describe('Buying an upgrade', () => {
  it('an affordable purchase takes the price and raises the level', () => {
    const s = inShop(progressOf({ coins: 500, speedLevel: 1, fireLevel: 0 }));
    const rev = s.progressRevision;
    expect(buyUpgrade(s, 'speed')).toBe(true);
    expect(s.progress).toEqual(progressOf({ coins: 200, speedLevel: 2, fireLevel: 0 }));
    expect(s.progressRevision).toBe(rev + 1);
  });

  it('not enough coins changes nothing', () => {
    const s = inShop(progressOf({ coins: 100, speedLevel: 0, fireLevel: 0 }));
    const rev = s.progressRevision;
    expect(buyUpgrade(s, 'fire')).toBe(false);
    expect(s.progress).toEqual(progressOf({ coins: 100, speedLevel: 0, fireLevel: 0 }));
    expect(s.progressRevision).toBe(rev);
  });

  it('buying at MAX changes nothing', () => {
    const s = inShop(progressOf({ coins: 5000, speedLevel: 5, fireLevel: 0 }));
    expect(buyUpgrade(s, 'speed')).toBe(false);
    expect(s.progress).toEqual(progressOf({ coins: 5000, speedLevel: 5, fireLevel: 0 }));
  });

  it('keys 2 and 3 buy through the shop', () => {
    const s = inShop(progressOf({ coins: 450, speedLevel: 0, fireLevel: 0 }));
    step(s, input({ buy2: true }));
    step(s, input({ buy3: true }));
    expect(s.progress).toEqual(progressOf({ coins: 150, speedLevel: 1, fireLevel: 1 }));
  });
});

describe('Shop rows in groups: keys follow the rows', () => {
  it('1 to 7 buy Extra Life, Movement Speed, Attack Speed, Piercing, a cannon, Cannon Speed and a turret; 8 (Wall) is pause-only', () => {
    const s = inShop(progressOf({ coins: 10_000 }));
    const bought = () => {
      const p = s.progress;
      return [p.lifeLevel, p.speedLevel, p.fireLevel, p.pierceLevel, p.cannons.length, p.cannonSpeedLevel, p.turrets];
    };
    const expected = [0, 0, 0, 0, 0, 0, 0];
    for (let key = 1; key <= 7; key++) {
      step(s, input({ [`buy${key}`]: true }));
      expected[key - 1] = 1;
      expect(bought()).toEqual(expected);
    }
    const coins = s.progress.coins;
    step(s, input({ buy8: true }));
    expect(s.progress.coins).toBe(coins);
    expect(s.players[0]!.placing).toBeFalsy();
  });

  it('the old Movement Speed key, 1, now buys Extra Life', () => {
    const s = inShop(progressOf({ coins: 500, speedLevel: 1 }));
    step(s, input({ buy1: true }));
    expect([s.progress.lifeLevel, s.progress.speedLevel, s.progress.coins]).toEqual([1, 1, 100]);
  });
});

describe('Shop opens after every death / Banking the score', () => {
  function dieWithScore(score: number, wallet: number): GameState {
    const s = playingState();
    s.progress.coins = wallet;
    s.score = score;
    s.wave = 3;
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y)];
    resolveEnemyCollisions(s);
    return s;
  }

  it('dying opens the shop with the run results', () => {
    const s = dieWithScore(640, 750);
    expect(s.phase).toBe('shop');
    expect(s.score).toBe(640);
    expect(s.wave).toBe(3);
    expect(s.lastRunCoins).toBe(640);
    expect(s.progress.coins).toBe(1390);
  });

  it('the score becomes coins: 200 + 640 = 840', () => {
    expect(dieWithScore(640, 200).progress.coins).toBe(840);
  });

  it('banks exactly once, however long the shop stays open', () => {
    const s = dieWithScore(640, 200);
    runTicks(s, {}, 120);
    expect(s.progress.coins).toBe(840);
  });

  it('unspent coins carry over to the next run', () => {
    const s = dieWithScore(500, 0);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, input({ action: true })); // leave without buying
    expect(s.progress.coins).toBe(500);
    s.score = 300;
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y)];
    resolveEnemyCollisions(s);
    expect(s.progress.coins).toBe(800);
  });

  it('banks the same score the shop shows, even when dying on a whole-second tick', () => {
    const s = playingState();
    s.enemies = [];
    runTicks(s, {}, 59); // score 0, next tick crosses 1 s
    s.enemies = [enemyAt(s.players[0]!.x + 5, s.players[0]!.y)]; // overlapping after this tick's movement
    step(s, input());
    expect(s.phase).toBe('shop');
    expect(s.score).toBe(6);
    expect(s.lastRunCoins).toBe(s.score);
    expect(s.progress.coins).toBe(s.score);
  });
});

describe('Shop screen input', () => {
  it('nothing moves in the shop', () => {
    const s = inShop();
    const before = JSON.stringify({ e: s.enemies, b: s.bullets, r: s.runTicks, w: s.waveTicks, p: s.pickupTimerTicks });
    runTicks(s, { fire: true, right: true }, 120);
    expect(JSON.stringify({ e: s.enemies, b: s.bullets, r: s.runTicks, w: s.waveTicks, p: s.pickupTimerTicks })).toBe(before);
  });

  it('mashing Space 0.2 s after the shop opens keeps the shop open', () => {
    const s = inShop();
    runTicks(s, {}, 11);
    step(s, input({ action: true })); // tick 12 = 0.2 s
    expect(s.phase).toBe('shop');
  });

  it('Space after 0.5 s starts the next run', () => {
    const s = inShop();
    runTicks(s, {}, SHOP_INPUT_GUARD_TICKS - 1);
    step(s, input({ action: true })); // tick 30
    expect(s.phase).toBe('playing');
  });
});

describe('Resetting progress', () => {
  it('R then R resets the wallet and every upgrade, and removes every cannon', () => {
    const s = inShop(
      progressOf({ coins: 900, speedLevel: 3, fireLevel: 2, pierceLevel: 2, cannonSpeedLevel: 3, cannons: [90, 180] }),
    );
    step(s, input({ reset: true }));
    expect(s.players[0]!.resetArmed).toBe(true);
    expect(s.progress.coins).toBe(900);
    step(s, input({ reset: true }));
    expect(s.progress).toEqual(progressOf({ coins: 0, speedLevel: 0, fireLevel: 0 }));
    expect(s.players[0]!.resetArmed).toBe(false);
  });

  it('a single R followed by starting the next run resets nothing and cancels the request', () => {
    const s = inShop(progressOf({ coins: 900, speedLevel: 3, fireLevel: 2 }));
    step(s, input({ reset: true }));
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    step(s, input({ action: true }));
    expect(s.phase).toBe('playing');
    expect(s.progress).toEqual(progressOf({ coins: 900, speedLevel: 3, fireLevel: 2 }));
    expect(s.players[0]!.resetArmed).toBe(false);
  });
});
