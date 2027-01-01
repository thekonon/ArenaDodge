# Proposal

## Why

When nobody in an adventure is left alive, everything starts over from the beginning. Adventures are about to get longer, with a frozen world behind the main boss, and losing an hour of play to one bad fight isn't fun.

## What Changes

- **A checkpoint after every arena boss.** Defeating one is a checkpoint for the whole group. Nothing has to be done for it.
- **Continue instead of starting over.** On the "Adventure lost" screen the group can continue from the last boss they beat. Everyone is alive with 2 lives, at the place that boss's checkpoint leads to: the crossroads for all four bosses of today.
- **They keep what they had:** items, power-ups, weapons and coins, also those that lay at their bodies. Opened doors, defeated enemies and the map stay too. The boss they lost to has all its health back.
- **Limited by difficulty:** without limit on Easy, 3 times on Medium, once on Hard, for the whole group and per adventure.
- **Starting over** is still possible on the same screen, and the only choice before the first boss is beaten.
- **For people who draw rooms:** a teleport in an arena can be marked as the one whose destination is the checkpoint.

**Out of scope:**
- saving an adventure to go on another day, or after the page is closed or the last player has left the group
- checkpoints anywhere else, such as in shops or after fight rooms, and choosing between several
- changing what a heart or the `respawn` command does
- Survival

## Capabilities

### New Capabilities

- `adventure-checkpoints`: when there is a checkpoint, what continuing from it does, and how often it is possible.

### Modified Capabilities

- `adventure-enemies`: a lost adventure can be continued, not only started again.
- `adventure-difficulty`: the difficulties also differ in how often a group can continue.
- `adventure-rooms`: marking the teleport that leads to the checkpoint.

## Impact

- **Game rules:** a new file `src/adventure/checkpoints.ts`; `adventure.ts`, `items.ts`, `shop.ts`, `difficulty.ts`, `room.ts` and `world.ts` in `src/adventure/`; new fields in `src/game/types.ts`.
- **Group play:** updates carry how often the group has continued, and whose the things left at a body are. Server and browsers have to be from the same version, as with every change so far.
- **Screen:** the lost screen, its buttons, and a short message at a checkpoint.
- **World:** one property in each of the four arenas, and `world/README.md`.
- **Dependencies:** none added.
