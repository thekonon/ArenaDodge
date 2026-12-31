# Tasks

## 1. World files

- [x] 1.1 Add the room reader in `src/adventure/`: Tiled text in, a room or a list of mistakes out. Test every scenario of "One Tiled file per room", "Room name" and "Objects in a room", plus text that isn't JSON, an infinite map, and the class in both `class` and `type`.
- [x] 1.2 Build the world from all rooms: place them on the hidden map, connect teleports, and check starts, exits and distances. Test every scenario of "Connecting teleports", "One start and one exit" and "Room to stand", and that rooms never overlap.
- [x] 1.3 Add the reachability check. Test every scenario of "The world can be completed", and that a world of 30 large rooms is checked in under 5 seconds.
- [x] 1.4 Add the 3 sample rooms in `world/`, load them with `import.meta.glob`, and add `npm run check:world`. Verify that the command says 3 rooms are fine, and that breaking two rooms on purpose lists both mistakes and fails.
- [x] 1.5 Write `world/README.md`, the step-by-step Tiled guide. Verify it by adding a fourth room exactly as described (then removing it) with the check passing.

## 2. Adventure rules

- [x] 2.1 Add `game`, the `'world'` map and the `'complete'` phase to the game state, and use the room's rectangle for the camera, movement and bullet removal. All existing tests, including the scripted runs, pass unchanged; test "Rooms bound what is in them", "Your view stays in your room" and "Bullets in rooms".
- [x] 2.2 Add `src/adventure/adventure.ts` with starting, moving at a fixed speed, shooting and the time, and branch to it from `step`. Test "Starting an adventure", "Shooting in an adventure", "The same walking speed for everyone" and "Nothing else happens in an adventure".
- [x] 2.3 Add teleports. Test every scenario of "Teleports" and "Arriving does not send you back", and that a player crossing a teleport at full speed always triggers it.
- [x] 2.4 Add the exit, the complete screen's state and playing again. Test every scenario of "Completing the adventure" and "Adventure complete screen".

## 3. Groups

- [x] 3.1 Add the mode to `create`, the group list, `GroupSession` and the save file. Test creating, joining in progress, joining on the complete screen, leaving, everyone leaving and coming back, a restart, an old save, and an unknown mode in a message or file counting as Survival.
- [x] 3.2 Refuse creating and joining Adventure groups while the world has mistakes, and give no account score for adventures. Test both on the server.
- [x] 3.3 Run adventures ahead in the browser (`stepAhead`, prediction, smoothing) and leave walls out of the snapshot. Test with `server/fakeNetwork.ts` at 200 ms that walking, shooting and teleporting back and forth for a minute gives no corrections, and that a teammate's teleport is never drawn between rooms. Report the size of an adventure update.

## 4. Lobby and screen

- [x] 4.1 Add the Survival and Adventure choice to the lobby, remembered in the browser, with the adventure's description or the world's mistakes in place of the map cards. Test the lobby model and storage; check in the browser that Play solo, Space and Create group use the selected mode.
- [x] 4.2 Run a solo adventure from `src/main.ts` with its own state. Verify in the browser that Survival's coins and upgrades are unchanged after an adventure.
- [x] 4.3 Draw the room's floor and border, teleports, one-way arrival points and the exit. Verify with screenshots of all 3 rooms, including a corner where nothing outside the room may show.
- [x] 4.4 Add the adventure HUD, help line, player list with rooms, exit count, arrows and complete screen. Test the texts and arrows; check long names and 4 players in screenshots.
- [x] 4.5 Add the menu with P, Esc, the Pause button and taps, and hide the touch buttons that do nothing. Test when each is shown; check in the browser that a group plays on while one member has the menu open.

## 5. Checks

- [x] 5.1 Take screenshots on desktop (1100 × 760) and phone landscape (844 × 390): the lobby in both modes, each room, the menu and the complete screen. Check that nothing overlaps and that Survival looks as before.
- [x] 5.2 Run `npx tsc --noEmit -p .`, the tests with `--pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass. Start the built server and verify that it has the 3 rooms.
- [x] 5.3 Play-test: finish the sample world solo and with two browsers in different rooms, then open a sample room in Tiled, move a wall, save it, and see the change in the game.
