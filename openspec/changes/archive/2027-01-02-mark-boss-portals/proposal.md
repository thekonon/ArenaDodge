# Proposal

## Why

Nobody gets out of an arena until its boss is defeated, but the way in looks like any other: a blue teleport at the end of a level, or a violet portal in the yard. Players walk into a boss fight without meaning to, with few lives and no potions.

## What Changes

- Every teleport and portal that leads to an arena whose boss isn't defeated yet is **orange** instead of blue or violet, with a **warning sign** in its middle: a yellow triangle with an exclamation mark.
- The six portals in the yard have the sign also while they are closed, in a dim orange.
- Once the boss is defeated, they look like all others again, as nothing waits there any more.
- The map shows them in orange with a "!".

Assumed, as the request doesn't name them: "boss portals" are all ways into the six arenas, also the teleports that players reach on foot, and the mark goes away with the boss.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-mode`: how ways to an undefeated boss look
- `adventure-map`: how the map shows them

## Out of scope

- How teleports and portals work: when they open, where they lead, and that stepping on one is enough. Nothing asks before a fight.
- Teleports inside an arena or fight room that are closed during the fight: they stay red and barred.
- The plain boss in Old Orchard, whose room can be left at any time.
- Texts on floors and letters. Changing a room file would end all saved adventures.
- Survival.

## Impact

- `src/adventure/arena.ts` (which ways lead to a boss), `src/render/render.ts` (drawing), `src/render/mapView.ts` and `src/ui/worldMap.ts` (map).
- Only the browser's picture changes: no messages, rules, room files or saves.
