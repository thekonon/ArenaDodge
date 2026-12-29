# Tasks

## 1. Leave group control

- [x] 1.1 Add `src/lobby/leaveButton.ts`, with styles in `index.html` (design §1, §2): a "Leave group" button over the stage at the bottom left, sized with the canvas, plus the L key (ignored while typing, and only while visible). It blurs itself after a click. Keep the visibility rule pure and exported, e.g. `canLeave(mode, view, you)`. Verify with unit tests for `canLeave`, which should be true only in the group shop with your popup closed, and false in solo, during a run, and with the popup open.
- [x] 1.2 Wire it in `src/main.ts` (design §3): show it each tick by `canLeave`; on leave, hide it, switch to a leaving state so a double click sends one `leave`, and return to the lobby on `left` (already handled) or on a lost connection. Verify: `npx tsc --noEmit` and `npx vitest run` pass.

## 2. Check

- [x] 2.1 Headless check with `npm run server` and two browsers. Ana creates "Friday" and Ben joins. Then check that:
  - Ben's shop shows the button clear of the ready line and prices;
  - Ben presses L and sees the lobby with "Ben" in the name field;
  - Ana's list shows only Ana, and Ana's ready mark alone starts a run;
  - Ben joins "Friday" again and is back in its shop;
  - no button shows during the run.

  Clean up `server-data/` from the test afterwards.
- [x] 2.2 Play-test: leave and rejoin a group from your own browser, and check that solo still shows no button.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive updates the `co-op-play` spec.
