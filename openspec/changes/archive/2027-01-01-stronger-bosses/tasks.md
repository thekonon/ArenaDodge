# Tasks

## 1. Speed and attacks

- [x] 1.1 Put the numbers into the table of `difficulty.ts` and use them in the four bosses' files. Test "Faster bosses on Medium and Hard", and that a recorded fight with each boss on Easy is the same tick by tick before and after.
- [x] 1.2 Five lasers and their rhythm. Test "Five lasers", the harm to players and turrets in each strip, and that a player who reacts after half a second can step out from any place between two strips.
- [x] 1.3 Two rings. Test "Two rings, one cover", and that the boss stands still until the second is out. The test that a wall can be reached in time from everywhere passes on all difficulties.
- [x] 1.4 Charges in a row. Test "Three charges", the pause afterwards, and that no charge ends in a wall in 1000 of them at the highest speed.

## 2. Main boss

- [x] 2.1 Health, pauses, `Boss.lasers`, and the ring only after the last charge. Test every scenario of "The main boss on Medium and Hard", also that both attacks are gone when it is defeated or everyone has left.

## 3. Crowd and power-ups

- [x] 3.1 The crowd. Test every scenario of "A crowd at half health", the kinds and numbers for all four cases, the limit of 200, and that the crowd leaves no coins and is gone when the boss is defeated.
- [x] 3.2 Power-ups. Test every scenario of "Fewer power-ups on Medium and Hard", and those of "Power-ups for damage" on Easy.
- [x] 3.3 Let everyone in an arena walk up to 4000 units on Medium and Hard. Test the scenario "Far corner of an arena", and that a group on Easy and one on Hard in the same arena don't share paths.

## 4. Groups

- [x] 4.1 Send updates at once for each marking. Test in `server/adventure.test.ts` with 200 ms to the server on Hard: each strip, charge and second laser is seen at least 0.8 seconds before it hurts, and the boss never jumps.
- [x] 4.2 Measure the size and time of an update with four players, 200 enemies and the main boss in its second half. It stays below 45 KB and 5 ms; otherwise the limit for the crowd goes down.

## 5. Screen and texts

- [x] 5.1 Draw all strips, also those of the second attack. See in the browser in each arena, on a desktop and on a phone of 844 × 390, that lasers, rings and charges can be told apart when they overlap.
- [x] 5.2 Change the lobby's lines for Medium and Hard. Test the texts, and see on a phone that the whole lobby still fits.
- [x] 5.3 Describe the differences in `world/README.md` (arenas, difficulties, advice for health). Read it against the table.

## 6. The whole thing

- [x] 6.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 6.2 Let the boss bot play all four fights on Medium and Hard with what a player has by then, at least 10 tries each. Each can be won, and none takes less than 30 seconds. Report lengths and lives lost. If the main boss takes more than 10 minutes as the median, ask the user about its health.
- [x] 6.3 In a real browser, see one fight of each boss on Hard solo and the main boss in a group of two, up to the end. There are no console errors.
- [x] 6.4 The user play-tests the bosses on Medium and Hard, and says whether they are hard enough and fair.
