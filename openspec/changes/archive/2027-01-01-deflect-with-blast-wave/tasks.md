# Tasks

## 1. Rings

- [x] 1.1 Gaps in rings: `BlastWave.gone`, and harm to players and turrets only outside of them. Test that in 600 places a ring hurts exactly where it is drawn, with gaps and walls.
- [x] 1.2 Let a player's blast wave open gaps. Test every scenario of "Deflecting rings", that each of the two rings on Hard is deflected, and that without the weapon every fight is the same tick by tick as before.
- [x] 1.3 Throw the parts back. Test every scenario of "A thrown back ring", also with two players at one ring, a charging boss, an owner who dies meanwhile, and that the list is empty after the fight and when everyone has left.

## 2. Shots

- [x] 2.1 Turn round shots of shooters and the plain boss. Test every scenario of "Deflecting shots", and that a deflected shot never flies through a wall.

## 3. Groups

- [x] 3.1 Test in `server/adventure.test.ts` with 200 ms to the server: the gap is there at once, doesn't vanish when the server replies, and whoever is in it loses no life. A browser running ahead takes no health from the boss on its own.
- [x] 3.2 Measure an update and a tick with four players who all deflect, two rings, 200 enemies and the main boss. It stays below 45 KB, and below 5 ms in plain Node.

## 4. Screen and texts

- [x] 4.1 Draw gaps and what flies back. See in the browser, on a desktop and on a phone of 844 × 390, that gap, blue arc and deflected shots can be told apart from what hurts, also in the crowd of the main boss.
- [x] 4.2 Change the description of the blast wave. Test its text, and see that it fits into the inventory on a phone.
- [x] 4.3 Describe it in `world/README.md` (items, and advice for boss rooms). Read it against the specs.

## 5. The whole thing

- [x] 5.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 5.2 Let the boss bot fight the main boss on Medium and Hard, 10 tries each with and without deflecting. Report lengths and lives lost. If the median gets more than a quarter shorter, ask the user about the damage.
- [x] 5.3 In a real browser, deflect rings of the main boss solo and in a group of two, up to the end of the fight. There are no console errors.
- [x] 5.4 The user play-tests deflecting rings, bombers and shots, and says whether it feels right.
