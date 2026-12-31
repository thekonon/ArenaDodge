# Tasks

## 1. More than one boss, with nothing else changed

- [x] 1.1 Give adventures a list of bosses, and run bullets, hits and auto-aim once for each room with a living player (design, decision 1). All existing tests and the recorded Survival runs pass unchanged, except adventure tests that read the one boss.
- [x] 1.2 Draw the boss of the shown room, its health bar and its arrow through one helper. Test that players in two rooms each see their own boss, and none of the other.

## 2. Room files

- [x] 2.1 Read the kinds `laser-boss`, `wave-boss`, `piercing` and `shield` and the property `appears` in `src/adventure/room.ts`. Test every scenario of "Enemies in a room", "Items in a room" and "Things that appear during a boss fight" that concerns one room, and that the present rooms give the same result as before.
- [x] 2.2 Extend the check in `src/adventure/world.ts`: one boss per room, a wave boss needs a wall, `appears` needs a boss, and what waits for a boss can only be reached when the boss can. Test each scenario of these and of "The world can be completed", and report the time for 30 large rooms (at most a few seconds).

## 3. The bosses

- [x] 3.1 Add the laser boss: timers, strips that end at walls, and hits on players and turrets. Test every scenario of "Laser boss" and "Laser warning", and that from many places a player is hit exactly when they touch a drawn strip.
- [x] 3.2 Add the wave boss: rings, cover and hits. Test every scenario of "Wave boss" and "Cover from a blast wave", and that from many places a player is hit exactly where the ring is drawn.
- [x] 3.3 Stop all attacks when the boss is defeated or its room has no living player. Test every scenario of "End of an attack" and "Rooms without players".
- [x] 3.4 Add called enemies with their marks. Test every scenario of "Called enemies", and that a door for a cleared room stays closed while enemies are coming.

## 4. Rewards

- [x] 4.1 Give everyone alive a life for a laser or wave boss. Test every scenario of "A life for everyone", "Two lives" and "Nothing else happens in an adventure".
- [x] 4.2 Let items appear when a boss is defeated. Test every scenario of "What a boss leaves behind", and that nobody can pick up an item, see it or read its description before that.
- [x] 4.3 Add the powers. Test every scenario of "Piercing power", "Shield power", "Dying" and "Leaving with items", with and without Survival upgrades.

## 5. Groups

- [x] 5.1 Let browsers go on with attacks but leave their beginning, hits, called enemies and rewards to the server. Test every scenario of "Fighting in a group reacts at once" in `server/adventure.test.ts` with the fake network, including two players who fight two bosses in two rooms.
- [x] 5.2 Measure an update's size and a tick's time with 150 enemies, three bosses attacking at once and four players in different rooms. A tick on the server takes less than 5 ms on average.

## 6. Screen

- [x] 6.1 Add sprites for both bosses and both powers in `scripts/generate-sprites.mjs`, and the powers' names and descriptions. The sprite tests pass, and a second run of the script changes nothing.
- [x] 6.2 Draw strips, lasers, the wave boss's warning, rings with their gaps behind walls, and the marks of coming enemies. Check each in a real browser with screenshots, on a desktop and a phone-sized screen, and report the time a frame takes with two rings.
- [x] 6.3 Show 3 and more hearts, the shield and when it is back, and a message for the extra life. Test the texts, and check in a browser that nothing overlaps on a desktop and a phone-sized screen.

## 7. World and guide

- [x] 7.1 Make the rooms `observatory` and `foundry`, the teleports to them, the two doors and the note (design, decision 7). `npm run check:world` says that the world is fine and has 5 rooms, and a test shows that from every free place in the foundry a player reaches cover before the first ring.
- [x] 7.2 Explain the new bosses, powers and `appears` in `world/README.md`, with advice on building a boss room. Follow the guide to build a small room with a wave boss, two called chasers and a key that appears, and play it in the game.

## 8. The whole thing

- [x] 8.1 Run the type check, all tests, both builds and the CRLF check. Everything passes.
- [x] 8.2 Play the sample world to the end in a real browser, solo with each of the two bosses first, and as a group of two. There are no console errors, and Survival still starts, plays and has its own boss.
- [x] 8.3 The user play-tests both boss rooms, solo and in a group, and says whether they are too hard or too easy.
