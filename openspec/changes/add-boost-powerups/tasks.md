# Tasks

## 1. State and constants

- [x] 1.1 Prepare the state and constants:
  - Add `BOOST_DURATION_TICKS = 600`, `SPEED_BOOST_MULTIPLIER = 1.5` and `RAPID_FIRE_INTERVAL_TICKS = 5` to `constants.ts`.
  - Add `PickupKind` and `Pickup.kind` to `types.ts`, plus `Player.rapidFireTicks` and `Player.speedBoostTicks`.
  - Initialise both counters in `createInitialState` and reset them in `startRun`.
  - Give a `kind` to the pickup literals in the existing tests: `powerups.test.ts`, `shooting.test.ts` and `step.test.ts`.

  Verify: `npx tsc --noEmit` passes, and every existing test passes except "does not appear while the player is shielded", which task 2.1 replaces.

## 2. Pickups

- [x] 2.1 In `powerups.ts`, choose the kind from the eligible list (no Shield while shielded) using the seeded random number generator, and remove the `!shielded` spawn condition. Replace the old shielded test with tests for these "Pickup appears" scenarios:
  - "No Shield while shielded": over 300 seeded spawns, none is Shield and both boosts appear.
  - "Equal chances": over 3,000 seeded spawns, each kind is between 28% and 39%.

  Keep the existing appear, one-at-a-time and expiry tests passing. Verify: `npm test`.
- [x] 2.2 Make collecting apply each kind's effect: Shield makes the player shielded, and a boost sets its counter to 600. Add `updateBoosts`, which decreases both counters while above 0. Verify with unit tests for:
  - collecting Rapid Fire and Speed Boost (10 s remaining);
  - "Boost runs out" (inactive after 600 ticks of `updateBoosts`);
  - "Collecting the same boost again" (4 s remaining resets to 10 s);
  - "Everything at once".

## 3. Effects on movement and firing

- [x] 3.1 Add `currentPlayerSpeed` to `player.ts` and use it in `movePlayer`. Verify: a unit test for "Moving right with Speed Boost" (+360 in 1 s), and the existing 240 and diagonal tests still pass.
- [x] 3.2 Add `currentFireInterval` to `shooting.ts` and use it in `fire`. Verify: a unit test for "Fire rate with Rapid Fire" (12 in 1 s), and the existing 6-per-second and tapping tests still pass.
- [x] 3.3 Call `updateBoosts` first in `step.ts`. Verify:
  - a unit test through `step` showing a collected Speed Boost moves the player at 360 for 599 ticks and at 240 on tick 600;
  - the restart test also asserts both boost counters are 0.

## 4. HUD and rendering

- [x] 4.1 Add `activeBoosts(state)` to `hud.ts`. Verify: unit tests for "Active boosts are shown" (390 ticks of Rapid Fire shows 7 s, and Speed Boost is not listed) and "Boost disappears from the HUD when it ends" (an empty list at 0).
- [x] 4.2 In `render.ts`:
  - draw each pickup type in its own colour and shape: Shield green square, Rapid Fire orange triangle, Speed violet circle with a chevron;
  - draw the boost readout under the shield indicator, in each boost's colour;
  - draw the violet ring around the player while Speed Boost is active.

  Verify: `npm run build` passes. In the browser, the three pickup types look clearly different and the readout counts down from 10.

## 5. Integration check

- [x] 5.1 Play until you've collected each pickup type at least once. Check that:
  - Rapid Fire visibly doubles the bullet stream;
  - Speed Boost makes you clearly faster;
  - both end after about 10 s, and the HUD readout disappears;
  - picking up the same boost again resets it to 10;
  - boosts don't survive a restart.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. This is the first archive that includes a RENAMED requirement: "Shield pickup appears" becomes "Pickup appears".
