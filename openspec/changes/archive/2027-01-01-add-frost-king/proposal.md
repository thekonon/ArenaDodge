# Proposal

## Why

The frozen kingdom ends in its fourth room, and the adventure still ends at the main boss before it. It needs a king of its own, and the exit behind him, so that the frozen world is part of every adventure.

## What Changes

- **Ice Throne:** a fifth frozen room, the arena of the Frost King.
- **Frost King**, a new boss with two attacks in turn:
  - **Ice walls:** he raises four walls in the arena. They stop shots and players, his too. After a few seconds they shatter into flying shards, and are marked before they do.
  - **Blizzard:** several rounds of marked circles over the arena, always with a way out. They leave deep snow.
- **At half his health** he takes up a shield like an ice guard's, and the floor around him turns into breaking ice. Ice guards and frost mages come to help him.
- **Harder on Medium and Hard,** in the ways of the other bosses: more health, more and faster attacks, a crowd, fewer power-ups.
- **BREAKING: the exit moves** from the Throne Room to the Ice Throne. Every adventure now goes through the frozen kingdom; defeating the main boss no longer ends it.
- **For people who draw rooms:** the boss as a kind of enemy, and ground that appears at half a boss's health.

Needs `add-frozen-kingdom`.

**Out of scope:**
- changes to the main boss and the three kingdom bosses
- a reward that lasts beyond the adventure, or a second, harder round
- ending the adventure at the main boss as a choice
- new power-ups, and more enemies or health for bigger groups
- Survival

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-bosses`: the Frost King, his attacks, his shield, and what differs on Medium and Hard.
- `adventure-kingdoms`: his arena, and the end of the adventure behind him.
- `adventure-difficulty`: he has more health on Medium and Hard, like the main boss.
- `adventure-ground`: ground that appears during a fight.
- `item-gifts`: everything at once is 7 lives with a fifth arena boss.
- `adventure-rooms`: the boss and such ground in room files, and 25 rooms in the sample world.

## Impact

- **Game rules:** a new file `src/adventure/frostKing.ts`; `arena.ts`, `enemies.ts`, `difficulty.ts`, `ground.ts`, `room.ts` and `world.ts`.
- **Group play:** updates carry his walls. Server and browsers have to be from the same version.
- **Screen:** sprites and effects for him, his walls and shards.
- **World:** a new room `ice-arena`, a teleport in `ice-4`, the exit, signs in `start`, `crossroads` and `throne`, and `world/README.md`.
- **Dependencies:** none added.
