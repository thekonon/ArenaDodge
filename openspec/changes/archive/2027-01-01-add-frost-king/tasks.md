# Tasks

## 1. Room files

- [x] 1.1 Read the kind `frost-king` and ground with `appears`. Test every scenario of "Enemies in a room", "Arenas in a room file", "Things that appear during a boss fight" and "Ground in a room file".

## 2. The king

- [x] 2.1 Add `src/adventure/frostKing.ts` with his turns and ice walls. Test every scenario of "Frost King" and "Ice walls", and that in 1000 attacks no wall is too close to another and nobody ends up inside one.
- [x] 2.2 Add the blizzard. Test every scenario of "Blizzard", and that in 1000 rounds with one to four players, on all kinds of ground, everyone who walks out by the shortest way 0.2 seconds after the mark is unhurt.
- [x] 2.3 Add his shield and the ground that appears. Test every scenario of "The king at half his health" and "Ground that appears".
- [x] 2.4 Add the numbers for Medium and Hard. Test every scenario of "The Frost King on Medium and Hard", and that all tests of the main boss pass unchanged.

## 3. Groups

- [x] 3.1 Send his walls and attacks. Test "The Frost King in groups" in `server/adventure.test.ts` with the fake network at 200 ms, and the marks' 0.8 seconds.
- [x] 3.2 Measure an update and a tick with four players and the crowd on Hard at half his health: less than 32 KB, and less than 5 ms on average.

## 4. Screen

- [x] 4.1 Add sprites for the king and his walls in `scripts/generate-sprites.mjs`; the game draws shards and his shield, as they turn. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 4.2 Draw marks, walls, glowing walls, shards, his shield and the floor as it changes. Look at a screenshot of each, on a desktop and a phone of 844 × 390, with players and all enemies of the fight.

## 5. World and guide

- [x] 5.1 Build `ice-arena`, connect it, move the exit and change the signs. `npm run check:world` says that 25 rooms are fine. Test every scenario of "The end of the adventure", "The way to the main boss", "Ice Throne" and "A goal that is told".
- [x] 5.2 Describe the king, ground that appears and his numbers in `world/README.md`. Follow it to add a small arena with him and 300 health, and play it in the game.

## 6. Balance

- [x] 6.1 Let the bot fight him 10 times on each difficulty, with what it has after the other bosses and the frozen kingdom. Report times, lives lost and wins. Change his health or the called enemies if the scenario "Solo" of "Ice Throne" fails.
- [x] 6.2 Let the bot play from the crossroads to the exit, and report how long a whole adventure takes now and before.

## 7. The whole thing

- [x] 7.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 7.2 In a real browser, go from the Throne Room to the exit, solo and in a group of two, and die once at the king and continue. There are no console errors, and Survival starts and has its boss as before.
- [x] 7.3 The user play-tests the whole adventure and says whether the king and the length fit.
