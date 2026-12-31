# Proposal

## Why

An adventure starts in the middle of a fight, without a word about the controls or the goal, and there is only one way through the world. It should first show new players how to play, and then let them choose between three kingdoms on the way to a main boss.

## What Changes

- **New starting area**, as in the user's drawing: signs on the floor explain the keys, the goal and how teleports work. One teleport leads to an optional combat guide, one to the crossroads.
- **Combat guide:** a practice room with chasers and shooters. Hits there cost no life, and its enemies come back for the next visitor.
- **Crossroads:** a shop, three portals to the kingdoms, and the portal to the main boss behind three locked doors.
- **Three kingdoms**, in any order, each with 4 levels, a boss arena, its own colours and one new enemy:

  | Kingdom | New enemy | Boss |
  |---|---|---|
  | Laser kingdom | **Sentry:** stands still, fires a short marked laser | Laser boss, as today |
  | Blast kingdom | **Bomber:** runs up and explodes in a small ring | Wave boss, as today |
  | Grasslands | **Runner:** fast, in packs | **Charging beast** (new): marks a line, charges along it, and is stunned at the wall |

- **Main boss** (new): has all three attacks. Each kingdom's boss leaves one of the three keys to it. When it falls, the exit appears in its arena.
- **Bosses keep up with the players:** each kingdom boss has more health for every one defeated before it, 4 times for the second and 7 times for the third. Otherwise the third one would be over in about 10 seconds.
- **For people who draw rooms:** signs, colour themes, practice rooms, the new enemies and bosses, an exit in an arena, and up to 400 enemies instead of 150, of which 150 may be there from the start.
- **BREAKING:** the 9 rooms of today's world are replaced by 19 new ones. Their best parts are used again. Rooms that people have made themselves keep working.

**Out of scope:**
- changes to Survival
- saving the progress of an adventure, or checkpoints
- changes to the attacks of the laser and wave boss, to prices, and to what shops sell
- enemies or kingdoms that get harder with each kingdom done (only the bosses do)
- more enemies or health for bigger groups
- a story, characters to talk to, or a shopkeeper who does more than stand at the shop
- a guide that waits until the player has pressed each key
- new power-ups, items, sounds or music

## Capabilities

### New Capabilities

- `adventure-kingdoms`: the world that comes with the game: starting area, combat guide, crossroads, the three kingdoms, and how the main boss is unlocked.

### Modified Capabilities

- `adventure-bosses`: the charging beast and the main boss, bosses that grow with each one defeated, and power-ups that fit their health.
- `adventure-enemies`: sentries, bombers and runners, and practice rooms.
- `adventure-mode`: signs on the floor, the colours of a room, and an exit that appears after a fight.
- `adventure-rooms`: signs, themes, practice rooms, new enemies and limits in room files, an exit in an arena, and the new sample world.
- `adventure-shop`: the coins that the new enemies leave, and none in practice rooms.

## Impact

- **Game rules:** `src/adventure/`, with new files for the new enemies, the charging beast and the main boss. New fields in `src/game/types.ts`.
- **Group play:** updates carry the new enemies and attacks. Server and browsers have to be from the same version, as with every change so far.
- **Screen:** `src/render/` draws signs, themes and the new attacks. New sprites come from `scripts/generate-sprites.mjs`.
- **World:** 19 room files in `world/` instead of 9, and `world/README.md`.
- **Dependencies:** none added.
