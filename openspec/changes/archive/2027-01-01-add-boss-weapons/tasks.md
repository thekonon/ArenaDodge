# Tasks

## 1. The weapons as items

- [x] 1.1 Add the kinds `laser-bot`, `blast-wave` and `ring-cannon` with names and descriptions, and let them fall to the ground at death and on leaving. Test every scenario of "Weapons that exist once", and that the numbers of all present items are unchanged.
- [x] 1.2 Read the three kinds and `{blast}` in room files. Test every scenario of "Items in a room" and "Signs in a room file".
- [x] 1.3 Add their ids for gifts. Test every scenario of "Item ids" and "When an item can't be given".

## 2. What they do

- [x] 2.1 Add the laser bot in `src/adventure/weapons.ts`. Test every scenario of "Laser bot", also with two owners in one room and with a sleeping enemy.
- [x] 2.2 Add the blast wave with key 2. Test every scenario of "Blast wave", and that Survival's laser tests pass unchanged.
- [x] 2.3 Add pushing. Test every scenario of "Pushing enemies away", with the 1000 random pushes in all rooms, and with each kind of enemy.
- [x] 2.4 Add the ring cannon. Test every scenario of "Ring cannon".
- [x] 2.5 Leave coins for enemies defeated by the bot and the wave. Test every scenario of "Enemies leave coins", and that both count for a boss's power-ups.

## 3. Groups

- [x] 3.1 Send the new state and run it ahead in the browser. Test "Weapons in groups" in `server/adventure.test.ts` with the fake network at 200 ms: the ring starts at once, and a pushed chaser never jumps more than 30 units. Test that a group saved by today's server loads.

## 4. Screen and controls

- [x] 4.1 Add the three pictures and the flying bot in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 4.2 Draw the bot, its laser and the player's ring. See in the browser, on all four floors, that the ring can be told from a boss's ring and from a bomber's.
- [x] 4.3 Show when the blast wave is ready, and the Blast button on touch screens. Test the labels, and see on a phone of 844 × 390 that the button covers no other one, also with dynamite and a turret.

## 5. The world

- [x] 5.1 Rebuild the top of `world/crossroads.tmj` with three cells and the open portal, and change the signs there and in `world/start.tmj`. Test every scenario of "Weapon cells", "The way to the main boss" and "Crossroads", and replace the tests for the three doors in `theWorld.test.ts`. `npm run check:world` says that 19 rooms are fine.
- [x] 5.2 See in the browser, on a desktop and a phone, that all signs of both rooms can be read and that the weapons are visible through the closed doors.
- [x] 5.3 Describe the three kinds and `{blast}` in `world/README.md`, and change what it says about the keys. Follow the guide to put a weapon into a room, and see it in the game.

## 6. The whole thing

- [x] 6.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 6.2 Measure the four boss fights on Medium with the weapons a player would have by then, at least 10 tries each. None takes less than 30 seconds, except the laser boss as second or third one: 29.2 seconds in 1 of 39 tries, which the user accepted.
- [x] 6.3 In a real browser, play through solo and as a group of two: defeat each kingdom's boss, open its cell, use its weapon, die with one and let the teammate take it. There are no console errors.
- [x] 6.4 The user play-tests the three weapons and the crossroads, solo and in a group, and says whether their strength is right.
