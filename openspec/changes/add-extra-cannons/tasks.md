# Tasks

## 1. Cannon data and saving

- [x] 1.1 In `types.ts`, replace `sideGun`/`sideAngle` with `cannons: number[]` in `Progress`, and default it to `[]`. In `constants.ts`, add `CANNON_MAX = 4`, `CANNON_PRICES = [500, 750, 1000, 1250]` and `CANNON_DEFAULT_ANGLES = [180, 90, 270, 45]`, and remove `SIDE_GUN_PRICE` and `SIDE_GUN_DEFAULT_ANGLE`. Verify: `npx tsc --noEmit` lists every place still using the old fields; fix them in the tasks below.
- [x] 1.2 Update `parseProgress` as in design.md §1. Verify with unit tests:
  - a valid `cannons` list round-trips;
  - 5 cannons, angle 0, angle 20, or a non-array `cannons` each give the defaults;
  - `{ sideGun: true, sideAngle: 90 }` without `cannons` loads as `[90]`;
  - `{ sideGun: false }` loads as `[]`;
  - a save with neither field keeps its coins and levels with `[]`;
  - a parsed result has no `sideGun` or `sideAngle` keys.

## 2. Buying cannons

- [x] 2.1 In `shop.ts`, rename the `'sideGun'` upgrade to `'cannon'`. `upgradeCost` returns `CANNON_PRICES[cannons.length]`, or `null` at 4. Buying appends `CANNON_DEFAULT_ANGLES[cannons.length]`. Remove `turnSideGun`. Verify with unit tests:
  - 700 coins and no cannons, then key 4, gives `[180]` and 200 coins;
  - 1,000 coins and 1 cannon, then key 4, gives `[180, 90]` and 250 coins;
  - the prices go 500, 750, 1,000, 1,250, then `null`;
  - key 4 with 4 cannons changes nothing;
  - R then R empties the list.

## 3. The layout popup

- [x] 3.1 Add `layoutOpen`, `dragCannon` and `pointerWasDown` to `GameState`, reset in `endRun` and `startRun`. Add `layout`, `close` and `pointerDown` to `InputState`, and remove `turnLeft`/`turnRight`. In `stepShop`:
  - C opens the popup when at least one cannon is owned;
  - C or Esc closes it;
  - while it's open, 1–4, R, Space and Enter do nothing.

  Verify with step-level tests:
  - C with no cannons does nothing;
  - C with 2 cannons opens it;
  - Space while open keeps the shop open and doesn't start a run;
  - Esc closes it, and Space then starts the run, once past the 0.5 s guard;
  - 4 and R are ignored while open.
- [x] 3.2 Add `angleAt`, `snapCannonAngle`, `cannonDotPosition` and the drag logic from design.md §4. Verify with unit tests:
  - `snapCannonAngle(98)` is 105 (97 rounds to 90), `(5)` is 15, `(356)` is 345, and `(352)` is 345;
  - the dot for 90° is at (630, 330);
  - pressing on cannon 1's dot and moving the cursor to (630, 330) sets 90° while held;
  - releasing keeps it and bumps `progressRevision` exactly once;
  - pressing away from every dot moves nothing and saves nothing;
  - with two cannons at the same angle, the press picks cannon 1.

## 4. Firing and input

- [x] 4.1 In `shooting.ts`, rename `sideGunDir` to `cannonDir`, and fire one damage-1 bullet per owned cannon on every 5th main shot. Verify with unit tests:
  - cannon 1 at 180° with the aim to the right gives a leftward bullet on shot 5;
  - 3 cannons at 90°, 180° and 270° give 3 bullets on shot 5, going right, back and left;
  - 2 cannons over 10 shots give exactly 4 cannon bullets, all damage 1;
  - no cannons gives no extra bullets.
- [x] 4.2 In `mouse.ts`, report `isDown()`: true after `pointerdown` on the canvas with the primary button, false after `pointerup` or `pointercancel` on the window. Pass it to `step` as `pointerDown` in `main.ts`. In `keyboard.ts`, add KeyC → `layout` and Escape → `close` as one-tick presses, and remove Q/E. Verify: `npm run build` passes; in the browser, holding and releasing the mouse button over the popup grabs and drops a dot.

## 5. Rendering

- [x] 5.1 In `render.ts`:
  - draw shop row [4] as `Cannons n/4`, with the next price or MAX, plus the "C: cannon layout" hint while at least one cannon is owned;
  - draw the popup from design.md §6 when `layoutOpen` is true: ring, aim arrow, numbered dots, angles, and the dragged dot brighter;
  - draw one faint aim line per cannon during a run.

  Verify in the browser:
  - the popup opens and closes with C / Esc;
  - the dots follow the mouse in 15° steps and skip 0°;
  - the aim lines in the next run match the layout.

## 6. Integration check

- [x] 6.1 Starting from a save that has the Side Gun (or one set through local storage), check that:
  - it loads as cannon 1 at its old angle;
  - you can buy cannons 2 to 4 with key 4;
  - you can arrange all four in the popup;
  - Space doesn't start a run while the popup is open;
  - all cannons fire together on every 5th shot along their aim lines;
  - the layout survives a reload;
  - R then R removes all cannons.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. This archive is the first to use **RENAMED** requirements:
  - "Side Gun upgrade" becomes "Cannons upgrade" in `shop`, and "Side Gun fires" becomes "Cannons fire" in `player-shooting`;
  - it also removes "Turning the Side Gun" from `shop`.
