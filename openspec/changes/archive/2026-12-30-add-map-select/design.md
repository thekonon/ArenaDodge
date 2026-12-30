# Design

## Context

- **Maps:** `maps.ts` holds `MAPS: Record<MapId, GameMap>` with two maps:
  - `divide`, the default;
  - `classic`, which only tests use.

  A `GameState` carries `mapId`, and everything map-dependent reads `mapOf(state)`: size, camera, spawns, pickups, the path grid (cached per map id), and the floor drawing (rebuilt when the size changes). So a map can be switched between runs without other plumbing.
- **Solo:** the game is created once at page load (`createInitialState(Date.now(), progress)`) and starts on the lobby's Play solo or on Space through `step`.
- **Groups:**
  - `GroupSession` builds `createInitialState(seed, progress, 'group')` with no map;
  - `store.ts` saves `{ id, name, progress }` per group;
  - saves are triggered by `progressRevision` via `takeProgressChange`.
- **Shop popups:** the shop already has one, the cannon layout. `Member.layoutOpen` captures the keys while it is open, and `shopTapAction` maps taps inside it.
- **Lobby:** `lobby/lobby.ts` builds HTML in the stage, sized in em with the canvas. Its callbacks are `solo()` and `create(player, group)`, and it remembers the name in localStorage through `lobbyModel.ts`.

## Goals / Non-Goals

**Goals:**
- Five selectable maps. The map ids `classic` and `divide`, and their contents, stay as they are, so the replays and rule tests don't change.
- One place to define maps, and checks that every map is fair: connected for both size classes, the start in the open, and spawns with a short way in.
- The same card look in the lobby (HTML) and the shop popup (canvas).

**Non-Goals:**
- Procedural maps, map voting, a minimap during runs.

## Decisions

### 1. Map catalogue
- **`GameMap` fields:** each map gains `name` (display) and an order.
- **`MAP_ORDER`:** `['classic', 'divide', 'ruins', 'canyon', 'fortress']`. Keys 1–5 in the popup follow this order. `classic` is shown as **Arena**; its id is kept.
- **`mapSizeLabel(map)`:** `width / SCREEN_WIDTH × height / SCREEN_HEIGHT`, giving "1 screen", "3 × 3 screens", and so on.
- **`isMapId(x)`:** for untrusted input (network, storage).

### 2. New layouts
The layouts are hand-authored in `maps.ts` with two helpers:
- `room(x, y, w, h, doors)` makes the four 20-unit sides of a rectangle, leaving gaps (doors given as side + offset + width);
- `seg(x, y, len, vertical)` makes a straight piece.

Every passable gap is at least 120 units, wider than the boss's 80-unit diameter.

**Ruins** (3840 × 2560, start (1920, 1280)):
- A clear plaza of about 900 × 700 round the start.
- 9 ruined rooms in a ring: sizes 320–560, each with 1 or 2 doorways of 120–160, some rooms with an inner wall stub to make a corner.
- About 10 broken pieces of 60–200 units scattered in the streets between them.

**Canyon** (4800 × 1920, start (500, 960)):
- Band walls at y 620–640 and 1280–1300 across the full width, broken by 4 passes each, 160 wide, staggered between the two walls.
- 8 alcoves: U shapes of two 220-unit side walls standing off a band wall, 180 wide inside, opening into a band. Plus 2 cave rooms (rooms with one doorway) at the far ends.

**Fortress** (3840 × 2560, start (1920, 1280)):
- The keep is a 880 × 560 rectangle centred on the start (x 1480–2360, y 1000–1560), with a 160-unit gate in the middle of each side. It is smaller than one view, so with the player at its centre the whole keep is on screen and nothing spawns inside it.
- 8 bunkers (L and U shapes of 120–200 pieces) in a ring about 700–900 units out.

The exact coordinates are tuned during implementation until the checks in §3 pass.

### 3. Map checks (tests, for every map)
- **Connectivity:** for each size class, all open path cells form one connected area (using the area labelling already in `walls.ts`, exported as `openAreaCount(state, cls)`). The start cell is open.
- **Spawn sweep:** the existing reachable-spawn sweep from `maps.test.ts`, over 25 seeds and several waves (solo and 4 players spread), on Ruins, Canyon and Fortress:
  - no spawn on screen or touching a wall;
  - the detour rule met, with fallbacks at most 2 %.
