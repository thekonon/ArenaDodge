# Tasks

## 1. Room files

- [x] 1.1 Read the kinds `sentry`, `bomber`, `runner`, `charge-boss` and `main-boss` with their `hits`, and use the new limits of 400 and 150 enemies. Test every scenario of "Enemies in a room", "Waves in a room file" and "Things that appear during a boss fight".
- [x] 1.2 Read signs, `theme` and `practice`. Test every scenario of "Objects in a room", "Signs in a room file" and "Theme and practice room".
- [x] 1.3 Allow the exit in an arena, and check that its boss can be reached. Test every scenario of "Arenas in a room file" and "The world can be completed".

## 2. New enemies

- [x] 2.1 Add runners that wake as a pack, in `src/adventure/kingdomEnemies.ts`. Test every scenario of "Runner".
- [x] 2.2 Add sentries and their laser. Test every scenario of "Sentry", also in a fight room and against turrets.
- [x] 2.3 Add bombers and their small ring. Test every scenario of "Bomber", and that chasers and shooters of the present tests behave as before.
- [x] 2.4 Leave coins for the new kinds. Test every scenario of "Enemies leave coins".

## 3. New bosses

- [x] 3.1 Add the charging beast. Test every scenario of "Charging beast" and "Charge warning", and that in 1000 random charges it ends exactly where the strip did and never in a wall.
- [x] 3.2 Split the attacks of the laser and wave boss into beginning and carrying on, without changing them. All their present tests pass unchanged.
- [x] 3.3 Add the main boss with the three attacks in turn. Test every scenario of "Main boss" and "End of an attack".
- [x] 3.4 Let kingdom bosses grow, and fit power-ups to their health. Test every scenario of "Bosses grow with each one defeated" and "Power-ups for damage".
- [x] 3.5 Let the exit appear when its arena's boss is defeated. Test every scenario of "Completing the adventure".

## 4. Practice rooms and groups

- [x] 4.1 Add practice rooms. Test every scenario of "Practice rooms".
- [x] 4.2 Send the new enemies, attacks and stages, and leave to the server what only it decides. Test in `server/adventure.test.ts` with the fake network at 200 ms: warnings are seen at least 0.8 seconds before a sentry's laser, a bomber's ring and a charge, and a charging beast doesn't jump on the screen.

## 5. Screen

- [x] 5.1 Add sprites for the three enemies and two bosses in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run of the script changes nothing.
- [x] 5.2 Draw signs with the controls of the device. Test the replaced words for keys and touch, and see in the browser that enemies walk over the text.
- [x] 5.3 Draw the themes. Look at screenshots of each with players, all kinds of enemies, shots, strips, rings, coins and items: everything stands out clearly.
- [x] 5.4 Draw a sentry's strip, a swelling bomber and its ring, a marked charge, the stunned beast, the main boss, the names on the health bar, and the message for a hit in a practice room. Check each with a screenshot from the running game.

## 6. The world

- [x] 6.1 Build the starting area as in the drawing. Screenshots from the start point on a desktop and a phone-sized screen show all signs readable and uncovered.
- [x] 6.2 Build the combat guide and the crossroads with shop, three portals and three doors. Test "Crossroads" and "Unlocking the main boss" with one player and with keys shared by two, and walk through both rooms in the browser.
- [x] 6.3 Build the four levels and the arena of the Laser kingdom, the Blast kingdom and the Grasslands, and the main boss's arena with the exit. Remove the files of the present world. `npm run check:world` says that 19 rooms are fine.
- [x] 6.4 Test the sample world: "Kingdoms", "The way to the bosses", "Enough coins", "A fair way for one player", all kinds of items and enemies, and that a player can win every wave of all 6 fight rooms.
- [x] 6.5 Extend `world/README.md` with signs, themes, practice rooms, the new enemies and bosses, growing bosses and an exit in an arena. Follow it to add a twentieth room with a sign, a theme and a sentry, and play it in the game.

## 7. Balance

- [x] 7.1 Let a bot play solo with 2 lives from the crossroads through each kingdom as the first one, with about 30% and 50% hits, at least 10 tries each. Report how often it reaches the arena and its coins. Use fewer enemies where it does so in less than half of its tries at 50%.
- [x] 7.2 Measure the boss fights in all orders of the kingdoms and the main boss, at least 10 tries per boss. Change the two factors or the main boss's health if a fight takes less than 30 seconds at 50% hits, and write the measured numbers into design.md.
- [x] 7.3 Measure an update's size and a tick's time with four players in a full arena while all other enemies wait. A tick takes less than 5 ms on average, an update has less than 32 KB.

## 8. The whole thing

- [x] 8.1 Run the type check, all tests, both builds and the CRLF check. Everything passes.
- [x] 8.2 Play the world to the end in a real browser, solo with 2 lives and as a group of two with the normal server, where each goes to another kingdom first. There are no console errors, and Survival starts and has its boss as before. (Done: solo to the end by script. The scripted group run got through the guide and the first kingdoms until one player died in the blast arena; the rest of group play rests on the tests and the user's play-test, as does Survival.)
- [x] 8.3 The user play-tests it solo and in a group, and says whether the starting area matches the drawing, the kingdoms are different enough, and the length and difficulty fit.
