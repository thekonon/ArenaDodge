# Tasks

## 1. Room files

- [x] 1.1 Read `wave` on enemies, the class `shop` and the item kind `heavy-rounds`. Test every scenario of "Waves in a room file", "Shops in a room file", "Heavy rounds in a room file", "Objects in a room" and "Items in a room".
- [x] 1.2 Extend the check: shops have to be reached, and a fight room can be left only when all its enemies can be reached. Test the scenarios on reaching, and that 30 large rooms are still checked within a few seconds.

## 2. Fight rooms

- [x] 2.1 Rename `Teleport.arena` to `closedBy`, and close the teleports of fight rooms until they are won. Test every scenario of "Fight rooms"; all tests of arenas still pass.
- [x] 2.2 Bring the waves in `src/adventure/fights.ts`. Test every scenario of "Waves of a fight", "A fight starts over" and "Cleared door in a fight room".

## 3. Coins and shop

- [x] 3.1 Leave coins where bullets defeat enemies, and let players take them. Test every scenario of "Enemies leave coins", "Taking coins" and "Coins belong to the adventure", also that every pile of a boss can be reached in 1000 random cases.
- [x] 3.2 Buy in `src/adventure/shop.ts`, and remove only one item when several have the same number. Test every scenario of "What a shop sells", "When something can't be bought" and "Keeping what was bought".
- [x] 3.3 Add heavy rounds to the damage of bullets. Test every scenario of "Heavy rounds", with and without Survival's Piercing.

## 4. Groups

- [x] 4.1 Send coins, fights and purchases, and leave to the server what only it decides. Test "Buying reacts at once in groups" in `server/adventure.test.ts` with the fake network at 200 ms, and that nobody is taken out of a fight room and put back.
- [x] 4.2 Measure an update's size and a tick's time with a full arena, 100 piles of coins and four players. A tick on the server takes less than 5 ms on average.

## 5. Screen

- [x] 5.1 Add sprites for coins, the shop and heavy rounds in `scripts/generate-sprites.mjs`, with their names, descriptions and messages. The sprite tests pass, no old sprite changes, and a second run of the script changes nothing.
- [x] 5.2 Build the shop window with E and the touch button, and pass purchases on in solo and in groups. Test every scenario of "Visiting a shop", and buy each good in a browser by click, key and tap.
- [x] 5.3 Show your coins, the progress of a fight, and why a teleport is closed. Test the texts, and check with screenshots on a desktop and a phone-sized screen that nothing is covered.

## 6. World, balance and guide

- [x] 6.1 Build the new world: guard room, barracks, crossroads and gatehouse, more enemies in the other rooms, two shops, heavy rounds, new letters. `npm run check:world` says that 9 rooms are fine. Test "The way to the bosses" and "Enough coins", and that a player can win every wave.
- [x] 6.2 Let a bot play the way from the start to the arenas solo with 2 lives, and then both bosses in either order, with about 30% and 50% hits. Report how often it gets there, its coins and purchases, and the length of the boss fights. Make waves smaller if it gets there in less than half of its tries at 50%.
- [x] 6.3 Explain fight rooms, coins, shops and heavy rounds in `world/README.md`. Follow it to build a room with two waves and a shop, and play both in the game.

## 7. The whole thing

- [x] 7.1 Run the type check, all tests, both builds and the CRLF check. Everything passes.
- [x] 7.2 Play the sample world to the end in a real browser, solo and as a group of two, with purchases in both shops. There are no console errors, and Survival's shop, coins and waves work as before.
- [x] 7.3 The user play-tests it solo and in a group, and says whether the way to the bosses is too hard, the prices fit, and the second boss is too short.
