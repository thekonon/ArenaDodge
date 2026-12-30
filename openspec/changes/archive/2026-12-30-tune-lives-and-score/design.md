## Context

- **Score:** `scoring.ts` computes the score each tick as `seconds × SCORE_PER_SECOND + (wave − 1) × SCORE_PER_WAVE + hits × SCORE_PER_HIT + bossBonus`; `boss.ts` adds `BOSS_BONUS_PER_WAVE × wave` to `bossBonus` when the boss dies. Coins, the pause-shop bank and account totals all come from the score.
- **Kills:** `lives.ts` `creditKill` gives a life when `++killsTowardLife` reaches `KILLS_PER_LIFE` (100). `hud.ts` `livesHud` shows `KILLS_PER_LIFE − killsTowardLife`.

## Goals / Non-Goals

**Goals:** the new score values, kills needed by wave, and the HUD in step with them.

**Non-Goals:** retuning prices or rank thresholds, or changing how anything else scores (grenades and the laser score through hits, as now).

## Decisions

### 1. Score
Change the constants:
- `SCORE_PER_SECOND` 10 → 6;
- `SCORE_PER_WAVE` 100 → 60;
- `SCORE_PER_HIT` 25 → 15;
- `BOSS_BONUS_PER_WAVE` 50 → 30.

All four are whole numbers, so the score stays an integer and no rounding is needed. The formula is unchanged.

### 2. Kills needed by wave
- **Bands:** replace `KILLS_PER_LIFE` with `KILLS_PER_LIFE_BANDS = [{ fromWave: 1, kills: 100 }, { fromWave: 20, kills: 200 }, { fromWave: 31, kills: 400 }]`.
- **`killsPerLife(wave)`** returns the kills of the last band whose `fromWave ≤ wave`.
- **`creditKill`** gives a life when `++killsTowardLife >= killsPerLife(state.wave)`, then resets the count to 0. Using `>=` is safe even though the number only goes up between lives.
- **`livesHud`** shows `killsPerLife(state.wave) − killsTowardLife`.
- **The counter:** `killsTowardLife` can now reach 399; its doc comment changes.

## Risks / Trade-offs

- **Tests with written-out scores:** about 16 assertions use concrete numbers. They are updated to the new values, or rewritten to use the constants where that reads better.
- **Ranks come slower:** account ranks now take longer to reach. This was accepted when the scope was chosen.
