# Tasks

## 1. Rule

- [x] 1.1 In `src/game/shop.ts`, add a check for whether an upgrade still needs a cannon (Cannon Speed, below its last level, with no cannon owned) and refuse the purchase in `buyUpgrade`. `upgradeCost` keeps giving the plain price. In `src/game/shop.test.ts`, change the test that buys Cannon Speed without a cannon to expect that nothing changes, give the "too few coins" test a cannon so that it still tests the coins, and test the "Levels from an older save" and "Unlocked for the group" scenarios. All tests pass.

## 2. Screen

- [x] 2.1 In `src/render/ui.ts`, show "needs a cannon" in the dim colour instead of the price while that check holds. In `src/render/shopLayout.test.ts`, test that a tap on the row buys nothing without a cannon and buys a level with one.
- [x] 2.2 Take screenshots of the shop without and with a cannon, on desktop (1100 × 760) and phone landscape (844 × 390): the text fits, doesn't touch the effect column, and the other rows look as before.

## 3. Checks

- [x] 3.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass.
- [x] 3.2 Play-test: with no cannon, press 6 in the shop and check that no coins are spent; then buy a cannon and Cannon Speed.
