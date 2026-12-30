# Tasks

## 1. Maps

- [x] 1.1 Add the catalogue (design §1): `MapId` gains `ruins`, `canyon` and `fortress`; each map gets `name`; add `MAP_ORDER`, `mapSizeLabel` and `isMapId`, with Arena as the name of `classic`. Verify with unit tests for the names, sizes and order. The replays stay unchanged.
- [x] 1.2 Author Ruins, Canyon and Fortress with the `room` and `seg` helpers (design §2), and add `openAreaCount`. Verify with tests on every map:
  - one connected area per size class, and the start open;
  - the spawn sweep (25 seeds, solo and 4 players): none on screen or in walls, the detour rule met, fallbacks ≤ 2 %;
  - Canyon alcoves open on one side, and the Fortress keep left only through its gates;
  - a Fortress gate can be narrowed but not sealed by a built wall.

  Tune the coordinates until all pass.
- [x] 1.3 Add `setMap` (design §4): the phase guard, walls, clearing turrets and built walls, the start spread, ready marks and popups, and the revision bump. Verify with tests: refused during a run, a no-op on the same map, and a run started afterwards uses the new map.

## 2. Shop

- [x] 2.1 The map popup in the simulation (design §5): the `mapMenu` flag (KeyM, `NO_INPUT`, `INPUT_FLAGS`, `ONE_TICK_FLAGS`, sanitizing) and `Member.mapMenuOpen`; keys 1–5 choose, Esc and M close, not in the pause shop, and switching clears ready marks. Verify with tests: the solo switch, 1 in the popup buys nothing, the group switch clearing Ana's ready mark, M in the pause shop doing nothing, and the keyboard flag.
- [x] 2.2 The shop drawing and taps: the map line, the popup with 5 cards, and `shopTapAction` for the line, the cards and outside the panel. Add the shared `previewLayout` and `drawMapCard` (design §6). Verify with tests for `previewLayout` scaling and aspect, and the tap mapping.

## 3. Lobby and groups

- [x] 3.1 The lobby cards (design §7): selection, `aria-pressed`, `loadMap`/`saveMap`, `create` with the map, the group list map name, and `main.ts` switching the solo map on the start screen. Verify with lobby model tests (load, save, invalid gives Divide) and a manual check that Space starts on the selected map.
- [x] 3.2 Network and server (design §8): `create.map` and `GroupInfo.map` with validation, `GroupSession` with the map, the store saving and loading `mapId` (an old save gives Divide), and app wiring. Verify with tests for messages, the store (round trip, old file) and the session (create on Fortress, a shop switch saved and in the snapshot).

## 4. Check

- [x] 4.1 Headless screenshots:
  - the lobby with 5 cards (desktop and phone);
  - the shop map line;
  - the map popup;
  - a run on each new map: the Ruins plaza, a Canyon alcove, and the Fortress keep with a gate.
- [x] 4.2 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`, and check that no file has CRLF line endings. Benchmark wave 10 with 4 players on Canyon and Ruins (under 1 ms a tick).
- [x] 4.3 Play-test:
  - pick each map in the lobby, solo, and reload to see it remembered;
  - switch the map in the shop after a run;
  - create a group on Fortress, switch it to Canyon from the shop with a second player, and check the ready marks;
  - restart the server and see the group's map kept;
  - build a hideout in a Ruins room and in the Fortress keep;
  - check a phone.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
