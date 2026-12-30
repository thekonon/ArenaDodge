## 1. Maps in the simulation

- [x] 1.1 Add `src/game/maps.ts` (design §1, §3):
  - the `GameMap` type with `MAPS.divide` and `MAPS.classic`;
  - `DEFAULT_MAP_ID`, `mapOf`, `cameraFor`, `viewFocus`, `viewOf`, `inView`;
  - `GameState.mapId`, and a `mapId` parameter on `createInitialState` (default Divide), with the test helpers passing `classic`.

  Verify with unit tests:
  - Divide's size, walls, start and rules;
  - the camera centred at (1500, 1000), and clamped at (100, 1800) and in every corner;
  - always (0, 0) on `classic`;
  - an out or watching member follows the first active teammate.
- [x] 1.2 Split `ARENA_*` into `SCREEN_*` and map sizes (design §2):
  - every simulation bound uses the map;
  - start positions use `map.start`;
  - map walls are loaded at run start and kept every wave;
  - wave walls only where `waveWalls` is set;
  - the path grid is sized per map, and the field is keyed on the players' cells (design §7).

  Verify:
  - the full suite still passes on `classic`, apart from the replays, which are expected to change;
  - Divide: a run starts at (960, 1440) with its two walls, and they are still there on waves 2 and 5, with no random walls;
  - the character can't leave the 2880 × 1920 map or cross its walls;
  - bullets, boss shots and shooter shots are removed at the map's edge, not at 960 × 640;
  - every open cell of Divide is reachable for the boss's size;
  - the cell-keyed field gives the same moves as an exact-position field over a seeded run.
- [x] 1.3 Add off-screen spawning on `offscreen` maps (design §4). Verify over many seeds and waves on Divide, solo and with 4 players spread across the map, that each new enemy, shooter and boss is:
  - inside the map;
  - outside every player's view;
  - within 300 units of some view;
  - at least radius + 10 from walls;
  - at least 200 from every player.

  Also verify that `classic` spawns draw exactly as before.
- [x] 1.4 Add on-screen pickups on `onscreen` maps, and limit auto-fire targets to the player's view (design §5, §6). Verify:
  - on Divide, pickups appear inside a player's view, at least 150 from players and clear of walls;
  - `classic` pickups are unchanged;
  - auto-fire ignores an enemy just outside the view and shoots one just inside.
- [x] 1.5 Re-record the replays in `coop.test.ts` for Divide, make the "group of one" test use Divide too, update their comments, and run the full suite (design §9).

## 2. Screen and input

- [x] 2.1 Convert the aim to map positions during a run (design §6):
  - a pure `toMapAim(aim, camera)` helper, used in `main.ts` for mouse and touch aim in solo and groups, and not in the shop;
  - `sanitizeInput` clamps to the largest map.

  Verify:
  - unit tests for the helper;
  - a test that the cursor at the screen centre aims at the view's centre on Divide;
  - `sanitizeInput` keeps an aim of (2500, 1700) and clamps one beyond the largest map;
  - the shop's layout drag still uses screen positions.
- [x] 2.2 Scroll the drawing with the camera (design §8):
  - the world container offset;
  - a map-sized floor and border along the map's edges;
  - walls drawn from `state.walls` (the map's walls included);
  - name tags offset by the camera;
  - the laser flash over the view;
  - off-screen arrows for teammates and the boss, from a pure helper with unit tests.

  Verify with headless screenshots:
  - solo at the start on Divide;
  - near the T junction;
  - at a map corner, showing the camera clamp;
  - a group of 2 in different rooms, with arrows;
  - wave 5 with the boss off-screen (arrow);
  - a phone at 844 × 390.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit`, `npx vitest run`, `npm run build` and `npm run build:server`. Also:
  - benchmark the average tick on Divide's wave 10 with 4 players spread across the map; it must be well under 1 ms in plain Node;
  - add a session test that the snapshot carries `mapId` and the map's walls, and that each member's camera follows them.
- [x] 3.2 Play-test:
  - the camera follows you, and stops at the edges;
  - walking out of the start room round the T walls;
  - enemies arriving from off-screen;
  - pickups on screen;
  - mouse aim and grenades anywhere on the map;
  - auto-fire on a phone;
  - a group run with players apart, and the arrows.
