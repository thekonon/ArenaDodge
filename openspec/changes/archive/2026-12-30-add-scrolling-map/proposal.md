# Proposal

## Why

The whole game is one screen-sized arena, so every run looks the same and there is nowhere to go. A map bigger than the screen, with a camera that follows the player, adds exploring, rooms and corridors, and enemies that come round corners. It is also the base for more map types later. This change brings in the idea of a map and ships the first one.

## What Changes

- **Maps:** a run is played on a *map*: its size, its fixed walls, where players start, and a few rules (whether random wave walls appear, how enemies and pickups are placed). "The arena" now means the current map.
- **First map, "Divide",** replaces today's arena for every run:
  - **Size:** 3 × 3 screens, 2880 × 1920 units.
  - **Walls:** two fixed walls, as in the sketch:
    - a long horizontal wall across the middle, from the left edge to about two-thirds of the width;
    - a vertical wall meeting its end in a T, from above it down to near the bottom.
  - **Start:** players start in the lower-left room. The way out is the gap under the vertical wall, then round and up the right side into the top half.
  - **Bounds:** the map's edges hold everything in, as the arena edges do today.
  - **Wave walls:** off on this map.
- **Camera:**
  - each player sees one screen (960 × 640 units, drawn exactly as today), centred on their character and stopping at the map's edges;
  - in a group every player has their own camera;
  - a player who is out, or watching, follows a teammate still in the run.
- **Aiming:** the mouse, a touch tap, auto-fire and grenade throws all work in map positions: the cursor aims at the map point under it. Auto-fire picks the nearest target *on that player's screen* only.
- **Enemies, shooters and the boss** appear just off-screen: outside every player's view, but within 300 units of a player's view, inside the map, clear of walls and at least 200 units from every player.
- **Pickups** appear on a player's screen, at least 150 units from every player and clear of walls, so they can be reached before they expire.
- **On screen:**
  - the floor, walls, characters and effects scroll with the camera, and the border runs along the map's edges;
  - the HUD stays put;
  - name tags follow their players;
  - a small arrow at the screen edge points to each teammate and to the boss when they are off-screen.
- **Unchanged:** wave sizes, speeds, weapons, power-ups, the shop and accounts. Enemies already find their way around walls, which now matters all the time.

### Out of scope

- A map picker, or more than one playable map (the structure allows it later).
- Minimap, zooming, or a camera that leads ahead or eases behind.
- Random or procedurally generated maps.
- Changing wave difficulty for the bigger space (to be tuned after play-testing).

## Capabilities

### New Capabilities
- `game-maps`: what a map is, the Divide map's layout and rules, the per-player camera, where enemies and pickups are placed on a map, and the off-screen arrows.

### Modified Capabilities
- `player-movement`: the character stays inside the *map* (not a fixed 960 × 640 arena) and starts at the map's start point.
- `enemy-waves`: enemies spawn just off-screen on maps that use it, instead of at a random edge point.
- `shooter-enemies`: shooters spawn like other enemies (same change).
- `boss-fights`: the boss spawns like other enemies (same change).
- `power-ups`: a pickup appears on a player's screen on maps that use it.
- `arena-walls`: random wave walls appear only on maps that have them; Divide does not.
- `graphics`: the cursor maps to the map point under it (camera included); the floor covers the whole map and scrolls.
- `co-op-play`: players start spread around the map's start point; each has their own camera.
- `game-session`: a run starts with the character at the map's start point.
- `touch-controls`: auto-fire targets only what is on that player's screen.

## Impact

- **Game code** (`src/game`):
  - a new `maps.ts` (map definitions, `mapOf(state)`, `cameraFor`);
  - `GameState.mapId`;
  - every use of `ARENA_WIDTH`/`ARENA_HEIGHT` in the simulation moves to the map's size: `player.ts`, `enemies.ts` (spawns), `powerups.ts`, `grenades.ts`, `shooting.ts`, `boss.ts`, `shooters.ts`, `walls.ts` (path grid sized per map) and `members.ts` (start positions);
  - `state.ts`: map walls are loaded at run start, and wave walls only where allowed.
- **Screen code:** `ARENA_WIDTH`/`ARENA_HEIGHT` become the *screen* size (`SCREEN_WIDTH`/`SCREEN_HEIGHT`) in:
  - `render.ts`: a world container offset by the camera;
  - `ui.ts`: name tags offset by the camera, and the off-screen arrows;
  - `mouse.ts` and `main.ts`: screen positions are turned into map positions during a run;
  - `messages.ts`: the aim clamp covers the largest map;
  - the touch buttons, the lobby and the account panel (font sizing only).
- **Tests:**
  - the old 960 × 640 arena stays as an internal `classic` map (edge spawns, wave walls on) used by the test helpers, so the existing rule tests keep their meaning. Players never see it;
  - the recorded replays, which use the real default map, are re-recorded;
  - new tests cover Divide, the camera, spawns and pickups.
- **Performance:** the path grid grows from 48 × 32 to 144 × 96 cells, and Divide always has walls. The path field is keyed on the players' grid cells rather than exact positions, so it is rebuilt only when a player changes cell. To be measured with 4 players.
- No new dependencies.
