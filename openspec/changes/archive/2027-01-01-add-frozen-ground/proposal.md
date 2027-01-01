# Proposal

## Why

Every floor in the adventure is the same: you walk on it, and it does nothing. The frozen kingdom (`add-frozen-kingdom`) needs ground that changes how players move. Sliding is the riskiest part of it, above all on a slow connection, so the ground comes first, where it can be tried without danger.

## What Changes

- **Deep snow:** players walk 40% slower in it.
- **Sliding ice:** players pick up speed and turn slowly, and glide on for a moment after they let go.
- **Breaking ice:** a plate that a player steps on cracks. A second later, once nobody stands on it any more, it is a hole for 5 seconds and blocks the way like a wall. Then it freezes over again. Nobody falls in, and nobody can be shut in for good.
- **Only players feel the ground.** Enemies and shots cross all three as if they weren't there.
- **Ice Trial:** a practice room behind the combat guide, where all three can be tried without losing a life.
- **Frost colours:** a fourth theme for rooms.
- **For people who draw rooms:** a new class `ground` with three kinds.

This change needs nothing from `add-checkpoints`, but its texts build on it. Apply that one first.

**Out of scope:**
- the frozen kingdom, its enemies, power-ups and boss: the next two changes
- ground that hurts, pushes or moves on its own
- enemies or bosses that slide or get slower
- snow or ice in the rooms of today's three kingdoms, and in Survival
- falling into a hole

## Capabilities

### New Capabilities

- `adventure-ground`: what deep snow, sliding ice and breaking ice do to players, how they look, and how they work in groups.

### Modified Capabilities

- `adventure-mode`: walking speed depends on the ground, and the colours of the frost theme.
- `adventure-rooms`: ground in room files, the theme `frost`, and 20 rooms in the sample world.
- `adventure-kingdoms`: the Ice Trial behind the combat guide.
- `adventure-weapons`: enemies are pushed the same in every room, however many there are.

## Impact

- **Game rules:** a new file `src/adventure/ground.ts`; `movePlayer` in `src/game/player.ts` asks it in an adventure; `room.ts` and `world.ts`; new fields in `src/game/types.ts`.
- **Group play:** updates carry each player's gliding speed and the cracked plates. Server and browsers have to be from the same version.
- **Screen:** ground, cracks and holes in the room and on the map, and the frost theme. New sprites from `scripts/generate-sprites.mjs`.
- **World:** a new room `ice-trial`, a teleport in `training`, and `world/README.md`.
- **Dependencies:** none added.
