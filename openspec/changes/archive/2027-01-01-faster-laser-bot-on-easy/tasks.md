# Tasks

## 1. The rule

- [x] 1.1 Add `botEvery` to the table and use it in `fireBot`. Test in `weapons.test.ts` that the bot fires every second on Easy and every 3 seconds on Medium and Hard, with the same damage, and that every other scenario of "Laser bot" still passes.
- [x] 1.2 Test "Slow connection" in `server/adventure.test.ts` with the fake network at 200 ms on Easy.
- [x] 1.3 Change the description and both places in `world/README.md` (the item, and the table of difficulties). Test the description's text, and see on a phone of 844 × 390 that it fits into the inventory.

## 2. The whole thing

- [x] 2.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 2.2 Let the boss bot fight on Easy with the laser bot, 10 tries each with the old and the new time. Report how long the wave boss, the charging beast and the main boss take.
- [x] 2.3 In a real browser, watch the bot fire on Easy and on Medium. Each shot can be seen on its own, and there are no console errors.
- [x] 2.4 The user play-tests it on Easy.
