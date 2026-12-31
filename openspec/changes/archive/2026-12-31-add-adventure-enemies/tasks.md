# Tasks

## 1. Shared code, with Survival unchanged

- [x] 1.1 Make path finding in `src/game/walls.ts` work on an area with its own walls and targets, and use the whole map as the area in Survival. All existing tests, including the recorded runs, pass unchanged.
- [x] 1.2 Work out open cells from the cells around each wall. Test that the result is the same as before on every map, and report the time for a room of 10 × 10 screens with 100 walls (less than 50 ms).
- [x] 1.3 Let chasers, shooters, the boss and turrets run on one room's part of the state (design, decision 3). All existing tests and recorded runs pass unchanged.

## 2. Enemies in room files

- [x] 2.1 Read `enemy` objects, the kind `heart` and doors with `opens` in `src/adventure/room.ts`. Test every scenario of "Enemies in a room" that concerns one room, "Items in a room", "Doors and cracked walls in a room" and "Objects in a room", and that the present rooms give the same result as before.
- [x] 2.2 Add enemies to the world and its checks in `src/adventure/world.ts`: the limits of 150 enemies and one boss, and "Room for enemies". Test each scenario.
- [x] 2.3 Extend the reachability check to enemies and doors for cleared rooms. Test every scenario of "The world can be completed", and report the time for 30 large rooms (at most a few seconds).

## 3. Enemies in the game

- [x] 3.1 Put the enemies into the state when an adventure starts, and add waking, moving and staying in the room in `src/adventure/enemies.ts`. Test every scenario of "Kinds of enemies", "Enemies wait until they notice someone" and "Enemies stay in their room", and that enemies find their way around walls and through an opened door.
- [x] 3.2 Add what happens in rooms without players, and defeated enemies. Test every scenario of "Rooms without players" and "Defeated enemies stay defeated".
- [x] 3.3 Let bullets hit enemies without Survival's rewards, and turn on auto-fire. Test every scenario of "Shooting in an adventure", "Bullets in rooms" and "Nothing else happens in an adventure".
- [x] 3.4 Let turrets shoot and be destroyed. Test every scenario of "Turrets from the ground", and that a turret never shoots into another room.

## 4. Lives and death

- [x] 4.1 Add two lives, hits and safe arrival. Test every scenario of "Two lives" and "Safe arrival".
- [x] 4.2 Add dying and bringing back with a heart. Test every scenario of "Dying" and "Bringing back a dead teammate".
- [x] 4.3 Add the phase `lost`, and count only living players at the exit. Test every scenario of "Losing the adventure", "Completing the adventure" and "Leaving an adventure".
- [x] 4.4 Open doors when their room is cleared. Test every scenario of "Doors that open when a room is cleared".

## 5. Groups

- [x] 5.1 Let the browser's copy move enemies and shots without deciding hits, deaths, hearts or doors, and smooth corrections. Test every scenario of "Fighting in a group reacts at once" in `server/adventure.test.ts` with the fake network, and that joining, leaving and dying give the same state on both sides.
- [x] 5.2 Measure the size of an update and the time of a tick with 150 enemies and four players in four rooms. Report both next to a late Survival wave; a tick on the server takes less than 5 ms on average.

## 6. Screen

- [x] 6.1 Add sprites for the heart and the door mark in `scripts/generate-sprites.mjs`, and the heart's name and description. The sprite tests pass, and a second run of the script changes nothing.
- [x] 6.2 Draw waiting enemies, bodies, lives, the boss's arrow, the door's message and who died. Test the arrows, player list and texts, and check each of them in a real browser with screenshots.
- [x] 6.3 Add the "Adventure lost" screen and the message for a dead player, with keys and touch, and show the auto-fire button in an adventure. Test when each is shown, and check in a browser on a desktop and a phone-sized screen.

## 7. World and guide

- [x] 7.1 Add enemies of every kind, a heart and a door for a cleared room to the sample rooms. `npm run check:world` says that the world is fine and has 3 rooms.
- [x] 7.2 Explain enemies, hearts and doors for cleared rooms in `world/README.md`, with advice on how many to place. Follow the guide to add a shooter with 2 hits, and see it in the game.

## 8. The whole thing

- [x] 8.1 Run the type check, all tests, both builds and the CRLF check. Everything passes.
- [x] 8.2 Play the sample world to the end in a real browser, solo and as a group of two in which one player dies and is brought back, then lose once. There are no console errors, and Survival still starts and plays.
- [x] 8.3 The user play-tests it: solo, and in a group with someone dying and being brought back.
