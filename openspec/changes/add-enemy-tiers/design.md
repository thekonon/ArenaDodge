# Design

## Context

- An enemy is a bare position today (`type Enemy = Vec` in `src/game/types.ts`). Every enemy uses the single constant `ENEMY_RADIUS = 12`, which appears in four places:
  - spawning (`randomEdgePoint` insets the spawn point by it);
  - bullet hits (`updateBullets` in `shooting.ts`);
  - player contact (`resolveEnemyCollisions` in `collisions.ts`);
  - drawing (`render.ts`).
- Spawning draws positions from the seeded RNG in `GameState.rng`. Tests rely on seeded runs being reproducible.
- The score is computed from counters rather than added up as events happen: `kills × 25` plus time and waves (`scoring.ts`). The shop banks that score at the moment of death.
- See proposal.md for the tiers, unlock waves, weighting and scoring.

## Goals / Non-Goals

**Goals:**
- An enemy's colour, radius and hits left always follow from one stored number, its tier, so they can never disagree.
- Seeded behaviour in waves 1 and 2 stays identical to today, so the existing tests keep passing without new expected values.
- All the tier rules can be unit-tested without a browser.

**Non-Goals:**
- A general enemy-type system with per-type speed or behaviour. A tier is only a number from 1 to 4.
- Hit effects or animations.

## Decisions

### 1. Store only the tier; derive everything else

- `Enemy` becomes `interface Enemy extends Vec { tier: EnemyTier }`, with `type EnemyTier = 1 | 2 | 3 | 4`.
- The radius comes from `enemyRadius(tier) = ENEMY_BASE_RADIUS + ENEMY_RADIUS_PER_TIER × tier`, which is 10 + 2 × tier. It lives in `enemies.ts`.
- Hits left is the tier itself.
- The colour is looked up from the tier in `render.ts`, because colours are a rendering concern.
- `ENEMY_RADIUS` is replaced by `ENEMY_BASE_RADIUS = 10`, `ENEMY_RADIUS_PER_TIER = 2` and `ENEMY_MAX_TIER = 4`, plus `TIER_UNLOCK_EVERY_WAVES = 2` for the unlock rule.
- *Alternative considered:* storing `hp` and `radius` on each enemy. That is more flexible, but tier, hp and radius could drift apart, and a hit would have to update three fields. Deriving them from the tier is enough for this change.

### 2. A hit lowers the tier in place

- In `updateBullets`, a hit does `enemy.tier--` when the tier is above 1, and removes the enemy otherwise.
- The enemy keeps its array index and position, and the next tick it simply moves on with the smaller radius.
- When several bullets reach the same enemy in one tick, they are handled in bullet order. Each one is tested against the enemy's radius at that moment, so a second bullet can miss an enemy that has just shrunk. That is fine and expected.
- The swept bullet test uses `BULLET_RADIUS + enemyRadius(enemy.tier)`.
- `resolveEnemyCollisions` uses `enemyRadius(enemy.tier)`. The shield still removes the enemy outright with `splice`, whatever its tier.

### 3. Score counts hits: rename `kills` to `hits`

- `GameState.kills` becomes `hits`. It goes up by 1 for every bullet hit, whether that hit lowers a tier or removes the enemy.
- `updateScore` becomes `hits × SCORE_PER_HIT` (rename of `SCORE_PER_KILL`, still 25).
- The score stays a pure function of the counters, so the shop's banking logic and the "score equals banked coins" test need no change.
- *Alternative considered:* adding 25 to the score directly on each hit. That would break the current design, where the score is recomputed from counters every tick, and `updateScore` would then overwrite it.

### 4. Pick the tier first, and draw from the RNG only when there is a choice

- `maxTierForWave(wave) = min(ENEMY_MAX_TIER, 1 + floor((wave − 1) / TIER_UNLOCK_EVERY_WAVES))`.
- `pickTier(state, maxTier)`:
  - returns 1 *without touching the RNG* when `maxTier` is 1;
  - otherwise draws one number, `r = nextRandom(state) × total` with `total = U(U+1)/2`, and walks tiers 1..U, subtracting the weights U, U−1, …, 1 until `r` falls inside one.
- `spawnWave` picks each enemy's tier first, then its position, so the spawn inset can use that tier's radius. Today the inset is a fixed 12, which would leave an 18-unit enemy poking 6 units outside the wall.
- Because waves 1 and 2 never draw for a tier, their RNG sequence and enemy positions are exactly what they are today.
- *Alternative considered:* insetting every spawn by the largest radius (18). That is simpler, but it changes every wave-1 position and breaks seeded tests for no gameplay benefit.

### 5. Rendering

- `ENEMY_COLORS: Record<EnemyTier, string>`:
  - red `#ff5a6a` (the current `COLORS.enemy`);
  - yellow `#ffc93c`;
  - green `#2fbf71`;
  - white `#f2f4f8`.
- The yellow is warmer and deeper than the bullet colour (`#ffe66d`), and the green is darker than the Shield pickup (`#7cff9b`), so neither is mistaken for them.
- Enemies are drawn from the highest tier down, so a small red enemy overlapping a big white one stays visible.

### 6. Test helper

- Add `enemyAt(x, y, tier = 1)` to `testUtils.ts`.
- Existing tests that write `{ x, y }` literals move to it. TypeScript will flag every literal that is missing a tier, so none are missed.

## Risks / Trade-offs

- **Wave 3 and later spawn differently under the same seed.** The extra tier draw changes the RNG sequence, so any seeded test that checks enemy positions in wave 3+ needs new expected values. Today only counts are checked there, so this should be small.
- **Difficulty jump at waves 3, 5 and 7.** Bigger, tougher enemies, at the same count and speed, make each unlock wave noticeably harder. The weighting keeps new tiers rare at first, but the play-test is the real check. The numbers are constants and easy to tune.
- **Bigger enemies are easier to bump into.** A tier-4 enemy reaches the player 6 units sooner than a red one. This is intended, since size is part of what makes a tier stronger, but it affects the near-miss feel.
- **The colour clash is judged by eye.** The chosen shades are a best guess and may need adjusting after play-testing.
