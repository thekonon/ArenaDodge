# Tasks

## 1. Rules

- [x] 1.1 Add `isDroppable` to `carried.ts`, `drop` to `InputState`, and `dropFrom` to `items.ts`, called in `adventureTick`. Test every scenario of "Dropping items" and "Dropped buffs and powers" that needs no screen, and that Dash and each crafted item stay.
- [x] 1.2 Add the mark `by` for items and coins, and when it goes. Test "Dropped yourself" in both specs, also that going away by teleport counts, and that the next player in the slot of someone who left isn't affected.
- [x] 1.3 Drop coins. Test every scenario of "Dropping coins" but the slow connection.
- [x] 1.4 Test that in 1000 random drops, pick-ups, deaths and leavings by four players no item and no coin is lost or doubled (buffs of those who leave are gone, as before).

## 2. Groups

- [x] 2.1 Send, check and merge `drop` in `messages.ts` and `inputs.ts`. Test that wrong, too many and foreign entries are ignored, and that merged inputs keep every press in order.
- [x] 2.2 Test both scenarios of "Dropping reacts at once" and the slow connection of "Dropping coins" at 200 ms with `FakeNetwork`, and that exactly one of two teammates gets a dropped item.

## 3. Screen

- [x] 3.1 Show the Drop button and the coins in the inventory, and pass the clicks to the next tick while the inventory stays open. Test the lines and buttons for a group, solo, each kind that can't be dropped, and 0, 30 and 130 coins.
- [x] 3.2 In a real browser, look at the inventory on a desktop and a phone with 20 kinds of items, a long letter and both buttons: nothing is cut off or covered, and the buttons can be tapped.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 4.2 In a real browser with a group of two and 200 ms, drop a key, a buff, a boss weapon and coins, and let the teammate take them: both screens agree, the notices are right, and there are no console errors. Solo has no Drop button, and Survival plays as before.
- [x] 4.3 The user play-tests it with a teammate and says whether dropping is easy to find and use.
