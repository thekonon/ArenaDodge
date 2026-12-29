# Tasks

## 1. Auto-fire in the rules and protocol

- [x] 1.1 Add `autoFire` to `InputState` and `NO_INPUT`, plus `autoTarget` and `withAutoFire` in `shooting.ts`, used in `step.ts` (design §1–2). Verify with unit tests:
  - enemies 100 units to the right and 300 above, for 1 s with no upgrades: the aim is right, and 6 bullets are fired;
  - the boss counts as a target when it is nearest;
  - no enemies: no bullets, and the aim is unchanged;
  - a non-zero `aimDir` up with an enemy to the right: the aim is up;
  - Rapid Fire gives 12 bullets in 1 s;
  - in a group, only the member with `autoFire` fires;
  - without `autoFire`, nothing changes: the recorded solo replay and all existing tests pass.
- [x] 1.2 Add `autoFire` to `INPUT_FLAGS`, so it is sanitised and held in the session (design §1). Verify with unit tests: only `true` is accepted, a missing flag is false, and the flag is held across ticks.

## 2. Setting and button

- [x] 2.1 Add `src/storage/settingsStore.ts` (design §4). Verify with unit tests: off by default, on after saving true, off with blocked or throwing storage.
- [x] 2.2 Add the auto-fire button and wire it in `main.ts`: visibility, sending `autoFire`, and sending `aimDir` only while the stick is pushed when auto-fire is on. Make `createTouch` ignore pointers that start on buttons (design §3, §5). Verify:
  - a unit test that a pointer starting on a button gives no tap and no stick;
  - in headless phone emulation (844×390):
    - the button shows "Auto-fire: off" on the start screen, a tap shows "on", and the label is still "on" after a reload;
    - during a solo run with no touches, bullets fly toward enemies;
    - the button shows in the shop and hides while the cannon layout popup is open;
  - at desktop size with keys, the button is hidden and nothing fires without Space.
- [x] 2.3 Add the auto-fire help line in `prompts.ts` (design §6). Verify with a unit test, and with a phone screenshot of the start screen with auto-fire on.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit`, `npx vitest run` and `npm run build`, and check that the desktop start screen and shop look unchanged in headless screenshots.
- [x] 3.2 Play-test on a real phone (`npm run server`): turn auto-fire on, play solo with the left thumb only, take over with the right stick, and reload to check the setting is remembered. Then play a group run where one phone has it on and the other off.
