# Tasks

## 1. Rules

- [x] 1.1 The field `merged` of members in `types.ts` and `members.ts`, empty at first and after starting over; `wears`, `ownedOf` and `hasTaken` include it. Verify: tests for shield, heat, lava, snow, cap and pads with each of the ten pieces merged and worn, merged and in the inventory; and that a merged piece can't be made, found or given again.
- [x] 1.2 Lives of a piece together with what is in it, for putting on, taking off, gems, dropping and `give all`. Verify: tests for the scenarios of "Lives when merging", a gem afterwards, and no lives won by taking off, dropping and picking up in any order.
- [x] 1.3 `merge:<kind>` in `craftFrom`: 200 coins, the crafter of the own class, both pieces there, one per class piece, put on at once. Verify: tests for the scenarios of "What can be merged" and "Merging at the crafter", for each class and body part, including tampered requests.
- [x] 1.4 Merges stay with their player: death, continuing, dropping, a teammate taking the piece, leaving and coming back. Verify: tests for the scenarios of "Merges belong to the player", solo and in a group.
- [x] 1.5 Speed with everything. Verify: the test that runs against walls with every speed bonus also has class boots of tier 3 with Winged boots and 5 skill points, and nobody is ever inside a wall; a test for 140% and 210%.

## 2. Saves and groups

- [x] 2.1 Save version 7, with versions 5 and 6 still read. Verify: the test of the saved fields; a save of each older version goes on with nothing merged; a version 7 save keeps its merges.
- [x] 2.2 Groups: the browser sends `merge:` from the open window, and runs it ahead. Verify: a server test with 200 ms round trip: seen at once, paid once, never undone, and known to teammates.

## 3. Screen

- [x] 3.1 The Merge page in `craftWindow.ts` with its lines, reasons and "For good?". Verify: tests for the lines in each case of "The Merge page" and for the two presses (once, twice quickly, twice slowly, too late); in the browser with mouse, keys and touch, on desktop and a phone of 844 × 390, with ten pieces.
- [x] 3.2 Merged pieces in the inventory: name and description. Verify: a test for both texts; in the browser the slot, "Take off", "Put on" and "Drop", on desktop and phone, with the longest pair of names.
- [x] 3.3 Descriptions of the crafters and of gear that can be merged name it where it helps, and merging makes the crafting sound, once. Verify: a test for the sound, also when merging adds lives; read the texts in the browser.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check, `openspec validate --strict`, the CRLF check and the import order check, and merge in the browser alone and with two players without console errors. Verify: everything passes.
- [x] 4.2 The user play-tests it: `adventure.give("all")`, go to the crafter of the class in the yard, merge Plate armour into the body piece and Winged boots into the boots, compare lives and speed, and say whether 200 coins is right.
