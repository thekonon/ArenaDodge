# Tasks

## 1. Multi-player simulation (solo unchanged)

- [x] 1.1 Refactor `GameState` to `players: Member[]`, `mode` and `runPlayerCount`, and change `step(state, inputs[])` (design §1). Update every game module and the renderer to use member 0 or loop over members, and migrate the existing tests mechanically to `players[0]` and `step(s, [input])`. Verify: `npx tsc --noEmit` passes and all 282 existing tests pass, with only mechanical edits to the tests.
- [x] 1.2 Add the multi-player rules: `nearestActive` targeting for enemies, the boss and its shots; spawn points far from every active player; the pickup goes to whoever touches it first, with no Shield while every active player is shielded; out for the run, and the run ends when none are left; enemy and boss scaling by P; the team score. Verify with unit tests:
  - with 2 players, the enemy chases the nearer one, and skips one who's out;
  - with 4 players, wave 1 has 10 enemies; with 2 players, wave 5 has 18 enemies and a boss with 75 health;
  - with P = 1, the counts and RNG draws are identical to before (a seed comparison);
  - one player hit while another is active is out and the run goes on; the last one hit ends the run and banks the team score once;
  - a pickup goes to the first player to touch it and affects only them;
  - the boss shoots at the nearest active player.
- [x] 1.3 Group shop rules: any member buys (serialised), there's a popup per member, Space toggles ready, the run starts when every connected member is ready after the guard, and reset is ignored. Players who joined during a run watch. Verify with unit tests:
  - 2 of 3 ready doesn't start the run, 3 of 3 does;
  - a ready mark inside the 0.5 s guard doesn't start the run;
  - two buy inputs on the same tick with money for one buy exactly one level;
  - R R in group mode changes nothing;
  - a member who disconnects is out, and their ready isn't needed;
  - a member added during a run doesn't play until the next run.

## 2. Protocol and server

- [x] 2.1 Add `src/net/messages.ts` with the message types and guards (design §4). Verify with unit tests:
  - valid messages pass;
  - invalid JSON, unknown `t`, wrong field types, over-long names and control characters are rejected or cleaned;
  - an aim outside the arena is clamped;
  - a wrongly typed input field is dropped.
- [x] 2.2 Add `server/session.ts` with `GroupSession` (design §3): members (at most 4), input merging (one-tick flags OR-ed), `tick()`, and the hooks that tell it to save and to send snapshots. Verify with unit tests using a fake clock:
  - a buy pressed between two ticks still happens once;
  - a fifth member is refused;
  - when every member leaves mid-run, the run is banked and the group no longer ticks.
- [x] 2.3 Add `server/store.ts` to save groups (design §7). Verify with unit tests in a temp folder:
  - saving and loading round-trips the name and progress;
  - a corrupt file is renamed to `.bad-*` and the server starts with no groups;
  - writes go to a temp file and are renamed into place;
  - invalid progress in the file gives that group the defaults.
- [x] 2.4 Add `server/main.ts`: the HTTP static server for `dist/` with path-traversal protection, the `ws` server on `/ws` with a 4 KB max payload and a rate limit, the lobby broadcasts, the tick loop, and printing the network addresses. Add the scripts (`server`, `server:start`), the `ws` and `@types/ws` dependencies, the `/ws` proxy in `vite.config.ts`, and `server-data/` in `.gitignore`. Verify:
  - an integration test in Vitest starts the server on a random port with a temp data folder, then connects 2 WebSocket clients. They create and join a group, both send inputs, both get snapshots with 2 players, and `GET /../package.json` doesn't leak files;
  - `npm run server` builds and prints the addresses.

## 3. Client

- [x] 3.1 Lobby UI in `index.html` and a new `src/ui/lobby.ts` (design §5): the name field (remembered), Play solo, creating a group with a name, the live group list with Join (disabled when full or with no name), the "group play unavailable" state with retries, and error messages. `keyboard.ts` ignores keys typed into inputs. Verify:
  - unit tests for the name check and for keyboard events from an input being ignored;
  - in the browser, with no server, the lobby says group play is unavailable and Play solo starts a normal run.
- [x] 3.2 `src/net/client.ts` and the group play loop in `main.ts`: send input every tick and an all-off input when the tab is hidden or loses focus, draw the latest snapshot with `you`, and return to the lobby with a message when the connection drops. Verify: two browser windows on one PC with `npm run server` can create and join one group, then both move and shoot in the same arena.
- [x] 3.3 Rendering several players (design §6): slot tints, the shield ring, aura and flicker per member, aim lines only for you, sharp name tags, and in the HUD your own shield and boosts plus the player list with "out" and "ready". The group shop shows ready marks, a "waiting for N" hint and no reset hint. Verify: a headless preview with 3 players (one out) and the group shop, checking the screenshots shows the tints, names, list and ready marks without overlap.

## 4. Integration check

- [x] 4.1 Play on two devices on the home network. Start `npm run server` on the PC, allow Node through Windows Firewall for private networks if asked, and open the printed address on a second device. Check that:
  - both players play in the same arena with little lag;
  - an enemy goes for the nearer player;
  - one player hit is out while the other plays on, and the run ends when both are out;
  - the shared wallet grows by the team score, and a purchase on one device shows on the other;
  - the next run waits until both press Space;
  - stopping and restarting the server keeps the group and its bank;
  - solo still works and keeps its own progress.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive creates the `multiplayer-lobby` and `co-op-play` specs, and updates `game-session`, `enemy-waves`, `boss-fights` and `shop`.
