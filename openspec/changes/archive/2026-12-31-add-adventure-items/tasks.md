# Tasks

## 1. Items, doors and cracked walls in rooms

- [x] 1.1 Read `item`, `door` and `cracked-wall` objects in `src/adventure/room.ts`. Test every scenario of "Items in a room", "Doors and cracked walls in a room" and "Objects in a room", with line breaks and special characters in a letter's text, and that the present rooms give the same result as before.
- [x] 1.2 Add them to the world and its placement checks in `src/adventure/world.ts`. Test "Room to stand" for items, unknown keys and missing dynamite.
- [x] 1.3 Extend the reachability check to items, doors and cracked walls. Test every scenario of "The world can be completed", and report the time for 30 rooms of 10 × 10 screens (at most a few seconds).

## 2. Rules

- [x] 2.1 Add the item fields to the game state, and the wall list for closed doors and cracked walls. All existing tests, including the scripted Survival runs, pass unchanged; test that the list stays the same object while nothing opens, and "Items start fresh".
- [x] 2.2 Add picking up and the two buffs. Test every scenario of "Picking up items", "Buffs" and "The same walking speed for everyone", and that a player at full buffed speed never skips a teleport or an item.
- [x] 2.3 Add keys and doors. Test every scenario of "Keys and locked doors", and that bullets stop at a closed door and pass an opened one.
- [x] 2.4 Add dynamite. Test every scenario of "Dynamite and cracked walls" and "Dynamite comes back".
- [x] 2.5 Add placing turrets and taking them back. Test every scenario of "Turrets from the ground" and "Bought turrets", and that a turret can't be placed in another room.

## 3. Groups

- [x] 3.1 Leave a player's items on the ground when they leave or lose the connection. Test every scenario of "Leaving with items" in `server/adventure.test.ts`, and that the last player leaving still starts the adventure from the beginning.
- [x] 3.2 Fill in the closed doors and cracked walls in the browser's copy. Test with `server/fakeNetwork.ts` at 200 ms every scenario of "Items react at once in groups", and that picking up buffs, opening doors and using items gives no corrections when nobody else interferes. Report the size of an adventure update.

## 4. Screen and inventory

- [x] 4.1 Draw the six kinds of items, doors, cracked walls, lit dynamite with its explosion, and turrets. Check in screenshots that every kind is easy to tell apart, on the ground and against walls.
- [x] 4.2 Add the inventory panel with descriptions and the Read, Light and Place buttons. Test its lines, counts and texts; check in the browser hovering, a letter with 1000 characters, `<b>` in a letter, and an empty inventory.
- [x] 4.3 Open and close it with B, Esc and the Bag button, together with the menu. Test every scenario of "Inventory"; check with two browsers that a teammate plays on, and that Space shoots again right after closing it.
- [x] 4.4 Show descriptions when the mouse is over an item on the ground, which key a door needs, who has picked up what, and B in the help line. Test the texts; check in screenshots with long names that nothing overlaps.
- [x] 4.5 Give the touch buttons for dynamite and turrets their adventure labels and conditions. Test when each is shown; check at phone size that Bag, Pause, dynamite, turret and both sticks don't cover each other.

## 5. Sample world and guide

- [x] 5.1 Add one item of every kind, a locked door and a cracked wall to the sample rooms, keeping changes the user has made to them. `npm run check:world` says the world is fine; play from start to exit in a browser using the key and the dynamite.
- [x] 5.2 Extend `world/README.md` with items, doors, cracked walls and writing a letter. Follow it to add a room with a letter, a key and a door, see it in the game, then remove the room.

## 6. Checks

- [x] 6.1 Run `npx tsc --noEmit -p .`, the tests with `--pool=vmThreads`, `npm run build`, `npm run build:server`, `npm run check:world` and the CRLF check. All pass. Check in a browser that Survival's grenades, turrets and pickups work as before.
- [x] 6.2 Play-test by the user: finish the sample world solo and with two browsers, use every kind of item, read a letter, leave with the key and let the other player pick it up, then change the text of a letter in Tiled and see it in the game.
