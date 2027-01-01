# Proposal

## Why

The portal at the crossroads leads straight to the main boss, so there is no build-up to the first big fight, and nothing in the adventure asks for more than shooting and dodging. Large rooms with puzzles, and a craftsman who turns what they hide into lasting upgrades, give players a reason to explore before they face him.

## What Changes

- **The Old Fortress:** 6 levels between the crossroads and the Throne Room, each 2880 × 1920 (more than twice the area of today's kingdom levels), with 24 to 44 enemies. Levels 2 and 5 are fight rooms. They use the enemies of the three kingdoms, mixed.
- **BREAKING: the portal to the main boss leads into the fortress.** It still works from the start, but players now go through the 6 levels first.
- **Four kinds of puzzles** that lock loot, never the way on:
  - **Floor plates,** stepped on in the right order
  - **Targets,** all shot within a few seconds
  - **Blocks,** pushed onto marked spots
  - **Levers,** each opening some gates and closing others
- **Materials:** 8 vaults with 16 pieces of steel, crystal and feathers. Whoever picks one up, everyone in the group has it.
- **The Workshop,** a safe room before the Throne Room with a shop and the craftsman. Each player can make 6 items that last until the adventure ends: two for damage, two for speed, two for defence. All 16 pieces are enough for all six.
- **Two new checkpoints:** on reaching level 4, and on reaching the Workshop. They count even though no boss is defeated there.
- **More enemies in a world:** up to 700, and no longer only 150 waiting at the start. An arena's boss counts only the enemies in rooms where players are when it brings new ones.
- **For people who draw rooms:** all puzzles, materials, the craftsman, checkpoints outside of arenas and the theme `fort`, with a guide and checks.

**Out of scope:**
- new kinds of enemies or a boss of the fortress
- changes to the main boss and the Frost King, also if crafted items make them easier
- crafting anywhere else, taking crafted items apart, trading materials, or paying with coins
- puzzles that change from one adventure to the next
- keeping crafted items beyond an adventure
- Survival

## Capabilities

### New Capabilities

- `adventure-puzzles`: plates, targets, blocks, levers, and the doors and gates they open.
- `adventure-crafting`: materials, the craftsman, and the six items.

### Modified Capabilities

- `adventure-kingdoms`: the fortress and the Workshop on the way to the main boss.
- `adventure-checkpoints`: checkpoints that are reached by arriving, and what the lost screen says about them.
- `adventure-rooms`: puzzles, materials, craftsman, checkpoints and theme in room files; more enemies; 32 rooms in the sample world.
- `adventure-bosses`: which enemies count when a boss brings new ones.
- `adventure-mode`: the colours of the fortress.
- `item-gifts`: crafted items and materials can be given.

## Impact

- **Game rules:** new files `src/adventure/puzzles.ts`, `blocks.ts` and `crafting.ts`; changes in `room.ts`, `world.ts`, `items.ts`, `carried.ts`, `checkpoints.ts`, `lives.ts`, `arena.ts`, `gifts.ts`, `ground.ts` and `src/game/shooting.ts`.
- **Group play:** updates carry puzzles and blocks, and waiting enemies in a shorter form. Server and browsers have to be from the same version.
- **Screen:** sprites for puzzles, materials, the craftsman and the crafted items; a crafting window; a Craft button on phones.
- **World:** 7 new rooms, `crossroads` and `throne` connected to them, `world/README.md`.
- **Length:** an adventure takes longer by about the time of 6 levels, which is measured.
- **Dependencies:** none added.
