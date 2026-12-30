# Tasks

## 1. Resuming without players who are out

- [x] 1.1 In `src/game/step.ts`, make `allReady` look only at active players while the run is paused, and ignore ready presses from members who aren't active. Update the pause tests that expect the old wait. Add tests for: a player who is out, a watcher, the next run still waiting for everyone, and the last unready player leaving during a pause. Verify with `npx vitest run --pool=vmThreads`.
- [x] 1.2 Make `resumeRun` cancel and refund any wall still being placed. Test: a player who is out is placing a wall, the others get ready, the run resumes, `placing` is null and the 200 coins are back.

## 2. Reviving

- [x] 2.1 Add `REVIVE_PRICE` (10,000) to `src/game/constants.ts` and `Member.outTick`, set when a player goes out and cleared in `startRun`. Add `reviveTarget`, `reviveCost` and `buyRevive` to `src/game/shop.ts` as in design.md. Test every scenario of "Reviving a teammate" and "Coming back after a revive".
- [x] 2.2 Add the `buy9` flag to `src/game/types.ts`, `src/input/keyboard.ts` (Digit9, Numpad9), `INPUT_FLAGS` and the server's `ONE_TICK_FLAGS`, and map it to `buyRevive` in `stepMemberShop`. Test the keyboard, the message round trip, and in server/session.test that one press with two players out and 25,000 coins revives exactly one.

## 3. Screen

- [x] 3.1 In `src/render/shopLayout.ts`, add the Team label, row 9 and its text, and the prompt and names positions for a group's pause shop. Tapping uses the same positions. Test: a tap on row 9 gives `buy9` only in a group's pause shop; the prompt tap works at both positions; neighbouring tap areas don't overlap.
- [x] 3.2 In `src/render/players.ts` and `prompts.ts`, count only active players in the paused prompt, show "Waiting for the players in the run" to the others, and give 'out' and 'watching' in the paused list of names. In `src/render/ui.ts`, draw the Team row and those statuses. Test the prompt and the list.
- [x] 3.3 Take screenshots of a group's pause shop with one player out, with nobody out, with a longest-allowed name, and as seen by the player who is out, on desktop (1100 × 760) and phone landscape (844 × 390). Check that solo pause and the shop after a run look as before.

## 4. Checks

- [x] 4.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass.
- [x] 4.2 Play-test with two or more browsers: one player goes out, another pauses and resumes without them; then pause and revive them with 9 for 10,000 coins, and they play on with 1 life.
