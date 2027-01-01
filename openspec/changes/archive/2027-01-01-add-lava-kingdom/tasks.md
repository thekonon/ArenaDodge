# Tasks

## 1. Portals, craftsman and map

- [x] 1.1 Read `opens` = `visited` on teleports and close them until their room is explored. Test every scenario of "Portals", "Only a portal" and "Other value".
- [x] 1.2 Leave portals out of the map's layout and lines. Test "Portal yard" in "Where rooms are on the map", and that every room is where it was before.
- [x] 1.3 Add the recipes for the Heat cloak and Obsidian boots, keys 7 and 8, and the text about vaults. Test every scenario of "The craftsman" and "Recipes"; look at the window on a desktop and a phone of 844 × 390.
- [x] 1.4 Enlarge `start` by the yard with the craftsman and the portals to today's five arenas, and put a portal into each of them. Test every scenario of "Portal yard" and "Starting area" that doesn't need the volcano kingdom.

## 2. Early vaults

- [x] 2.1 Build the 9 vaults. `npm run check:world` says that the world is fine. Test every scenario of "Early vaults", and that the scenarios of "A fair way for one player" still hold.
- [x] 2.2 Look at a screenshot of each vault, and solve one of each kind by hand in the browser.

## 3. Heat

- [x] 3.1 Read `hot`, `lava`, `water`, `volcano` and the theme `lava`. Test every scenario of "Hot rooms, portals and volcanoes in a room file", "A fair hot room", "Ground in a room file" and "Theme and practice room".
- [x] 3.2 Add heat in `src/adventure/heat.ts`. Test every scenario of "Heating up", "Overheating", "Water", "Lava" and "Crafted protection from heat".
- [x] 3.3 Add burning circles and volcanoes. Test every scenario of "Volcanoes", and that in 1000 eruptions everyone who walks out by the shortest way 0.2 seconds after the mark is unhurt.
- [x] 3.4 Test "Heat in groups" with the fake network at 200 ms, and that a saved and continued adventure has the same heat and circles.

## 4. Enemies

- [x] 4.1 Let waiting enemies have more than 9 hits in updates. Test that browser and server have the same enemies after 1000 random updates with all new kinds.
- [x] 4.2 Add hounds, spitters and golems in `src/adventure/fireEnemies.ts`. Test every scenario of "Enemies of the volcano", "Fire hound", "Fire spitter", "Magma golem" and "Enemies in a room".
- [x] 4.3 Add their coins. Test every scenario of "Enemies leave coins".

## 5. Volcano King

- [x] 5.1 Add `src/adventure/volcanoKing.ts` with his four attacks. Test every scenario of "Volcano King", "Volcanoes under players" and "Fissures and rain of rocks", and that in 1000 attacks with one to four players everyone who walks out in time is unhurt.
- [x] 5.2 Add his second half and the numbers for Medium and Hard. Test every scenario of "The volcano awakens" and "The Volcano King on Medium and Hard", and that all tests of the other bosses pass unchanged.
- [x] 5.3 Test "Giving everything at once" with six arena bosses.

## 6. Screen

- [x] 6.1 Add the theme, ground, volcano, enemies, boss, portals and crafted items in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 6.2 Draw heat bar, warning, burning circles, fireballs, health bars and portals. Look at screenshots in colour and grey, on a desktop and a phone of 844 × 390, against "Seeing heat", "Portals" and "Colours of a room".

## 7. World and guide

- [x] 7.1 Build `lava-1` to `lava-4` and `lava-arena`, connect them, move the exit and change the signs. `npm run check:world` says that 37 rooms are fine. Test every scenario of "The way into the volcano kingdom", "Volcano kingdom", "From pool to pool", "The end of the adventure", "A goal that is told" and "Half his health".
- [x] 7.2 Describe everything new in `world/README.md`. Follow it to make a small hot room with water, lava, a volcano, a golem and a portal to it, and play it in the game.

## 8. Balance

- [x] 8.1 Let the bot play the 4 levels 10 times on each difficulty with what it has after the Frost King. Report how often it gets through, where it dies, and how often of heat. Change numbers if "Solo" in "A fair volcano kingdom" fails.
- [x] 8.2 Let it fight the king 10 times on each difficulty. Report times and wins. Change his health if "Solo" in "Volcano's Heart" fails.
- [x] 8.3 Let it fight the three kingdom bosses as the first one with a Guardian core made of early materials. Report the times beside those without.

## 9. The whole thing

- [x] 9.1 Measure an update and a tick with four players in the king's second half on Hard: less than 32 KB, and less than 5 ms on average.
- [x] 9.2 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 9.3 In a real browser, take a portal there and back, craft in the yard, and go from the Ice Throne to the exit, solo and in a group of two with 200 ms; overheat once, die at the king and continue. There are no console errors, and Survival plays as before.
- [x] 9.4 The user play-tests it and says whether heat, enemies, boss and portals feel right.
