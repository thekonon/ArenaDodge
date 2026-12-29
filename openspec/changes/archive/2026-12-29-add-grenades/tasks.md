# Tasks

## 1. Game logic

- [x] 1.1 Add the grenade state and the pickup:
  - `Member.grenades`, `GameState.grenades` and `GameState.blasts`, with their resets in `createMember` and `startRun`;
  - `InputState.grenade`;
  - `'grenade'` in `PickupKind`, with its eligibility and `collect` (design §1, §5).

  Verify with unit tests:
  - collecting adds one, up to 3;
  - a new run starts at 0;
  - over many seeded spawns the four kinds each appear about a quarter of the time;
  - no Grenade pickup while the player holds 3;
  - no Shield while shielded (still holds).
- [x] 1.2 Add `src/game/grenades.ts` with `throwGrenade` and `updateGrenades`, and call them from `step` (design §3, §4). Verify with unit tests for every scenario in the `grenades` spec:
  - throwing at the cursor, landing after 30 ticks;
  - the 300 cap;
  - the touch path of 200 units along the aim;
  - clamping into the arena;
  - no grenades;
  - one throw per press;
  - a tier-3 enemy killed for 3 hits;
  - out of reach;
  - shots cleared;
  - boss 50 → 40, and boss 6 → 1 (still alive, 5 hits);
  - players unharmed;
  - a caught thrower's grenade still explodes;
  - blasts age out after 20 ticks.
- [x] 1.3 Re-record the fixed-seed replays in `coop.test.ts` (design §6). First check that the old and new runs differ only from the first pickup whose kind changed. Verify that the full suite passes.

## 2. Input and network

- [x] 2.1 Wire key 1 (`Digit1`/`Numpad1` sets `grenade` as well as `buy1`), `INPUT_FLAGS` and the server's `ONE_TICK_FLAGS`. Verify with tests:
  - the keyboard press flag, and that holding the key gives one press;
  - `sanitizeInput` keeps `grenade`;
  - a group session throws once for a press that arrives between ticks;
  - key 1 in the shop buys Movement Speed and throws nothing.

## 3. Screen

- [x] 3.1 Add the sprites `pickup-grenade` and `grenade` to `scripts/generate-sprites.mjs` and regenerate the sheet. Draw the thrown grenade with its arc and the blast ring in `render.ts`, the "Grenades N" HUD line in `ui.ts`, and "Grenade: 1" in the help line (design §7). Verify:
  - unit tests for `grenadeCount` and the help text;
  - the sprite-sheet test sees both new frames;
  - in a headless browser, desktop screenshots of a grenade pickup, a grenade in flight, the blast ring and the HUD count, built as a scene from module imports.
- [x] 3.2 Add the touch Grenade button in `src/ui/grenadeButton.ts`, wired in `main.ts` (design §2, §8). Verify:
  - a unit test of its label and visibility rule;
  - in a headless phone emulation at 844×390, the button appears during a run once a grenade is held, a tap throws and the count drops, and it hides at 0.

## 4. Check

- [x] 4.1 Run `npx tsc --noEmit`, `npx vitest run`, `npm run build` and `npm run build:server`. Check in a headless group run, on my own server, that a grenade thrown by one member is seen exploding by the other.
- [x] 4.2 Play-test: collect grenades, throw with 1 at crowds and at a boss, check the HUD count and that key 1 still buys in the shop, and try the touch button on a phone. Also play a group run.
