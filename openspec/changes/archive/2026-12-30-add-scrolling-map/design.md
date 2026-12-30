# Design

## Context

Today the arena is a constant: `ARENA_WIDTH = 960`, `ARENA_HEIGHT = 640` (in `constants.ts`). It is used about 80 times outside tests, in three different senses:

- **simulation bounds:** player clamp, bullet and shot removal, grenade clamp, pickup and enemy spawn areas, wave-wall generation, and the path grid (`COLS`/`ROWS` in `walls.ts`);
- **the screen:** HUD layout in `ui.ts`, the laser flash rect in `render.ts`, and font sizing of the DOM buttons (`canvas.clientWidth / ARENA_WIDTH`);
- **cursor mapping:** `mouse.ts`, `toArena` in `main.ts`, and the aim clamp in `sanitizeInput`.

Positions are in arena units. The renderer draws a 480 × 320 pixel canvas at 2 units per pixel (`UNITS_PER_PIXEL`). The UI canvas (`ui.ts`) draws text in units over it, including name tags at player positions.

Other relevant facts:
- Walls live in `state.walls`. Every system already respects them: movement, shots, grenades, pickups, the path field and drawing.
- The tests rely heavily on the arena centre (480, 320): 78 places in `*.test.ts`.
- `createInitialState(seed, progress, mode)` builds every state, and the test helpers (`playingState`, `groupState`, `groupPlayingState`) wrap it.

## Goals / Non-Goals

**Goals:**
- A map abstraction, ready for more maps.
- One playable map, Divide (2880 × 1920, two fixed walls).
- A per-player camera.
- Spawns and pickups that suit a big map.
- Off-screen arrows.
- Group play works unchanged in spirit.
- The existing tests keep meaning what they mean.

**Non-Goals:**
- A map picker, a minimap, zoom, camera easing or look-ahead.
- Procedural maps.
- Rebalancing.

## Decisions

### 1. Map definitions (`src/game/maps.ts`)
```ts
interface GameMap {
  id: MapId; width: number; height: number;
  walls: readonly Wall[];          // fixed walls
  start: Vec;                      // players start spread around it
  waveWalls: boolean;              // random walls on waves 2, 5, 8, …
  spawns: 'edges' | 'offscreen';   // where enemies, shooters and the boss appear
  pickups: 'anywhere' | 'onscreen';
}
```
- **The maps:**
  - `MAPS.divide`: 2880 × 1920. Walls `{x:0, y:950, w:2040, h:20}` and `{x:2030, y:560, w:20, h:1000}`. Start (960, 1440). `waveWalls: false`, `spawns: 'offscreen'`, `pickups: 'onscreen'`.
  - `MAPS.classic`: 960 × 640, no fixed walls, start (480, 320), `waveWalls: true`, `spawns: 'edges'`, `pickups: 'anywhere'`. This is exactly today's arena. It is internal: never offered to players, used by the test helpers.
- **State:** `GameState.mapId: MapId`, and `mapOf(state)` returns the definition.
- **Default map:** `createInitialState(seed, progress, mode, mapId = DEFAULT_MAP_ID)`, where `DEFAULT_MAP_ID = 'divide'`. `playingState`, `groupState` and `groupPlayingState` pass `'classic'`, so the rule tests stay valid without rewriting. New tests for Divide pass `'divide'` explicitly. The server and `main.ts` use the default.
- **Why a map id in state and not a copy of the map:** snapshots stay small (an id, not the wall list), and client and server share `maps.ts`, so the id is enough.

### 2. Bounds: `ARENA_*` split
- **The screen:** `ARENA_WIDTH`/`ARENA_HEIGHT` are renamed `SCREEN_WIDTH`/`SCREEN_HEIGHT` (still 960 × 640). They are used only for the screen: HUD, button font sizing and cursor mapping.
- **The simulation:** every simulation use switches to `mapOf(state).width/height`:
  - `movePlayer` clamp;
  - `isOutsideArena` (bullets), `isShotOutside` (boss shots), `shotGone` (shooter shots);
  - the `grenadeTarget` clamp, which already receives walls and now also receives the map;
  - `randomEdgePoint`, `randomArenaPoint` and `generateWalls`.
