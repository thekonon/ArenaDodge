# Tasks

## 1. Room for more enemies

- [x] 1.1 Send waiting enemies as one digit each and put them back in the browser. Test that after 1000 random updates of a played adventure the browser has the same enemies as the server, and that someone who teleports 200 ms ahead of the server sees the new room's enemies at once.
- [x] 1.2 Raise the limits for worlds, and count only rooms with players for what bosses bring. Test every scenario of "Enemies in a room", "New enemies in an arena" and "A crowd at half health".
- [x] 1.3 Let the bot fight the five arena bosses 10 times each on every difficulty, before and after 1.2. Report the times; none is more than a fifth longer than before.

## 2. Puzzles

- [x] 2.1 Read `plate`, `target`, `block`, `spot`, `lever`, `gate` and doors with `puzzle`. Test every scenario of "Puzzles in a room file", "Objects in a room" and "Doors and cracked walls in a room".
- [x] 2.2 Add puzzle doors and floor plates in `src/adventure/puzzles.ts`. Test every scenario of "Puzzles and their doors" and "Floor plates".
- [x] 2.3 Add targets. Test every scenario of "Targets", and that Survival's recorded runs are as before.
- [x] 2.4 Add levers and gates. Test every scenario of "Levers and gates", and that in 1000 random flips nobody is ever inside a closed gate.
- [x] 2.5 Add blocks in `src/adventure/blocks.ts`. Test every scenario of "Blocks" and "Blocks go back", and that in 1000 random pushes with four players and ten enemies nobody is ever inside a block.
- [x] 2.6 Measure a tick with 60 enemies while a block is pushed all the time: less than 5 ms on average.
- [x] 2.7 Extend the check. Test every scenario of "Puzzles that can be solved" and "Nobody is locked in".

## 3. Crafting

- [x] 3.1 Add the materials and the group's stock. Test every scenario of "Materials" and "Items in a room".
- [x] 3.2 Add the recipes and `craftsman` in `src/adventure/crafting.ts` and in room files. Test every scenario of "Recipes", "Craftsman in a room file" and the rules in "The craftsman".
- [x] 3.3 Add what the six items do. Test every scenario of "Crafted damage", "Crafted speed", "Crafted defence" and "Crafted items stay".
- [x] 3.4 Add them to the commands. Test every scenario of "Giving crafted items and materials" and "Giving everything at once".

## 4. Checkpoints

- [x] 4.1 Add checkpoints reached by arriving. Test every scenario of "Checkpoints reached by arriving", "Checkpoint in a room file" and "Choosing on the lost screen", and that all other checkpoint tests pass unchanged.

## 5. Groups

- [x] 5.1 Test "Puzzles in groups" in `server/adventure.test.ts` with the fake network at 200 ms, and two players who craft at the same time.
- [x] 5.2 Measure an update and a tick with four players in the last wave of `fort-5`, and again in the king's second half on Hard, with the whole map explored: less than 32 KB, and less than 5 ms on average.

## 6. Screen

- [x] 6.1 Add the theme `fort` and sprites for puzzles, materials, the craftsman and the crafted items in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 6.2 Draw puzzles in all states, the marked fourth shot, and doors, gates and blocks on the map. Look at screenshots in every theme and in shades of grey, on a desktop and a phone of 844 × 390, against "Seeing the puzzles" and "Colours of a room".
- [x] 6.3 Add the crafting window, the Craft button, materials in the bag, and the messages for puzzles, blocks and found materials. Open, craft and close it with keys and by touch on both sizes; everything can be read, and nothing covers anything else.

## 7. World and guide

- [x] 7.1 Build `fort-1` to `fort-3` and try each puzzle by hand in the browser, before the others are built.
- [x] 7.2 Build `fort-4` to `fort-6` and `workshop`, connect `crossroads` and `throne`, and change the sign at the crossroads. `npm run check:world` says that 32 rooms are fine. Test every scenario of "The Old Fortress", "Vaults of the fortress", "The Workshop", "The way to the main boss" and "Sample world and guide".
- [x] 7.3 Describe puzzles, materials, craftsman, checkpoints, theme and the new limits in `world/README.md`. Follow it to add a room with one puzzle of each kind and a piece of steel, and play it in the game.

## 8. Balance

- [x] 8.1 Let the bot play the 6 levels 10 times on each difficulty with what it has after two kingdoms. Report how often it gets through and where it dies. Use fewer enemies if "Solo" in "A fair fortress" fails.
- [x] 8.2 Let it fight both great bosses 10 times on each difficulty with nothing crafted, with half and with all six items. Report the times, and lower the crafted damage if "With everything crafted" fails.
- [x] 8.3 Report how long a whole adventure takes the bot now and before.

## 9. The whole thing

- [x] 9.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 9.2 In a real browser, solve every puzzle of the fortress, craft all six items and enter the Throne Room, solo and in a group of two with 200 ms, and die once in level 6 and once at the main boss and continue. There are no console errors, and Survival plays as before.
- [x] 9.3 The user play-tests it and says whether the puzzles, the rewards and the length fit.
