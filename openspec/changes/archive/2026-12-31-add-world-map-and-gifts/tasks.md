# Tasks

## 1. Exploring

- [x] 1.1 Add `explored` to the game state and mark cells in `src/adventure/explored.ts` at the end of `adventureTick`; reset it when an adventure starts. Test every scenario of "Exploring", also with rooms whose sides are no multiple of 160.
- [x] 1.2 Share it in groups. Test every scenario of "A group shares its map" in `server/adventure.test.ts` with the fake network at 200 ms, that an update without `explored` breaks nothing, and that the sample world fully explored adds less than 600 bytes to an update.

## 2. The map

- [x] 2.1 Compute the rooms' places in `src/adventure/mapLayout.ts`. Test every scenario of "Where rooms are on the map" with the sample world and with 100 random worlds: no two rooms overlap, and the result is always the same.
- [x] 2.2 Work out what to draw as plain lists. Test every scenario of "What the map shows", "The unexplored is missing" and "Players on the map", also that in 100 random walks nothing on the map lies outside explored cells.
- [x] 2.3 Add the panel `map` with M, the touch Map button and Esc, P as for the inventory. Test every scenario of "Opening the map" on `panelAfter` and the touch buttons, and that M in Survival's shop works as before.
- [x] 2.4 Build the window in `src/ui/worldMap.ts` with dragging, wheel, + and −. Test the limits of zoom and position as plain functions. In a browser, see every scenario of "Moving and zooming the map", with screenshots at a desktop and a phone size, early in the adventure and with all 19 rooms explored.

## 3. Words

- [x] 3.1 Name the map in the help line and add `{map}` to signs, with its row in the table of `world/README.md`. Test the scenarios "Help line" and "The map's key", and that a misspelled word is still reported with all names.
- [x] 3.2 Add the map to the controls sign in `world/start.tmj`. `npm run check:world` says that the world is fine, and a screenshot of the start on a desktop and a phone shows every sign readable.

## 4. Gifts

- [x] 4.1 Add numbers for the kinds that had none in `src/adventure/carried.ts`. Test that the old numbers stay the same, that gifted dynamite explodes and is used up while the world's own stays where it is, and that a gifted turret can be placed, taken back and left behind.
- [x] 4.2 Write ids, list and `give` in `src/adventure/gifts.ts`. Test every scenario of "Item ids" and "When an item can't be given" that needs no server, and that each item of the sample world can be given, works and shows its message.
- [x] 4.3 Add `items` and `give` to the server window. Test every scenario of "Listing the items", "Giving an item in a group", "When an item can't be given" and "Players of the same name" in `server/commands.test.ts`, the slow connection in `server/adventure.test.ts`, and that `reset-password` works as before.
- [x] 4.4 Offer `adventure.items()` and `adventure.give()` in the browser. Try every scenario of "Giving an item in a solo adventure" and "Only the host gives in groups" in a real browser's console.
- [x] 4.5 Explain ids and both consoles in `world/README.md`, with a table of the kinds. Every command in it is typed as written and does what it says.

## 5. The whole thing

- [x] 5.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes, and a tick with a full arena and four players still takes less than 5 ms on average.
- [x] 5.2 Play in a real browser as a group of two with the normal server: explore different kingdoms, compare both maps, and give a key, a life and a speed buff from the server window. There are no console errors.
- [x] 5.3 The user play-tests it solo and in a group, and says whether the map is easy to read and the commands are easy to use.