- **Spotting misses:** renaming the constant makes the type checker list every place that has to choose between screen and map.
- **Start positions:** `createMember` and `startPosition` use `map.start` instead of the centre. `startPosition(index, count, start)`.
- **Walls:** in `spawnWave`, `state.walls = [...map.walls, ...(map.waveWalls && isWallWave(wave) ? generateWalls(state) : [])]`. `startRun` sets `state.walls = [...map.walls]`. So fixed walls behave exactly like wave walls everywhere, including drawing. `generateWalls` still also keeps clear of fixed walls, which matters for future maps that have both.
- **Consequence for the wall cache:** the walls array is rebuilt each wave on Divide. The `openCells` and step-graph caches are keyed by array identity, so they are recomputed once per wave. That is cheap.

### 3. Camera (`cameraFor` in `maps.ts`)
- **Formula:** `cameraFor(map, p) = { x: clamp(p.x − SCREEN_WIDTH/2, 0, map.width − SCREEN_WIDTH), y: … }`. It is the top-left corner of the view, in map units. It is pure, so it can be used by the simulation (auto-fire, spawns, pickups) and by the client (drawing, aim) with the same result.
- **Small maps:** on `classic` the clamp range is 0, so the camera is always (0, 0) and everything is drawn exactly as today.
- **Who the camera follows:** `viewFocus(state, member)` returns the member if active, otherwise the first active member in slot order, otherwise the member itself (the shop and start screen).
- **No easing:** the camera locks to the character. It is simple, has no lag or jitter on pixel art, and is deterministic.
- **Views:** `viewOf(state, member)` returns `{x, y, w: SCREEN_WIDTH, h: SCREEN_HEIGHT}`. `inView(rect, p, margin)` is a helper.

### 4. Spawning on `offscreen` maps (`enemies.ts`)
`spawnPoint(state, r)` replaces `spawnPointAwayFromPlayers` and dispatches on `map.spawns`.
- **`edges`:** today's code, unchanged. Same draws.
- **`offscreen`,** for up to `SPAWN_ATTEMPTS` tries:
  1. Pick an active player at random (one draw, made only when more than one is active).
  2. Take their view grown by `SPAWN_BAND = 300 + r`.
  3. Pick a random point in that grown rectangle but outside the view grown by `r`. Draw a side weighted by area, then a point in that strip: three draws.
  4. Accept it if it is inside the map by `r`, outside every active player's view grown by `r` (fully off-screen), at least `r + 10` from every wall, and at least `ENEMY_MIN_SPAWN_DISTANCE` (200) from every active player.
- **Fallback:** the last point is clamped into the map and pushed out of walls. With a view of 960 × 640 and a 2880 × 1920 map there is always room on some side, so the fallback is practically never used. Tests check it never happens over many seeds.
- **Reachability:** every open cell of Divide is connected (checked in a test), so an enemy spawned on any open spot can reach every player around the walls.

### 5. Pickups on `onscreen` maps (`powerups.ts`)
- **The area:** pick an active player (a draw only when more than one), then a random point inside their view inset by `PICKUP_RADIUS + 20`. Accept it under today's rules: at least 150 units from every active player, and at least `PICKUP_RADIUS + 10` from walls. Same retry count, and the same push-out fallback.
- **`anywhere`** keeps today's code exactly.

### 6. Aim in map positions
- **Client:** `mouse.ts` keeps reporting screen units (0–960 × 0–640). In `main.ts`, during the `playing` phase only, before input is used or sent: `input.aim = aim + cameraFor(map, viewFocus(state, me))`, using the state the player is looking at (solo state, or the latest group snapshot). The touch tap-to-aim (`toArena`) is converted the same way.
- **Why only while playing:** in the shop the aim drives the cannon-layout popup, which is screen-space, so it stays in screen units.
- **Server:** `sanitizeInput` clamps `aim` to `[0, MAX_MAP_WIDTH] × [0, MAX_MAP_HEIGHT]` (the largest map). The simulation does not need a tighter clamp: an aim far away only gives a direction, and grenades already clamp to the map.
- **Auto-fire:** `autoTarget(state, m)` only considers enemies, shooters and the boss inside `viewOf(state, m)`.
- **Grenades:** grenades already use `input.aim` (now a map point), so throws reach the map point under the cursor. Their range limits are unchanged.

