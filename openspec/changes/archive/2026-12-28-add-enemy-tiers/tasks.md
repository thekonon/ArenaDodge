# Tasks

## 1. Enemy data model

- [x] 1.1 In `types.ts`, add `type EnemyTier = 1 | 2 | 3 | 4` and change `Enemy` to `Vec & { tier: EnemyTier }`. In `constants.ts`:
  - replace `ENEMY_RADIUS` with `ENEMY_BASE_RADIUS = 10`, `ENEMY_RADIUS_PER_TIER = 2`, `ENEMY_MAX_TIER = 4` and `TIER_UNLOCK_EVERY_WAVES = 2`;
  - rename `SCORE_PER_KILL` to `SCORE_PER_HIT`, still 25.

  Verify: `npx tsc --noEmit` lists every place that still needs a tier or the old radius. That list drives tasks 2 to 4.
- [x] 1.2 Add `enemyAt(x, y, tier = 1)` to `testUtils.ts`, and move test enemies written as `{ x, y }` literals over to it. Verify: the existing tests pass unchanged apart from building their enemies with `enemyAt`.

## 2. Tiers and spawning

- [x] 2.1 In `enemies.ts`, add `enemyRadius(tier)` (10 + 2 × tier) and `maxTierForWave(wave)`. Verify with unit tests:
  - radii are 12, 14, 16 and 18 for tiers 1 to 4;
  - the max tier is 1 for waves 1–2, 2 for waves 3–4, 3 for waves 5–6, and 4 for wave 7 and for wave 12.
- [x] 2.2 Add `pickTier(state, maxTier)`. It returns 1 with no RNG draw when `maxTier` is 1; otherwise it makes one weighted draw with weights U, U−1, …, 1. Verify with unit tests:
  - with `maxTier` 1 the RNG state is unchanged;
  - over 10,000 seeded draws with `maxTier` 4, the tier shares are within ±2% of 40/30/20/10;
  - with `maxTier` 2 they are within ±2% of 2/3 and 1/3.
- [x] 2.3 In `spawnWave`, pick each enemy's tier before its position, and inset the spawn point by that tier's radius. Verify with unit tests:
  - wave 2 has only tier-1 enemies, at the same positions as before this change for the same seed (compare with the values from a run on `master`);
  - wave 3 has only tiers 1 and 2;
  - wave 7 enemies stay fully inside the arena, at least their own radius from every wall;
  - enemy counts are unchanged.

## 3. Hits, contact and scoring

- [x] 3.1 In `shooting.ts` (`updateBullets`):
  - use `BULLET_RADIUS + enemyRadius(enemy.tier)` for the swept test;
  - on a hit, lower the tier when it's above 1, otherwise remove the enemy;
  - always remove the bullet, and count the hit.

  Verify with unit tests:
  - a tier-2 enemy becomes tier 1 and stays at its position;
  - a tier-4 enemy needs four hits, going 3, 2, 1, then removed;
  - one bullet over two enemies still hits only one;
  - a bullet that would just miss a tier-1 enemy hits a tier-4 enemy at the same spot.
- [x] 3.2 Rename `GameState.kills` to `hits` (state, `startRun`, scoring). Score = time + waves + `hits × SCORE_PER_HIT`. Verify with unit tests:
  - two hits on a yellow enemy add 50;
  - the existing "3 kills in 5 s = 125" scenario still passes;
  - the shop test "coins equal the shown score" still passes.
- [x] 3.3 In `collisions.ts`, use `enemyRadius(enemy.tier)` for player contact. The shield still removes the enemy outright. Verify with unit tests:
  - a tier-4 enemy 28 units away touches the player, while a tier-1 enemy at the same distance does not;
  - a shield removes a tier-4 enemy completely and scores nothing.

## 4. Rendering

- [x] 4.1 In `render.ts`, add `ENEMY_COLORS` by tier (red `#ff5a6a`, yellow `#ffc93c`, green `#2fbf71`, white `#f2f4f8`). Draw each enemy with its tier's colour and radius, from the highest tier down. Verify: `npm run build` passes. In the browser, a yellow enemy turns red and shrinks when shot, and a small enemy stays visible on top of a big one.

## 5. Integration check

- [x] 5.1 Play to at least wave 7 (shop upgrades help). Check that:
  - waves 1–2 are all red;
  - yellow enemies first appear in wave 3, green in wave 5 and white in wave 7, with the new tier the rarest;
  - each hit drops a tier, with a visible colour and size change, and scores +25;
  - the colours are easy to tell apart from bullets and pickups;
  - a shield removes a big enemy outright.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive adds two requirements to `enemy-waves` and updates requirements in `enemy-waves`, `player-shooting`, `game-session` and `power-ups`. It creates no new specs and removes no requirements.
