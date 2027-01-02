# Tasks

## 1. Continuing

- [x] 1.1 Add `facing` and use it in `reachCheckpoints` and `checkpointOf`; without any checkpoint continue at the start point. Verify: tests in `checkpoints.test.ts` for every scenario of "Continuing" and "Continuing before a boss", also in a group where players are in different arenas.
- [x] 1.2 Remove the limit: `continues` in the table, `continuesLeft`, and every place that uses them. Verify: a test continues 10 times on each difficulty, and nothing in `src` and `server` mentions the limit any more.
- [x] 1.3 In the game's own rooms, die in each of the six arenas, entered on foot and through the portal. Verify: a test in `theWorld.test.ts` names the room and pad where players continue, and that they can walk into the arena from there.
- [x] 1.4 Test that a solo player with one of everything has the same inventory, coins, level, points, gear, weapon and gems after dying at the first boss and continuing. Verify: the test fails on the code before this change.
- [x] 1.5 The lost screen says where players continue, also for the start and before a boss. Verify: a test of the line for all three, and see it on a desktop and on a phone of 844 × 390.

## 2. Dropping

- [x] 2.1 Allow dropping everything but materials and gems, also alone, with what is worn or held. Verify: tests in `dropping.test.ts` for every scenario of "Dropping items" and "Dropping gear and weapons", and for each kind of item that it can be dropped and taken again.
- [x] 2.2 Crafted items only once, and class armour only for its class. Verify: tests for "Dropped" in crafting, for both crafters' windows, and for picking up with each class.
- [x] 2.3 At most one dropped piece of what stays at its first place. Verify: tests for both scenarios, and 1000 random drops and pick-ups never leave more than one of each.
- [x] 2.4 The Drop button alone, and for worn gear and the weapon in hand. Verify: tests in `inventory.test.ts`, and see on a desktop and a phone that it fits.
- [x] 2.5 Dropping in a group with 200 ms to the server. Verify: a test in `server/dropping.test.ts` that gear and weapons don't jump back into the slot.

## 3. Saves and texts

- [x] 3.1 Save version 6 that still takes version 5, and keep lost adventures, alone and for a group's leader. Verify: tests with a save made by the code before this change, and with a lost adventure on Hard.
- [x] 3.2 Change `world/README.md` (checkpoints, table of difficulties, dropping) and descriptions that speak of dropping or continuing. Verify: read them, and `npm run check:world` passes.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, `openspec validate --strict` and the CRLF check. Verify: everything passes.
- [x] 4.2 Play both parts in a real browser, alone and with two players. Verify: after dying at the first boss everything is still in the bag, both players see the same, and there are no console errors.
- [x] 4.3 The user play-tests it: die at the first boss alone on Medium or Hard, continue, and drop some items.
