# Proposal

## Why

Cannon Speed sets how often cannons fire, so without a cannon it does nothing. The shop still sells it, and a player can spend 400 coins or more and notice no difference.

## What Changes

- **Cannon Speed can't be bought until at least one cannon is owned.** Pressing 6, or tapping or clicking the row, then changes nothing and costs nothing.
- **The row stays visible,** with "needs a cannon" in grey instead of its price, so players see what it takes. As soon as the first cannon is bought, the price appears.
- **The same in every shop:** solo, group, and the pause shop. In a group the cannons are shared, so the first one bought by anyone unlocks it for all.
- **Levels already bought are kept.** A save with Cannon Speed levels but no cannon loads as before. The levels work once a cannon is owned, and no coins are paid back.

**Out of scope:**

- Changing prices, levels or what Cannon Speed does.
- Hiding the row or moving other rows and keys.
- Locking any other upgrade.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shop`: Cannon Speed needs at least one owned cannon. Until now it could be bought before any.

## Impact

- **Rules:** `src/game/shop.ts` (`buyUpgrade`). It runs on the server for groups, so an old or modified page can't buy it either.
- **Screen:** the Cannon Speed row in `src/render/ui.ts`.
- **Tests:** the test that buys Cannon Speed without a cannon now expects the opposite.
- **Saves, network messages and dependencies:** no changes.
