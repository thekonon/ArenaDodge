# Tasks

## 1. Room files

- [x] 1.1 Read the kinds `snowball`, `guard`, `mage`, `dash`, `ricochet` and `frost-rounds`, and `{dash}` in signs. Test every scenario of "Items in a room", "Enemies in a room" and "Signs in a room file".

## 2. Enemies

- [x] 2.1 Add snowballs in `src/adventure/frostEnemies.ts`. Test every scenario of "Snowball", also in a fight room and against turrets.
- [x] 2.2 Add ice guards and their shield. Test every scenario of "Ice guard" and "A guard without its shield", and that Survival's recorded runs are as before.
- [x] 2.3 Add frost mages and circles. Test every scenario of "Frost mage", "Frost closes holes" and the two about leaving a circle in "A fair frozen kingdom".
- [x] 2.4 Leave coins for the new kinds. Test every scenario of "Enemies leave coins".

## 3. Power-ups

- [x] 3.1 Add Dash with its key, field in the messages and rules in `src/adventure/frostPowers.ts`. Test every scenario of "Dash" and "Dash for everyone", and that in 1000 dashes from random places nobody is in a wall, a hole or outside of the room.
- [x] 3.2 Add Ricochet. Test every scenario of "Ricochet", and that in 1000 random shots no bullet is ever inside a wall.
- [x] 3.3 Add Frost rounds. Test every scenario of "Frost rounds".
- [x] 3.4 Add descriptions, commands and rules for dying and leaving. Test every scenario of "Ricochet and Frost rounds as powers".

## 4. Groups

- [x] 4.1 Test "New enemies in groups" in `server/adventure.test.ts` with the fake network at 200 ms, and that a dash isn't moved back by an update.
- [x] 4.2 Measure an update and a tick with four players in the third wave of the Frost Keep: less than 32 KB, and less than 5 ms on average.

## 5. Screen

- [x] 5.1 Add sprites for the enemies and power-ups in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 5.2 Draw shields up and down, circles, slowed enemies and a dash, and the Dash button with the time until it is ready. Look at a screenshot of each on all kinds of ground, on a desktop and a phone of 844 × 390 with all buttons there.

## 6. World and guide

- [x] 6.1 Build `ice-1` to `ice-4`, and the teleport, sign and Dash in `throne`. `npm run check:world` says that 24 rooms are fine. Test every scenario of "The way into the frozen kingdom" and "Frozen kingdom".
- [x] 6.2 Describe the new kinds in `world/README.md`. Follow it to add a room with one of each, and play it in the game.

## 7. Balance

- [x] 7.1 Let a bot that hits with half its shots play the 4 rooms 10 times on each difficulty, with what it has after the main boss. Report how often it gets through and where it dies. Use fewer enemies if it is less than half on Easy.
- [x] 7.2 Report the times of the main boss fight with and without Ricochet and Frost rounds given by command, 10 tries each.

## 8. The whole thing

- [x] 8.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 8.2 In a real browser, go from the Throne Room to the Frost Keep, solo and in a group of two, and use all three power-ups. There are no console errors, and Survival starts and plays as before.
- [x] 8.3 The user play-tests it and says whether the enemies, the ground and the power-ups work well together, before `add-frost-king` is begun.
