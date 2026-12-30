# Tasks

## 1. Short way in

- [x] 1.1 Add `walkDistance(state, p, cls)` to `walls.ts`, and `SPAWN_DETOUR_FACTOR = 1.3`, `SPAWN_DETOUR_SLACK = 60` and `OFFSCREEN_SPAWN_ATTEMPTS = 60` to `constants.ts` (design §1, §2). Verify with unit tests on Divide:
  - a point next to the player has a walking distance about equal to the straight one;
  - a point just above the long horizontal wall, with the player just below it, has a walking distance far beyond 1.3 × straight + 60;
  - a closed cell (inside a wall) is Infinity.
- [x] 1.2 In `offscreenPoint`, reject candidates that fail the detour rule, measured with the `boss` class for the boss and `small` for others. Use the new attempt count, and fall back to the best-detour candidate before today's clamp fallback (design §1, §3). Verify in `maps.test.ts`, over the existing spawn sweep (25 seeds, solo and 4-player layouts, waves 1/3/5/10/15):
  - every enemy, shooter and boss passes the detour rule;
  - `spawnStats.fallbacks` stays 0;
  - the earlier checks still pass.
- [x] 1.3 Add scenario tests:
  - with the player at (960, 990), just below the long wall, no spawn of waves 1–15 over 25 seeds lands above the wall (y < 950);
  - a boss wave's boss passes the rule for its size;
  - wave 1 on Divide with the player standing still: every enemy reaches the player within 16 s (960 ticks) of `moveEnemies`.
- [x] 1.4 Run the full suite. Verify that the `classic` replays are unchanged, then re-record the Divide replays in `coop.test.ts` and note the date and reason in their comment.

## 2. Check

- [x] 2.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`. Also benchmark a wave start on Divide with 4 players (wave 10); it must stay under 5 ms.
- [x] 2.2 Play-test on Divide:
  - stand in the start room near the long wall and in other rooms;
  - enemies come from the open sides and arrive within a few seconds;
  - none wait behind a wall.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
