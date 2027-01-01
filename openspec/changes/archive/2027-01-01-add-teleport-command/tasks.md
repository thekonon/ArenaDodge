## 1. Moving a player

- [x] 1.1 Take `arrive` out of `useTeleport` and write `src/adventure/sendTo.ts` with the entrance of every room. Test that the entrances of the game's own 19 rooms and of a world with two ways into a room are the first ones on foot, that every entrance can be stood on, and that all tests of walking through teleports still pass.
- [x] 1.2 Move a player to a room or a teammate. Test every scenario of "Sending a player to a room", "Sending a player to a teammate" and "Arriving by command" but those that need a connection or a window, for a teammate on a teleport, next to one and far from any.
- [x] 1.3 Test every scenario of "Arenas and fight rooms by command" for an arena and a fight room, also that the answer says when a fight starts over, and that a practice room is as before when its last player is sent out.

## 2. The server window

- [x] 2.1 Add `rooms` and `teleport` to `server/commands.ts` and the help. Test every scenario of "Listing the rooms", "When a player can't be moved" and "Names in the teleport command" in `server/commands.test.ts`, and that `items`, `give` and `reset-password` answer as before.
- [x] 2.2 Test the slow connection in `server/adventure.test.ts` with the fake network at 200 ms: the player walks while being sent to another room and, a second time, within the same room; their own and their teammate's screen show them there and never back in the old place.

## 3. The solo console

- [x] 3.1 Offer `adventure.rooms()` and `adventure.teleport()` in `src/main.ts`. In a real browser's console, try every scenario of "Teleporting in a solo adventure" and "Only the host moves players in groups", also with the shop, the map and the menu open.
- [x] 3.2 Explain both consoles in `world/README.md` after the gifts, with arenas, skipped doors and how to get someone back. Every command in it is typed as written and does what it says.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 4.2 In a real browser with the normal server, as a group of two: send one to another room, to the teammate, into an arena and out during the fight, and from an open shop. Both screens and both maps show it right, and there are no console errors.
- [x] 4.3 The user play-tests the commands in a group and solo, and says whether arriving at the entrance is the right place.
