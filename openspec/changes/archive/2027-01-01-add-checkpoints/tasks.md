# Tasks

## 1. Rules

- [x] 1.1 Read `checkpoint` on teleports and work out where each arena's players continue. Test every scenario of "Checkpoint in a room file".
- [x] 1.2 Remember whose things lie at a body, and forget it when that player leaves. Test that picking up, dying again and leaving change it as design.md decision 4 says.
- [x] 1.3 Add `src/adventure/checkpoints.ts` with `checkpointOf`, `canContinue` and `continueAdventure`. Test every scenario of "A checkpoint after each arena", "Continuing", "What players keep" and "What stays and what starts over".
- [x] 1.4 Add the limits to the table of difficulties. Test every scenario of "How often", and that starting over gives all of them back.
- [x] 1.5 Let `action` continue and `reset` start over on the lost screen, from half a second on. Test "Still shooting", "No checkpoint" and "Both at once".

## 2. Groups

- [x] 2.1 Test in `server/adventure.test.ts` with the fake network at 200 ms that a group of two continues: both are at the checkpoint, none is moved back or seen gliding, and one joining during the lost screen comes along.

## 3. Screen

- [x] 3.1 Draw the lost screen with both choices, the room and how many are left, add the two buttons, and let taps elsewhere do nothing. Test the texts, and see screenshots on a desktop and a phone of 844 × 390 on Easy, Medium and Hard, and without a checkpoint.
- [x] 3.2 Show "Checkpoint reached" for 3 seconds. See in the browser that it covers neither the boss's reward nor the message about the new life.

## 4. World and guide

- [x] 4.1 Mark the teleport to the crossroads in all four arenas. `npm run check:world` says that 19 rooms are fine, and a test continues from each of the four.
- [x] 4.2 Describe checkpoints, the property and the limits in `world/README.md`. Follow it to add an arena with a marked teleport in a test room, and continue from it.

## 5. The whole thing

- [x] 5.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 5.2 In a real browser, solo on Medium: defeat a boss, die in another arena, continue, see the items and the boss's full health, use all three, and start over. There are no console errors, and losing in Survival is as before.
- [x] 5.3 The user play-tests it solo and in a group, and says whether the limits feel right.
