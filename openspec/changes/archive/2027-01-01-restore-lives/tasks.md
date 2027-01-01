## 1. Full number of lives in an adventure

- [x] 1.1 Add `fullLives` to the member and `gainExtraLife` in `src/adventure/lives.ts`; use it for bosses, power-ups and gifts, and reset it in `placeAtStart`. Test every scenario of "Full number of lives" but the two about the screen, for all three ways to get a life, also for a player who leaves the group and joins again.
- [x] 1.2 Show missing lives in `heartsOf`. Test 2 of 2, 2 of 4, 6 of 6, 2 of 7 and 7 of 7. Screenshots at a desktop and a phone size with 2 of 6 and 2 of 7 lives show that nothing is covered.

## 2. Restoring in an adventure's shop

- [x] 2.1 Add the fifth good to `src/adventure/shop.ts`, with its price, refusal and effect. Test every scenario of "Restoring lives in a shop" that needs no network, "No life missing", and that the other four goods cost and do the same as before.
- [x] 2.2 Let key 5 and the button buy it: `BuyKey`, `shopRows`, and the purchases in `src/main.ts`. Test the row's words for missing, none missing and too few coins, and that key 5 does nothing in an adventure with the shop closed.
- [x] 2.3 Say "All lives restored" in `pickupNotices.ts`. Test it, and that a boss, a power-up and a gift still show their own messages, also when one comes right after a purchase.
- [x] 2.4 Test buying in a group in `server/adventure.test.ts` with the fake network at 200 ms: lives and coins change at once and stay, "Pressed twice" pays once, and a request from a room without a shop restores nothing.
- [x] 2.5 Add it to the price table and the text of "Coins and shops" in `world/README.md`, and check every number there against `GOODS`.

## 3. Restoring in Survival's pause shop

- [x] 3.1 Add the input flag `buy0` with key 0 (also on the number pad). Test keyboard, the message check and that one press in a group counts once, as for `buy9`.
- [x] 3.2 Add `RESTORE_PRICE`, `restoreCost` and `buyRestore`, and call it in `stepMemberShop`. Test every scenario of "Restoring lives in the pause shop", that kill and wave counts stay, and that two members pressing 0 at once with coins for one of them pay once.
- [x] 3.3 Show row 0 and the label "Lives", and move a group's pause shop up. Test every scenario of "Restore lives row", "Shop rows in groups", "Revive row" and "Restoring lives with a tap", and that no two tap areas overlap in the pause shop in solo and in a group.
- [x] 3.4 Look at the pause shop in a browser, solo and in a group of four with long names, at a desktop and a phone size. Screenshots show that nothing overlaps or is cut off, and the shop after a run looks as before.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 4.2 In a real browser with the normal server, as a group of two: lose lives and restore them in an adventure's shop with the key and with a click, then the same in Survival's pause shop. The teammate's lives stay as they are, and there are no console errors.
- [x] 4.3 Make the shop window fit, as found in the play-test: wider, lower rows, and rows that scroll when there is no room. In a browser at a desktop and a phone size, with every good refused and the group's note shown, the window is inside the screen; made too small on purpose, the rows scroll with the wheel and a finger.
- [x] 4.4 The user play-tests both modes and says whether 100 and 1,000 coins per life feel right.
