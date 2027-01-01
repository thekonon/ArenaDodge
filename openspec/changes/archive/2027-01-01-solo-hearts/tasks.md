# Tasks

## 1. Rules

- [x] 1.1 Bring a solo player with a heart back in `hurtPlayers`, with `savedTick`. Test every scenario of "A heart when playing alone" in `enemies.test.ts`, each way to die (touch, shot, laser strip, blast ring), a shield that takes the hit first, a practice room that uses no heart, and that nothing lies on the ground afterwards. Replace the test "lost ... even with a heart".
- [x] 1.2 Test that groups are unchanged: the last one alive and someone alone in a group lose with a heart, and all tests of "Bringing back a dead teammate" pass unchanged.
- [x] 1.3 Add `goodsFor(mode)` and use it in `buyFrom`; remove `'groups only'`. Test that key 4 restores lives alone, key 5 does nothing alone, and keys 4 and 5 in a group buy the same as before.

## 2. Screen

- [x] 2.1 Show the goods of the mode in the shop window, with matching numbers and icons. Test the rows for both modes in `inventory.test.ts`. See in the browser, on a desktop and a phone of 844 × 390, four goods alone and five in a group, also after switching from solo to a group without reloading, and that a click buys what its row says.
- [x] 2.2 Show the message for 3 seconds. Test it in `adventureHud.test.ts`, and see it in the browser.
- [x] 2.3 Change the heart's description. Test that it speaks of both cases, and see in the inventory that it fits.
- [x] 2.4 Change the three places about hearts in `world/README.md` (kinds, advice for enemies, shop prices). Read them against the specs.

## 3. The whole thing

- [x] 3.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 3.2 In a real browser, lose the last life alone with 2 hearts in an arena: twice the fight goes on, the third time the adventure is lost, and starting again gives a fresh one. In a group of two, a heart works as before. There are no console errors.
- [x] 3.3 The user play-tests it alone and looks at the shop.
