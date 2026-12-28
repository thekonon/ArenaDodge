# Proposal

## Why

Every run starts from scratch, so a death just means "try again" and there's nothing to work toward between runs. A shop that turns each run's score into permanent upgrades gives every run a purpose, even a short one. It also gives players a sense of getting stronger over time, and a reason to come back.

## What Changes

- **A shop screen** replaces the game-over screen. Every time the player dies, the shop opens. It shows:
  - the final score and the wave reached;
  - the coins just earned and the wallet total;
  - the two upgrades, each with its level, its effect and the cost of the next level.
- **Banked coins:** when a run ends, its final score is added to a coin wallet that carries over between runs. Unspent coins are kept.
- **Two permanent upgrades**, each with 5 levels:
  - **Movement Speed:** +24 units per second per level, so 240 at level 0 and 360 at level 5.
  - **Attack Speed:** the fire interval drops by 1 tick per level, so 6 bullets a second at level 0 and 12 at level 5.

  The next level costs 150 × that level, so 150, 300, 450, 600, then 750. Press **1** or **2** in the shop to buy.
- **Boosts stack with upgrades:**
  - Speed Boost multiplies your upgraded speed by 1.5.
  - Rapid Fire halves your upgraded fire interval, rounded up.
- **Saved in the browser:** the wallet and the upgrade levels survive reloading the page.
  - If the browser won't allow saving, the game still works; progress just isn't kept.
  - Pressing **R** twice in the shop resets all progress.
- **Starting the next run:** press Space or Enter in the shop. Everything resets as before, except your upgrades and wallet.
  - For the first 0.5 seconds after the shop opens, start presses are ignored, so a player who is still mashing Space doesn't skip past the shop by accident.
- **BREAKING:** the game-over screen and its "Press Space to restart" prompt are removed. The shop takes their place.

### Out of scope

- Upgrades other than Movement Speed and Attack Speed, such as health or extra shields.
- Opening the shop from the start screen, or partway through a run.
- Selling upgrades back, or refunding them.
- Clicking shop items with the mouse. The shop is keyboard-only.
- Leaderboards, accounts, or syncing progress between devices.
- Rebalancing enemy waves to account for permanently stronger players.

## Capabilities

### New Capabilities
- `shop`: the shop screen that opens after each death, buying upgrade levels with coins, the two upgrades and their effects, starting the next run, and resetting progress.
- `player-progress`: the coin wallet and upgrade levels that last between runs and are saved in the browser, including what happens when there is no saved data or the browser won't allow saving.

### Modified Capabilities
- `game-session`:
  - **Touching an enemy ends the run** now opens the shop instead of the game-over screen.
  - **Game over and restart** is removed; its restart behaviour moves into the `shop` spec.
- `player-movement`: **Keyboard movement**'s speed now includes the Movement Speed upgrade.
- `player-shooting`: **Holding Space fires**'s interval now includes the Attack Speed upgrade.

## Impact

- `src/game/`:
  - The `'gameover'` phase becomes `'shop'`.
  - New `progress` state (coins, two levels) that is kept across `startRun`.
  - Pure shop functions for prices, buying, banking and resetting.
  - Speed and fire-interval helpers that read the upgrade levels.
  - `InputState` gains the shop keys (buy 1, buy 2, reset).
- `src/storage/`: a new small module that loads and saves progress with `localStorage`, kept outside the pure simulation.
- `src/input/keyboard.ts`: reports the Digit1, Digit2 and R key presses.
- `src/render/render.ts`: the shop screen replaces the game-over overlay.
- Existing tests that expect the `'gameover'` phase need updating.
- No new dependencies.
