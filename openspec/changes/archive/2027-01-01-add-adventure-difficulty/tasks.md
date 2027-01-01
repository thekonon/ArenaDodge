# Tasks

## 1. The rules

- [x] 1.1 Write `src/adventure/difficulty.ts` and give the state its `difficulty`, through `createAdventure` and kept by `startAdventure`. Test the table, `parseDifficulty` with unknown values, that playing again keeps it, and that the recorded Survival runs are unchanged.
- [x] 1.2 Let arena bosses heal only on Medium and Hard. Test the scenarios of "Arena boss" on all three, for a kingdom's boss and the main boss.
- [x] 1.3 Leave half the coins on Medium and Hard. Test every scenario of "Fewer coins on Medium and Hard", that 100 chasers leave 250 coins, that Easy is as before, and that the way to each kingdom's shop has at least 150 coins on Medium.
- [x] 1.4 Open fight rooms and cleared doors on Hard. Test every scenario of "Skipping fights on Hard", "Fight rooms" and "Doors that open when a room is cleared", also a cleared door in an arena, and the hints next to a teleport and a door. In the game's own world, a walk through each kingdom's fight rooms on Hard reaches the arena.
- [x] 1.5 Let the enemies of a fight room leave coins only once on Hard. Test both scenarios, that it is forgotten when the adventure starts again, and that Easy and Medium pay again as before.

## 2. Lobby and server

- [x] 2.1 Send the difficulty with `create`, keep it in `GroupSession`, the group list and the save file. Test creating, joining, an older message and an older save file without it, a restart, and nonsense values.
- [x] 2.2 Add the buttons and the line to the lobby, remembered in the browser, for Play solo and Create group; show "Adventure · Hard" in the group list. Test `lobbyModel.ts`. In a browser, by mouse, keyboard and on a phone of 844 × 390: every scenario of "Choosing a difficulty", and nothing in the lobby is cut off or moves when switching to Survival.
- [x] 2.3 Test on the fake network at 200 ms that a player on Hard leaves a fight room at once and isn't seen going back.

## 3. Screens and guide

- [x] 3.1 Show the difficulty in the adventure's menu and on its complete and lost screens. See all three in a browser, on a desktop and a phone, solo and in a group.
- [x] 3.2 Update `world/README.md`: what each difficulty does, closed rooms and doors on Hard, and the coins. Every statement matches the tests of group 1.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 4.2 In a real browser with the normal server: solo on each difficulty, and a group of two on Hard created by one and joined by the other with Easy selected. Walk through a fight room and the monster door in the Old Orchard, and stay locked in an arena. No console errors.
- [x] 4.3 Measure the boss fights of a player who hits with half of their shots, at least 10 tries per boss, on Medium: none is shorter than 30 seconds. Note the times on Easy for the user.
- [x] 4.4 The user play-tests all three and says whether Medium leaves enough coins and Hard feels right.
