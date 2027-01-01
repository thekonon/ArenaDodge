# Proposal

## Why

Lost lives are hard to get back. In Adventure only bosses and the power-ups in their arenas give lives, so a player who leaves an arena with 2 of 7 lives stays weak, while their coins pile up with little to buy. In Survival a player has to wait for kills or waves, whatever is in the wallet.

## What Changes

- The shops of an adventure sell a fifth good, "Restore lives" (key 5, a click or a tap): it gives the buyer back every life they have lost, for 100 coins per missing life. With 2 of 7 lives it costs 500 coins and leaves the player with 7.
- So that "missing" has a meaning there, each player of an adventure gets a full number of lives: 2 at the start, and 1 more with every extra life they receive. The lives on the screen show what is missing.
- Survival's pause shop sells the same on key 0, for 1,000 coins per missing life from the wallet, up to the maximum that Extra Life gives.
- One purchase always restores everything that is missing. With too few coins for that, nothing is sold.
- A group's pause shop shows Revive and Restore lives under one label, "Lives", which replaces "Team".

**Out of scope:** restoring only some of the missing lives, restoring a teammate's lives, repairing turrets and built walls, going above the full number, the shop after a run (every run starts with full lives anyway), lives that come back by themselves, and changes to other prices or to the coins that enemies leave.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-enemies`: each player has a full number of lives, which extra lives raise and the screen shows.
- `adventure-shop`: the fifth good, its price, and when it can't be bought.
- `player-lives`: restoring lives in Survival's pause shop.
- `shop`: the new row and the label "Lives" in the pause shop.
- `pause-shop`: key 0.
- `touch-controls`: the new row can be tapped.

## Impact

- **Rules:** `src/game/types.ts` and `members.ts` (one new number per player, one new key in the input), `src/adventure/lives.ts`, `items.ts`, `gifts.ts`, `adventure.ts` and `shop.ts`, `src/game/shop.ts` and `step.ts`.
- **Input and network:** `src/input/keyboard.ts`, `src/net/inputs.ts`, `src/net/messages.ts`, `src/main.ts`.
- **Screen:** `src/ui/adventureShop.ts`, `src/render/shopLayout.ts`, `ui.ts`, `adventureHud.ts` and `pickupNotices.ts`.
- **Text:** the price table in `world/README.md`.
- No new dependencies, and nothing changes in saved files. Pages and server have to be of the same version, as before.
