# Tasks

## 1. Data and saving

- [x] 1.1 Add `cannonSpeedLevel` (default 0) to `Progress` and `DEFAULT_PROGRESS`, and `buy5` to `InputState` and `NO_INPUT`. In `constants.ts`, replace `CANNON_EVERY_SHOTS` with `CANNON_EVERY_SHOTS_BY_LEVEL = [5, 4, 3, 2, 1]`, and add `CANNON_SPEED_MAX_LEVEL = 4` and `CANNON_SPEED_PRICE_STEP = 400`. Verify: `npx tsc --noEmit` passes once every use is updated.
- [x] 1.2 In `parseProgress`, a missing `cannonSpeedLevel` means 0, and one outside 0–4 or not an integer makes the save invalid. Verify with unit tests:
  - a save with 2 cannons and no Cannon Speed loads both cannons at level 0;
  - `cannonSpeedLevel: 5`, `-1`, `1.5` and `"2"` each give the defaults;
  - a full save with `cannonSpeedLevel: 3` round-trips through `saveProgress` and `loadProgress`.

## 2. Buying

- [x] 2.1 Add a `'cannonSpeed'` upgrade to `upgradeCost` and `buyUpgrade` (400 × (level + 1), capped at 4), and handle `buy5` in `stepShop` before the popup check returns, so it's ignored while the popup is open. In `keyboard.ts`, report Digit5/Numpad5 as a one-tick `buy5`. Verify with unit tests:
  - the prices go 400, 800, 1,200, 1,600, then `null`;
  - 1,000 coins at level 1, then key 5, gives level 2 and 200 coins;
  - key 5 at level 4 changes nothing;
  - key 5 works with no cannons owned;
  - key 5 is ignored while the popup is open;
  - R then R sets it back to 0.

## 3. Firing

- [x] 3.1 In `fire()`, the cannons fire when `shotsFired % CANNON_EVERY_SHOTS_BY_LEVEL[cannonSpeedLevel] === 0`. Verify with unit tests:
  - the existing level-0 cannon tests still pass;
  - at level 2 with 1 cannon, cannon bullets come with shots 3 and 6 of 6;
  - at level 4 with 2 cannons, 3 shots give 6 cannon bullets;
  - cannon bullets are still damage 1 when Piercing is at level 3.

## 4. Rendering

- [x] 4.1 In `render.ts`, add the row `[5] Cannon Speed` after Cannons, showing `Lv n/4`, `every 5th -> 4th` (or `every shot` at MAX) and the price or MAX. Move the rows to y = 260 + 42 × i, with the "C: cannon layout" hint just under the Cannons row, and push the start prompt and reset hint down to fit (about y = 500 and 540). Verify in the browser: all five rows and both bottom lines fit without overlapping, and the row updates right after buying.

## 5. Integration check

- [x] 5.1 With some coins (set through local storage if needed) and at least one cannon, buy Cannon Speed up to level 4. Check that:
  - the cannons fire visibly more often at each level, and with every main shot at level 4;
  - key 5 does nothing while the cannon layout popup is open;
  - the level survives a reload;
  - R then R resets it.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive adds "Cannon Speed upgrade" to `shop`, and updates "Buying an upgrade" and "Opening the cannon layout" in `shop`, "Cannons fire" in `player-shooting`, and the two save-loading requirements in `player-progress`.
