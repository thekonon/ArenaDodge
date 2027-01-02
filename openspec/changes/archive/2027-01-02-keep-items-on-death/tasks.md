# Tasks

## 1. Rules

- [x] 1.1 At death only hearts are put on the ground, marked as the dead player's; everything else and the coins stay with them. Verify: a test with one of every kind of item and coins, in a group of two: only the hearts lie there, a teammate on the body gets only those, and the rest is there after being brought back, respawned and continuing
- [x] 1.2 The key of a dead teammate opens doors, and there is no "needs a key" hint then. Verify: tests for dead, living and absent teammates; a browser 200 ms from the server shows the door open without taking it back
- [x] 1.3 Leaving, giving up a place and adventures saved before work as they did. Verify: tests for a dead player who leaves with a key and returns, and for a saved adventure with things lying at a body
- [x] 1.4 Tests that expect things at a body follow the new rule; the one with 1000 random drops and deaths still finds nothing lost or doubled. Verify: all adventure tests

## 2. What players see

- [x] 2.1 The dead player's line says that they keep their things, and the heart's description that it lies at the body of whoever dies. Verify: message tests; the line fits on a phone of 844 × 390

## 3. Whole

- [x] 3.1 A group of two in the browser: Ben dies with a key, coins, a boss weapon and a heart; Ana opens the key's door, takes the heart and brings him back. Verify: seen on both pages
- [x] 3.2 All tests, type check, both builds, `npm run check:world`, `openspec validate --strict`
- [x] 3.3 Play-test by the user: die in a group with items and a heart, and be brought back
