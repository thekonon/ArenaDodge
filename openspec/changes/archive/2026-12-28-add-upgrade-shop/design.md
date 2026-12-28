# Design

## Context

See proposal.md for the reasons behind this change. The code it builds on:

- **Phases:** the simulation (`src/game/`) is pure and tick-based. `GameState.phase` is `'start' | 'playing' | 'gameover'`.
  - `step` only advances the game while playing.
  - In any other phase it only reacts to the one-tick `action` press, by calling `startRun`.
  - `collisions.ts` switches the phase to `'gameover'`.
- **Score** is worked out fresh each tick by `updateScore`, which `step` currently runs *after* `resolveEnemyCollisions`.
- **Speed and fire rate** come from two helpers that already handle the boosts: `currentPlayerSpeed` in `player.ts` and `currentFireInterval` in `shooting.ts`.
- **Keyboard** (`input/keyboard.ts`) reports held movement keys, held Space (`fire`), and a one-tick `action` for Space or Enter.
- **Nothing is saved yet:** no code touches `localStorage`.

The behaviour is defined in the six spec changes under `specs/`.

## Goals / Non-Goals

**Goals:**
- Keep the simulation pure. Prices, buying, banking, upgrade effects, the shop's input delay and the reset confirmation are all unit-testable without a browser.
- Keep browser storage at the edge, in one small module, and make it safe when storage is missing, blocked or corrupted.
- Bank each run's coins exactly once, matching the score the shop displays.

**Non-Goals:**
- A general save system or save-file migrations. One versioned key is enough for now.
- Generic menu or UI widgets. The shop is drawn directly on the canvas, like the other screens.

## Decisions

### 1. `'gameover'` becomes `'shop'`
`Phase` becomes `'start' | 'playing' | 'shop'`. Renaming it, instead of adding a fourth phase, matches the spec: the shop *is* the post-death screen, and keeping both would leave a game-over screen nothing ever shows.

### 2. Progress lives in `GameState` and survives `startRun`

```ts
interface Progress { coins: number; speedLevel: number; fireLevel: number }
```

`GameState` gains:
- `progress`: the wallet and both upgrade levels;
- `progressRevision`: a counter, bumped on every change to `progress`;
- `lastRunCoins`: the coins the last run earned, for the shop display;
- `shopTicks` and `resetArmed`: the shop's input delay and pending reset.

`createInitialState(seed, progress)` takes the loaded progress. `startRun` leaves `progress` alone and clears `resetArmed`.

- *Alternative considered:* keeping progress outside `GameState`, in `main.ts`. Then `step` couldn't buy or bank, and the shop logic would leak into the browser layer.

### 3. Saving: the simulation flags changes, `main.ts` writes them
The simulation never touches storage. After each step, `main.ts` compares `state.progressRevision` with the last revision it saved, and calls `saveProgress` if they differ.

This keeps the simulation free of browser code. It also writes at most once per change, not once per tick.

### 4. Storage module plus pure validation
- `src/game/progress.ts`: `parseProgress(raw: unknown): Progress`.
  - It returns the defaults (0, 0, 0) unless `raw` is an object whose `coins` is an integer ≥ 0 and whose two levels are integers from 0 to 5.
  - It's pure and unit-tested.
- `src/storage/progressStore.ts`: `loadProgress(storage)` and `saveProgress(storage, progress)`.
  - They use the key `arena-dodge.progress.v1`.
  - Every access is wrapped in `try/catch`. Some browsers throw on `localStorage` access, for example when storage is blocked, and a load error falls back to the defaults.
  - `main.ts` passes in `window.localStorage`, reading it inside a `try/catch` as well. Tests pass in a fake.

### 5. Banking happens once, on the final score
A new `endRun(state)` in `shop.ts`:
- sets the phase to `'shop'`;
- sets `lastRunCoins = score` and adds `score` to `progress.coins`;
- bumps `progressRevision`;
- resets `shopTicks` and `resetArmed`.

`collisions.ts` calls `endRun` instead of setting the phase directly. Because the phase changes on that call, it can only happen once per run.

**Fix needed:** `step` currently updates the score *after* collisions. A death on the tick that crosses a whole second would then show a score 10 higher than what was banked. So `updateScore` moves to run before `resolveEnemyCollisions`. That doesn't change any score, because nothing in collision handling earns points: shield kills score nothing.

### 6. Shop input: buy and reset as one-tick presses, and a 30-tick start delay
`InputState` gains `buy1`, `buy2` and `reset`, which work like `action`.
- The keyboard maps `Digit1`/`Numpad1`, `Digit2`/`Numpad2` and `KeyR`. Key repeat is ignored.
- In the shop, `step` increments `shopTicks`, then handles the presses:
  - `buy1` and `buy2` call `buyUpgrade(state, 'speed' | 'fire')`.
  - `reset` arms the reset on the first press and resets progress on the second.
  - `action` calls `startRun`, but only once `shopTicks >= 30`.

`shopTicks` counts time on the screen, not game time, so nothing in the arena advances.

### 7. Upgrade effects go through the existing helpers
- `currentPlayerSpeed = (240 + 24 × speedLevel) × (boosted ? 1.5 : 1)`
- `currentFireInterval = base = 10 − fireLevel`, or `Math.ceil(base / 2)` while Rapid Fire is active

The constants for these are `SPEED_PER_LEVEL = 24`, `UPGRADE_MAX_LEVEL = 5` and `UPGRADE_PRICE_STEP = 150`. Prices come from `upgradeCost(level) = 150 × (level + 1)`, or `null` at MAX.

### 8. Shop screen
The shop is drawn over the frozen arena, like the old game-over overlay:

```
                 RUN OVER
          Score 640  ·  Wave 3
     +640 coins  ·  Wallet 1,390 coins

  [1] Movement Speed   Lv 2/5   264 -> 288   300 coins
  [2] Attack Speed     Lv 5/5   12/s         MAX

          Press Space to start next run
   (R: reset progress -> "Press R again to confirm")
```

- An upgrade you can't afford has its price drawn dimmed.
- The "Press Space" line is dimmed during the first 0.5 seconds, while start presses are ignored.

## Risks / Trade-offs

- **Permanent upgrades make later runs easier with no limit except the level caps.** → Each upgrade is capped at level 5, and prices rise with each level. Rebalancing the waves for upgraded players is out of scope.
- **The saved format may need to change later.** → The key carries a version, `.v1`. A future format can use a new key and read the old one.
- **Renaming the phase touches several tests.** → `collisions.test.ts`, `shootingSession.test.ts` and `step.test.ts` change `'gameover'` to `'shop'`. Those tests should change, because the screen itself changes.
- **Players can lose progress** by clearing browser data, or by the double-R reset. → Both are expected. The reset needs a confirmation press, and leaving the shop cancels it.
