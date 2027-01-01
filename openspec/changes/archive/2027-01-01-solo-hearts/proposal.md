# Proposal

## Why

Hearts lie in all three kingdoms and at the main boss, but for someone who plays alone they do nothing: with the last life the adventure is lost, even with a heart in the bag. A solo player who finds one should have something from it.

## What Changes

- When a solo player with a heart loses their last life, the heart is used up and they stand up again on the spot with 1 life, safe for 2 seconds. They keep everything they carry, and a boss fight simply goes on.
- This works by itself, once per heart, and as often as the player has hearts. Without a heart the adventure is lost as today.
- A message says for 3 seconds that a heart brought them back.
- The shops no longer show the heart to solo players. Until now they showed it with "Only in groups". The goods are numbered as they are shown, so "Restore lives" is key 4 when playing alone. In groups it stays key 5.
- The heart's description says what it does alone and in a group.

Solo adventures get easier on every difficulty: the world has 8 hearts, 2 in each kingdom and 2 at the main boss, one of which appears only when it is defeated. So each boss is likely to be met with a life in reserve.

**Out of scope:** groups, where hearts stay for teammates only, also for the last one alive or for someone alone in a group; selling hearts to solo players; a button to use a heart; healing with a heart while alive; showing the number of hearts outside the inventory; changing how many hearts there are or where; Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-enemies`: a heart brings a solo player back; when a solo adventure is lost.
- `adventure-shop`: the heart is offered in groups only, and isn't shown to solo players.

## Impact

- Rules: `src/adventure/lives.ts`, `src/adventure/shop.ts`, one new field of a member in `src/game/types.ts`, `members.ts` and `adventure.ts`.
- Screen: `src/ui/adventureShop.ts`, `src/render/adventureHud.ts`, `src/adventure/itemText.ts`.
- Guide: `world/README.md`. No room file changes, and nothing in what groups send.
