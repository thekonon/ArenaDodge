# Tasks

## 1. Progress and saving

- [x] 1.1 In `types.ts`, add `pierceLevel`, `sideGun` and `sideAngle` to `Progress`, with defaults `0`, `false` and `180` in `DEFAULT_PROGRESS`. Add `PIERCE_MAX_LEVEL = 3`, `PIERCE_PRICE_STEP = 300`, `SIDE_GUN_PRICE = 500`, `SIDE_GUN_EVERY_SHOTS = 5`, `SIDE_GUN_ANGLE_STEP = 15` and `SIDE_GUN_DEFAULT_ANGLE = 180` to `constants.ts`. Verify: `npx tsc --noEmit` passes after updating any test literal that builds a `Progress`.
- [x] 1.2 In `progress.ts`, a missing new field gets its default, while a present but invalid one makes the whole save invalid. Verify with unit tests:
  - an old save `{ coins: 900, speedLevel: 2, fireLevel: 0 }` loads with its coins and levels kept and the new fields at their defaults;
  - `pierceLevel: 4`, `sideAngle: 0`, `sideAngle: 20` and `sideGun: "yes"` each give the full defaults;
  - a full valid save round-trips through `saveProgress` and `loadProgress`.

## 2. Shop logic and input

- [x] 2.1 In `shop.ts`, widen `Upgrade` to `'speed' | 'fire' | 'pierce' | 'sideGun'` and change `upgradeCost` to `(state, upgrade)`: 150 × (lv + 1) capped at 5, 300 × (lv + 1) capped at 3, or 500 / `null` when owned. `buyUpgrade` should work for all four. Verify with unit tests:
  - Piercing costs 300, 600 and 900, then `null` at level 3;
  - buying Piercing with 400 coins leaves level 1 and 100 coins;
  - buying the Side Gun with 700 coins leaves it owned at 180° with 200 coins;
  - pressing 4 again changes nothing;
  - the existing Movement Speed and Attack Speed price tests still pass.
- [x] 2.2 Add `turnSideGun(state, dir)`: ±15° with wrap-around between 15 and 345, a no-op when the Side Gun isn't owned, and a `progressRevision` bump. Verify with unit tests:
  - 180 turned clockwise twice gives 210;
  - 345 clockwise gives 15, and 15 anticlockwise gives 345;
  - Q while not owned changes nothing, including the revision;
  - reset puts the angle back to 180 and the Side Gun to not owned.
- [x] 2.3 Add `buy3`, `buy4`, `turnLeft` and `turnRight` to `InputState` and `NO_INPUT`, and handle them in `stepShop`. In `keyboard.ts`, report Digit3/Numpad3, Digit4/Numpad4, KeyQ and KeyE as one-tick, non-repeat presses. Verify: step-level tests show 3, 4, Q and E each act once per press in the shop and do nothing during a run; `npm run build` passes.

## 3. Shooting

- [x] 3.1 Add `damage: 1 | 2` to `Bullet` and `shotsFired` to `GameState`, reset in `startRun`. In `fire()`, count main shots, set damage 2 on every `[0, 5, 3, 1][pierceLevel]`-th shot, and on every 5th shot also push a damage-1 Side Gun bullet along `sideGunDir(aim, sideAngle)`. Verify with unit tests:
  - at Piercing level 1, shots 5 and 10 of 10 are piercing; at level 2, shots 3 and 6 of 6; at level 3, all of them;
  - with the Side Gun at 180° and the aim pointing right, the 5th shot also fires a bullet to the left;
  - 10 shots give exactly 2 Side Gun bullets, all with damage 1;
  - `sideGunDir` turns (1, 0) by 90° to (0, 1);
  - no Side Gun bullets are fired when it isn't owned;
  - the counter resets at the start of a run.
- [x] 3.2 In `updateBullets`:
  - hit the enemy nearest along the swept segment;
  - apply `min(damage, tier)`, removing the enemy at tier 0;
  - add the applied damage to `hits`;
  - keep the bullet while it has damage left, and search the same segment again.

  Verify with unit tests:
  - a piercing bullet removes a yellow enemy and is used up;
  - it turns a green enemy into tier 1;
  - it pops two reds in a row, including two on the same tick;
  - red then yellow ends with the red removed and the yellow at tier 1;
  - score +50 for a piercing hit on a green enemy;
  - every existing "Bullets destroy enemies" test passes for normal bullets.

## 4. Rendering

- [x] 4.1 In `render.ts`:
  - draw the shop's four upgrade rows as in design.md, with the Side Gun row showing OWNED, the angle and "Q/E: turn", or "not owned" with its price;
  - move the start prompt and the reset hint down to make room;
  - draw piercing bullets with radius 6 in `#ff6bd6`;
  - draw a faint second aim line in the Side Gun direction during a run while it's owned.

  Verify in the browser: all four rows show and update right after buying or turning; piercing bullets are easy to spot; the second aim line follows the mouse at the chosen angle.

## 5. Integration check

- [x] 5.1 Earn some coins (or set them through local storage), then buy Piercing up to level 3 and the Side Gun. Check that:
  - every 5th, then every 3rd, then every bullet is pink;
  - a pink bullet pops two reds in a row and knocks two tiers off a green enemy;
  - the Side Gun fires once for every 5 main shots, at the angle set with Q and E, and keeps that angle after a reload;
  - an older save from before this change still has its coins after the update;
  - R then R resets the new upgrades too.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive adds 3 requirements to `shop`, 2 to `player-shooting` and 1 to `player-progress`, and rewrites requirements in `shop`, `player-shooting`, `game-session` and `player-progress`. It creates no new specs and removes no requirements.
