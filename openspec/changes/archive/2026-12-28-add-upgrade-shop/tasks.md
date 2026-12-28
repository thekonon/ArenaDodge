# Tasks

## 1. Progress state and validation

- [x] 1.1 Prepare the state, constants and phase:
  - Add `UPGRADE_MAX_LEVEL = 5`, `UPGRADE_PRICE_STEP = 150`, `SPEED_PER_LEVEL = 24` and `SHOP_INPUT_GUARD_TICKS = 30` to `constants.ts`.
  - In `types.ts`, add `Progress`, the `GameState` fields `progress`, `progressRevision`, `lastRunCoins`, `shopTicks` and `resetArmed`, and the `InputState` flags `buy1`, `buy2` and `reset`. Rename the `'gameover'` phase to `'shop'`.
  - Make `createInitialState(seed, progress?)` accept loaded progress, with defaults of 0, 0 and 0.
  - Make `startRun` keep `progress` and clear `resetArmed`.
  - Update the existing tests that use `'gameover'`.

  Verify: `npx tsc --noEmit` passes and all existing tests pass.
- [x] 1.2 Add `game/progress.ts` with `parseProgress(raw)`. Verify with unit tests for "Starting without saved progress":
  - `undefined`, `null`, a string, or missing fields give the defaults;
  - a level of 6, a level of -1, a level of 2.5, or negative coins give the defaults;
  - a valid object comes back unchanged.

## 2. Shop rules

- [x] 2.1 Add `game/shop.ts` with `upgradeCost(level)` and `buyUpgrade(state, 'speed' | 'fire')`. A purchase bumps `progressRevision`. Verify with unit tests for every "Upgrade prices" and "Buying an upgrade" scenario: 150 at level 0, 600 at level 3, MAX at 5, the affordable purchase (500 to 200, level 1 to 2), not enough coins, and buying at MAX.
- [x] 2.2 Add `endRun(state)`: switch to the shop, set `lastRunCoins`, add the score to the wallet, bump the revision, and reset `shopTicks` and `resetArmed`. Make `collisions.ts` call it. In `step.ts`, move `updateScore` before `resolveEnemyCollisions`. Verify with unit tests for:
  - "Dying opens the shop";
  - "Score becomes coins" (200 + 640 = 840);
  - "Unspent coins carry over";
  - banking happens once: extra `step` calls in the shop don't change the wallet;
  - the banked coins equal the score shown, on a death that crosses a whole second;
  - "Caught by an enemy" opens the shop.
- [x] 2.3 Handle the shop phase in `step`:
  - count `shopTicks` up;
  - `buy1` and `buy2` buy upgrades;
  - the first `reset` press arms the reset, and the second resets progress (with a revision bump);
  - `action` starts a run only once `shopTicks >= 30`.

  Verify with unit tests for:
  - "Nothing moves in the shop";
  - "Mashing Space through death" (no start at 12 ticks);
  - "Restarting" (after 30 ticks, everything resets, and the wallet and levels are kept);
  - "Confirmed reset";
  - "Single press does not reset" (R, then start: progress unchanged, and the reset is no longer armed).

## 3. Upgrade effects

- [x] 3.1 Make `currentPlayerSpeed` include `SPEED_PER_LEVEL × speedLevel` before the boost multiplier. Verify: unit tests for "Speed at level 3" (312), "Moving right with upgrades" (+360 at level 5) and "Upgrades and Speed Boost together" (+540), and the existing movement tests still pass.
- [x] 3.2 Make `currentFireInterval` use `10 − fireLevel`, halved and rounded up while Rapid Fire is active. Verify: unit tests for "Interval at level 2" (8), "Fire rate with upgrades" (12 in 1 s at level 5) and "Upgrades and Rapid Fire together" (an interval of 3, and 20 in 1 s), and the existing fire-rate and tapping tests still pass.

## 4. Browser storage

- [x] 4.1 Add `storage/progressStore.ts` with `loadProgress(storage)` and `saveProgress(storage, progress)`, using the key `arena-dodge.progress.v1`, `parseProgress`, and a `try/catch` around every access. Verify with unit tests using an in-memory fake `Storage`:
  - save then load round-trips;
  - corrupt JSON loads the defaults;
  - a storage that throws on every call loads the defaults and saving doesn't throw ("Storage blocked").
- [x] 4.2 In `main.ts`:
  - get `localStorage` safely;
  - load progress into `createInitialState`;
  - after each step, save when `progressRevision` changes.

  Verify in the browser: buy an upgrade, reload, and it's still there ("Surviving a reload").

## 5. Input and rendering

- [x] 5.1 Make the keyboard report one-tick `buy1` (Digit1, Numpad1), `buy2` (Digit2, Numpad2) and `reset` (KeyR) presses, ignoring key repeat. Verify: `npm run build` passes, and in the browser pressing 1, 2 and R in the shop each act once per press.
- [x] 5.2 In `render.ts`, replace the game-over overlay with the shop screen from design.md. It shows:
  - the run score and wave, the coins earned and the wallet total;
  - both upgrades with level, effect and price, with prices dimmed when unaffordable and MAX at level 5;
  - the start prompt, dimmed during the first 0.5 s;
  - the reset hint, which changes to "Press R again to confirm" once armed.

  Verify in the browser: every element shows and updates right after a purchase.

## 6. Integration check

- [x] 6.1 Play three runs. Check that:
  - dying opens the shop, and the coins earned equal the score shown;
  - buying Movement Speed and Attack Speed is clearly felt in the next run;
  - coins and levels survive a page reload;
  - R then R resets everything;
  - mashing Space while dying doesn't skip the shop.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. This archive creates the `shop` and `player-progress` specs, and is the first one to **remove** a requirement: "Game over and restart" from `game-session`.
