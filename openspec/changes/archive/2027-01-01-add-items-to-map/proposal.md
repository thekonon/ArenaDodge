# Proposal

## Why

Players walk past items they can't use yet or leave some for a teammate, and later don't remember where those were. The map shows shops and teleports, but not what still lies on the ground.

## What Changes

- The adventure's map (M) shows every item that lies in an explored part of a room, with the same small picture as on the ground.
- Pointing at a picture with the mouse, or tapping it on a touch screen, shows the item's name, such as "Blast key".
- The map is always up to date: an item that someone takes is gone from it, and one that is left behind, comes back or is dropped by a boss appears.
- Items in parts nobody has seen stay hidden, and so do those that a boss guards until it is defeated.

**Out of scope:** coins (decided against, so that the map stays calm), enemies, turrets that are standing and burning dynamite, what players carry, descriptions of items on the map, a list, search or filter of items, own markers, and a map for Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-map`: items in explored parts are on the map, and their names can be shown.

## Impact

- **Screen:** `src/render/mapView.ts` (what is on the map), `src/ui/worldMap.ts` (pictures, pointing and tapping), and the help line of the map in `src/render/prompts.ts`.
- No change to the rules, the server, messages, saved files, room files or dependencies.
