# Proposal

## Why

Every wave is fought in the same open arena. Walls on some waves change the space: players have to move around them, use them as cover, and get chased around corners. That gives the run variety without new enemy types.

## What Changes

- **Wall waves:** waves 2, 5, 8, 11 and so on (every 3rd wave from wave 2) get randomly generated walls. They appear when the wave starts and disappear when the next wave starts, and each wall wave gets a fresh layout.
- **Layout:**
  - 4–6 straight segments, horizontal or vertical, 120–260 units long and 20 thick.
  - Kept at least 100 units from the arena edges and from each other, so every part of the arena stays reachable, even for the boss.
  - Never placed on or next to a player, enemy, shooter, boss or pickup.
- **Nothing passes through walls:**
  - **Movement:** players slide along walls they push into, and enemies, shooters and the boss can't enter them.
  - **Shots:** bullets (including piercing and cannon bullets), boss shots and shooter shots stop at a wall and disappear.
  - **Pickups:** they never appear inside a wall.
- **Enemies find a way around:** with a clear straight line to their target, enemies, shooters and the boss still move straight at it. Otherwise they follow the shortest way around the walls, so walls slow them down but never trap them.
- **Grenades** fly over walls and land at their target. A target inside a wall is moved out to the nearest open spot toward the thrower. The blast doesn't reach anything behind a wall.
- **Looks:** walls are drawn as pixel-art blocks from a new tile in the sprite sheet.
- **Groups:** walls are part of the shared game, so every member sees the same walls.

## Capabilities

### New Capabilities
- `arena-walls`: which waves have walls, how they are generated, what they block (movement, shots, pickups), enemies finding a way around them, grenades and walls, and how walls look.

### Modified Capabilities
- `enemy-waves`: "Enemies chase the player". Enemies go around walls instead of always moving straight.
- `shooter-enemies`: "Shooter movement". The same change for shooters.
- `boss-fights`: "Boss movement". The same change for the boss.
- `grenades`: in "Grenade blast" and "Blast against the boss", walls block the blast.

## Impact

- **Game logic** (`src/game`):
  - new `walls.ts`: generation, collision helpers, the line-of-sight test and the path field;
  - `types.ts`: `GameState.walls`;
  - `enemies.ts`: walls made at wave start, and wall-aware enemy movement;
  - `shooters.ts`, `boss.ts`: movement, and shots stopped by walls;
  - `player.ts`: sliding along walls;
  - `shooting.ts`: bullets stopped by walls;
  - `grenades.ts`: landing point and blocked blast;
  - `powerups.ts`: no pickups in walls;
  - `state.ts`: walls cleared at run start.
- **Rendering:** a `wall` tile in `scripts/generate-sprites.mjs` and the sheet. Walls are drawn as tiled sprites in `render.ts`.
- **Tests:** the fixed-seed replays in `coop.test.ts` reach waves 2–4. Walls on wave 2 change the random draws and the enemies' paths from wave 2 on, so `WAVES_1_2` and `RECORDED_RUN` must be re-recorded. Wave 1 must stay exactly as before.
- **Groups:** snapshots grow by the walls list, at most 6 small rectangles.
- **Out of scope:**
  - walls on other waves, or walls that stay longer;
  - walls that can be destroyed;
  - moving walls;
  - walls changing where enemies spawn (they still come from the edges);
  - auto-fire choosing targets by line of sight (it still aims at the nearest enemy, even behind a wall);
  - shooters waiting for a clear line before firing.
