# Tasks

## 1. Chosen map and setting

- [x] 1.1 Add `chosenMapId`, `teleportMode` (default false) and `teleportTo` (null) to the game state. Make `startRun`, `setMap` and `GroupSession.mapId` use `chosenMapId` as in design.md. Test: `startRun` returns to the chosen map after `mapId` changed, and choosing a map still works in solo and group. All existing tests pass.
- [x] 1.2 Add the `teleport` flag on KeyT to `src/game/types.ts`, `src/input/keyboard.ts`, `INPUT_FLAGS` and the server's `ONE_TICK_FLAGS`, and the toggle in `stepMemberShop`. Test every scenario of "Switching teleport mode", and in server/session.test that one press toggles exactly once.
- [x] 1.3 Save and load `teleportMode` in `server/store.ts`, `server/app.ts` and `server/session.ts`. Test: it survives a restart, an older save loads with it off, a value that isn't exactly true counts as off, and a restart mid-run on another map keeps the chosen map.

## 2. Teleporting

- [x] 2.1 Pick the map in `damageBoss`. Test: never the current map, all four others over many seeds, and with the mode off or in solo the random generator's state is the same as before this change.
- [x] 2.2 Add `src/game/teleport.ts` and call it from `advanceWave` before `spawnWave`. Test every scenario of "The teleport" and "What stays behind", from and to all five maps: players on open floor, enemies inside the map, clear of walls and at least 200 units away, and the boss can reach the players. Also test a player who is out, a revive after a teleport, a pause during the countdown, and a run that ends during it.

## 3. Screen

- [x] 3.1 In `src/render/shopLayout.ts`, `ui.ts` and `prompts.ts`, show and tap the setting on the group shop's map line, and use the chosen map for that line and the popup's highlight. Test the taps in a group, in solo and while paused, and that the two tap boxes don't overlap.
- [x] 3.2 Add the countdown message to `src/game/hud.ts` and draw it for every member. Test its text at 3, 2 and 1 seconds, and that there is none without a pending teleport.
- [x] 3.3 Take screenshots on desktop (1100 × 760) and phone landscape (844 × 390): the group shop with the mode off and on and the longest map text, the countdown, and the first moments on the new map. Check that the solo shop looks as before.

## 4. Checks

- [x] 4.1 Measure the slowest server tick at a teleport to each large map, and compare it with the start of a run on that map. Report the numbers.
- [x] 4.2 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass.
- [x] 4.3 Play-test with two or more browsers: switch the mode on with T, defeat wave 5's boss, watch the countdown and play wave 6 on the new map; then end the run and check that the shop still shows the chosen map.
