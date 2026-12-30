# Tasks

## 1. Simulation

- [x] 1.1 Add `paused` and `bankedScore` to `GameState`, the `pause` input flag (`NO_INPUT`, `INPUT_FLAGS`, `ONE_TICK_FLAGS`, `sanitizeInput`), `bankScore`, and `inShopScreen` (design §1, §3, §4). Verify with unit tests:
  - `endRun` banks only `score − bankedScore`, and `lastRunCoins` is the whole score;
  - `startRun` resets both fields;
  - `sanitizeInput` keeps `pause` only when it is `true`.
- [x] 1.2 Add pausing and `stepPauseShop` / `resumeRun` in `step.ts` (design §2). Verify with tests:
  - P mid-run banks the score and freezes everything for 600 ticks (deep-equal state apart from `shopTicks`);
  - P on the start screen or in the end shop does nothing;
  - buying while paused and resuming applies at once (fire interval, new cannon);
  - R twice does nothing;
  - resume presses in the first 0.5 s are ignored;
  - P, Space and Enter all resume;
  - no double banking over several pauses and a death (the spec scenarios);
  - the existing replays are unchanged.
- [x] 1.3 Group pause (design §6). Verify with tests:
  - any member's P pauses all;
  - the run resumes only when every member, including one who is out, is ready;
  - the shared wallet gains the team score;
  - session tests: a P sent between ticks pauses once; no "run ended" or account credit on pause; the snapshot carries `paused`.

## 2. Input and screens

- [x] 2.1 Map KeyP in `keyboard.ts`. Add the prompts: `resume`, `resumeReady`, the help-line text, and the touch wording. Draw the pause shop in `ui.ts` (design §5). Verify with tests:
  - prompts for keys and touch, solo and group;
  - the keyboard test for P;
  - `shopTapAction` while paused: the prompt gives `action`, and the reset box gives nothing.
- [x] 2.2 In `main.ts`, handle the paused state:
  - aim stays in screen units;
  - the touch "between runs" branch is used;
  - the sticks are hidden;
  - the Grenade and Laser buttons are hidden;
  - the auto-fire toggle shows.

  Add `src/ui/pauseButton.ts` and the `#pause` CSS (design §5). Verify with tests:
  - `inputAim` while paused;
  - `grenadeButtonCount` and `laserButtonCount` are null while paused;
  - a pure `pauseButtonShown(touch, state)`.
- [x] 2.3 Headless screenshots:
  - the pause shop over a frozen Divide run (desktop);
  - the group pause shop with ready marks;
  - a phone at 844 × 390 with the Pause button during a run, and the pause shop with "Tap here to resume".

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`. Check that no file has CRLF line endings.
- [x] 3.2 Play-test:
  - solo: P mid-run, buy, resume with P and with Space; pause several times and die, then check the coins;
  - a group run paused by one member, resuming when all are ready;
  - a phone: the Pause button, and the resume tap.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