### 7. Path field on big maps (`walls.ts`)
- **Grid size:** `COLS`/`ROWS` become per-map (`ceil(width / PATH_CELL)`), 144 × 96 on Divide. The typed arrays are sized per map. Heap buffers are allocated per grid size and cached.
- **Field key:** the field cache key changes from the players' exact positions to their grid cells. The field is a function of the source cells only, since sources are `nearestOpenCell(p)`, so this gives exactly the same field and is rebuilt only when a player crosses into a new cell (about every 5 ticks while moving).
- **When it runs:** `chaseStep` uses the field only when a mover has no clear line. On Divide that is often, so this caching matters.
- **Budget:** a 13,824-cell Dijkstra on typed arrays is rebuilt at most once per class per cell change. A binary heap measured about 1.1 ms per field, which put wave 10 with 4 players at 0.6–0.8 ms a tick. So the queue is a bucket queue (Dial's algorithm) by whole cells of distance: every step costs at least 1, so it gives exactly the heap's distances (the replays are unchanged) in linear time, and that wave averages 0.3–0.37 ms a tick.

### 8. Drawing (`render.ts`, `ui.ts`)
- **World container:** a `world` container holds the floor, walls, world layer, glow and player layer, with `position = −camera / UNITS_PER_PIXEL`, rounded to whole pixels so the pixel art stays crisp.
- **Floor and border:** the floor is a `TilingSprite` of the map's size in pixels. The border strips run along the map's edges.
- **Camera per frame:** `draw(state, you)` computes the camera from `viewFocus(state, viewer)` each frame.
- **Laser flash:** covers the view rect, not the whole map.
- **UI canvas:** world-anchored text (name tags) subtracts the camera. The HUD and screens are unchanged (screen units).
- **Off-screen arrows:** for each active teammate and the boss outside the view, draw a small triangle 14 units inside the screen edge, where the line from the screen centre to the target crosses the inset edge, pointing toward the target. It uses the slot colour, or the boss violet `#8f4dff`.

### 9. Replays and tests
- **Replays:** `coop.test.ts` replays use `createInitialState(42)`, which is now Divide, so they change. Re-record them and update the comments. The "group of one plays like solo" test must use the same map as the solo replay (`groupState(['Ana'], 42, …, 'divide')`).
- **Old arena:** the `classic` map keeps every existing rule test meaningful.
- **New Divide tests:**
  - layout and start;
  - connectivity for the boss's size;
  - the camera centring and clamping;
  - spawns never on screen, within the band, clear of walls, and at least 200 from players;
  - pickups on screen;
  - auto-fire ignores off-screen targets;
  - aim conversion (a pure helper `toMapAim(aim, camera)`);
  - arrows (a pure helper that returns arrow positions).

## Risks / Trade-offs

- **[Harder game]** Off-screen spawns and walls on a big map change difficulty: enemies converge from all sides, and you can't see them coming. → They spawn within 300 units of the view, so they arrive quickly. The arrows cover the boss. Tuning is left for after the play-test.
- **[Groups spread out]** Players in different rooms each pull spawns toward them, and the path field targets the nearest player by the way around. → Intended. The arrows help people find each other.
- **[Path field cost]** Divide always has walls, so blocked movers are common. → Cell-keyed caching, typed arrays, and a measured budget (task 3.1).
- **[Aim lag in groups]** The client converts aim with its last snapshot's camera, so the view is a few ms behind. → The same lag the picture already has. The aim matches what the player sees, which is what matters.
- **[A test-only map]** `classic` exists only for tests. → It is documented as the old arena and the template for future maps. If the team prefers, the tests can later move to Divide-specific setups.