- **Hideouts:** on Fortress, a built wall closing a gate is refused and one narrowing it is allowed (it uses `wallFits`).
- **Shapes:**
  - the Canyon alcoves are open on one side only (three walls within 20 of the back of the alcove);
  - Fortress: walking out of the keep takes a gate.

### 4. Switching maps: `setMap(state, id)` (new `mapChoice.ts`)
- **When:** only when `phase !== 'playing'` (the start screen or the shop after a run). It is a no-op for the same map.
- **What it does:**
  - sets `mapId` and `walls = [...map.walls]`;
  - clears `turrets` and `builtWalls`;
  - moves every member to the start spread;
  - clears every `ready` mark and every open popup;
  - bumps `progressRevision`, so the server saves the group's map.

  `startRun` does the rest as it does now.
- **Solo:** `main.ts` calls `setMap(solo, lobby.selectedMap)` while the solo game is on the start screen (every tick, a no-op unless the selection changed), so Play solo and Space both start on the chosen map.

### 5. The shop's map popup
- **State and input:** `Member.mapMenuOpen` and a one-tick `mapMenu` flag (KeyM).
- **In `stepMemberShop`,** before the layout popup:
  - while the popup is open, `buy1`–`buy5` choose `MAP_ORDER[i]` (through `setMap`) and close it, and `mapMenu` or `close` closes it; nothing else is handled;
  - otherwise `mapMenu` opens it, only when not paused and the layout popup is closed.
- **Layout and taps:**
  - a map line at y 596: "Map: Divide · 3 × 3 screens · M: change map" (touch: "Tap to change map");
  - the popup panel has 5 cards in a row (`MAP_CARD_BOXES`);
  - `shopTapAction`: the map line gives `{ mapMenu }`, a card gives `{ buyN }`, and outside the panel gives `{ close }`;
  - the pause shop draws no map line, and its taps give nothing for it.
- **Group:** any member may switch. `setMap` clears all ready marks, so nobody is started on a map they didn't see.

### 6. Card preview (shared)
- **`previewLayout(map, box)`** (pure, tested) scales the map to fit the box, keeping the aspect, and returns the outline rect, the wall rects and the start point.
- **`drawMapCard(ctx, map, box, selected, touch)`** draws a card: a dark panel, the preview, the name, the size label, and a cyan border when selected. It is used by the lobby (each card is a `<button>` holding a small `<canvas>`) and by the shop popup (on the UI canvas).

### 7. Lobby
- **Cards:** a row of 5 card buttons above Play solo, with `aria-pressed` on the selected one.
- **Memory:** the selection is saved under `arena-dodge.map.v1` (`loadMap` / `saveMap` in `lobbyModel.ts`, validated with `isMapId`, default `divide`).
- **Callbacks:**
  - `solo()` is unchanged; `main.ts` already switched the solo map, see §4;
  - `create(player, group, map)` sends the map.
- **Group list:** each row shows the map name.

### 8. Network and server
- **Messages:**
  - `create` gains an optional `map`, validated with `isMapId` (anything else gives Divide);
  - `GroupInfo` gains `map: MapId`;
  - `mapMenu` joins `INPUT_FLAGS` and `ONE_TICK_FLAGS`.
- **Server:**
  - `GroupSession(id, name, progress, seed, mapId = DEFAULT_MAP_ID)`;
  - `info()` includes the map;
  - `store.ts` saves and loads `mapId` (missing or invalid gives `divide`);
  - `app.ts` passes the map on create and on load.
- **Snapshots** already carry `mapId`, so clients draw the right map.

## Risks / Trade-offs

- **Tuning:** the new layouts may need several rounds before the spawn sweep's fallback rate is low (rooms and alcoves create detours). The sweep test is the gate, and the coordinates are tuned freely.
- **Pathing cost:** bigger maps mean bigger path grids: Canyon is 240 × 96 = 23,040 cells, against Divide's 13,824. The field costs scale linearly; a benchmark on Canyon with 4 players at wave 10 checks it stays under 1 ms a tick.
- **Lobby width on phones:** five cards in a row may be tight at 844 × 390, so the cards shrink, as everything is sized in em. This is checked with a phone screenshot.
- **Group save on map change:** this uses `progressRevision`, which is slightly broader than "progress", but it keeps one save trigger.
