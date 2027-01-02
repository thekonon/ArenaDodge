# Proposal

## Why

Players already keep their things when they die, but only if they can continue, and at their first boss they can't: there is no checkpoint before a boss is defeated. So a player who plays alone and dies there has to start the whole adventure over with an empty bag. The same happens on Medium after 3 continues and on Hard after one. Players also can't get rid of most of what they carry, and alone they can't drop anything at all.

## What Changes

- **Dying never costs the inventory.** From the lost screen a group can always continue with everything they had: items, coins, level, gear and weapons. Only "Start over" empties the bags.
- **At a boss, players continue right before it:** in the room before its arena, for every arena boss and not only the first. The boss has full health again.
- **Before the first boss or checkpoint** players continue at the start point, and the world stays as it was.
- **No limit on continues** on Medium and Hard any more.
- **Any item can be dropped,** also by players who play alone, and also weapons, gear, crafted items, letters and Dash. Materials, gems, the first weapon and levels aren't items of a player's own, so they can't.
- Adventures saved before this change can still be continued.

**Out of scope:** hearts, which still fall to the ground when a player in a group dies; what players leave behind when they leave a group; lives after continuing, which stay at 2 (a Warrior's at 4); used potions and dynamite; dropping coins alone; what "Start over" does; the strength of bosses; Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `adventure-checkpoints`: where players continue, without a limit, and the lost screen
- `adventure-difficulty`: difficulties no longer differ in continues
- `adventure-enemies`: what a lost group can do
- `adventure-save`: lost adventures stay saved, and older saves stay usable
- `adventure-kingdoms`: the example of going back to a boss
- `adventure-items`: what can be dropped, by whom, and what happens to it
- `adventure-classes`, `adventure-gear`, `adventure-class-armour`, `adventure-crafting`: weapons, gear and crafted items can be dropped

## Impact

- **Rules:** `checkpoints.ts`, `difficulty.ts`, `adventure.ts`, `items.ts`, `carried.ts`, `gear.ts`, `crafting.ts`, `save.ts` in `src/adventure/`, and two new fields in `src/game/types.ts`.
- **Screen:** the lost screen's line in `adventureHud.ts`, `inventory.ts` (Drop button alone and for what is worn or held), `itemText.ts`, `world/README.md`.
- **Server:** `server/app.ts` (when a group's save is removed).
- No change to the rooms, and no new dependencies. Groups need the server to be restarted with the new version.
