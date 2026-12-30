# Tasks

## 1. Foundations

- [x] 1.1 Add the state and types:
  - `Turret`, `BuiltWall`, and `state.turrets` / `state.builtWalls`;
  - `Member.turrets`, `placing` and `wallVertical`;
  - `Progress.turrets`, with load and save defaulting to 0;
  - the input flags `buy6`, `buy7`, `turret`, `turretTap`, `rotate` and `place`, in `NO_INPUT`, `INPUT_FLAGS`, `ONE_TICK_FLAGS` and `sanitizeInput`;
  - clearing at run start (design §1, §8).

  Verify with unit tests for progress loading, sanitizing and run-start clearing. The suite and replays stay unchanged.
- [x] 1.2 Add `blockers(state)` and route movement, pathing and clearance through it, while shots and grenades keep `state.walls` (design §2). Add `nearestTarget`, and turrets as path sources (design §3). Verify:
  - with no built walls, `blockers` is `state.walls` itself (same array);
  - the replays are unchanged;
  - a built wall blocks a player and an enemy, and an enemy paths around it;
  - player bullets pass a built wall;
  - an enemy goes for a nearer turret, and shooter and boss aim at it.

## 2. Turrets

- [x] 2.1 Buying (key 6 in any shop, 300 coins, hold ≤ 2, solo saved, group per member) and reset clearing held turrets (design §7). Verify with tests for the price, MAX, the shared group wallet, the holding per member, and the reset.
- [x] 2.2 Placement (design §5): keyboard placement mode with `place` and cancel, `turretFits`, and `turretTap` stepping back along the aim. Verify with tests: place, cancel, an invalid spot, none held, and a touch tap with a wall ahead.
- [x] 2.3 Behaviour (design §4): firing once a second within 350 with a clear line; contact (enemy removed, −1 HP; boss −1 per 0.5 s); shots −1; removal at 0. Verify with tests:
  - the fire rate and range;
  - 20 enemies destroy it;
  - player bullets and grenades don't damage it;
  - its hits add to the score;
  - it survives a wave change and is cleared at run start.

## 3. Built walls

- [x] 3.1 Buying in the pause shop only (key 7, 200 coins, 2 standing per player), the placement mode with rotate, place and cancel/refund, and resume blocked while placing (design §6). Verify with tests:
  - buy in the pause shop but not in the end shop;
  - the 2-wall limit, and room again after one is destroyed;
  - cancel refunds;
  - rotate flips the size;
  - Space and P don't resume while placing.
- [x] 3.2 `wallFits` with snapping, the overlap rules and the connectivity check, cached (design §6). Verify with tests:
  - not on a player or enemy;
  - not in or touching a wall;
  - a wall closing the last gap of a room is refused (for the boss class too, where only the boss is blocked);
  - the cache gives the same answers.
- [x] 3.3 Damage: shooter and boss shots hit built walls and turrets (−1 HP, shot removed), and walls go at 0 HP. Verify with tests: 10 shots destroy a wall, and blocking stops with it (an enemy walks through where it stood).

## 4. Screens and input

- [x] 4.1 Keyboard (3, 6, 7 and R) and the mouse (right-click `rotate`, and the context menu prevented). Wire `place` and placement aim in `main.ts`, and map aim during wall placement in `inputAim` (design §8). Verify with tests: the keyboard flags, `inputAim` while placing a wall, and the right-click flag.
- [x] 4.2 The shop with 7 rows: layout, taps, texts, "pause only" and "2/2 placed". Add the HUD "Turrets N", the help line, the placement hints, ghosts, HP bars, and the new sprite frames, with the existing frames unchanged (design §7, §9). Verify with tests: the row taps for 6 and 7, the row texts, and the sprite sheet comparison (0 differ).
- [x] 4.3 Touch: the Turret button (`turretTap`), plus the Rotate and Cancel buttons and lift-to-place during wall placement. Verify with tests for when the buttons show, and the count label.
- [x] 4.4 Headless screenshots:
  - the shop with 7 rows (end and pause);
  - turret placement with green and red ghosts;
  - a turret firing with enemies drawn to it;
  - wall placement in the pause shop;
  - a damaged wall and turret with HP bars;
  - a phone with the Turret button, and wall placement with Rotate and Cancel.

## 5. Check

- [x] 5.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`; check that no file has CRLF line endings. Also:
  - benchmark wave 10 on Divide with 4 players, 4 turrets and 4 built walls (under 1 ms a tick);
  - add a session test: a member buys and places a turret and a wall in a group, and the snapshot carries them.
- [x] 5.2 Play-test:
  - buy and place turrets with 3 and a click, then cancel;
  - watch enemies go for a turret, and the turret wear down;
  - buy a wall while paused, rotate it, place it, and cancel with a refund;
  - shooters break a wall, and you shoot through your own wall;
  - the 2-wall limit;
  - a group with walls and turrets;
  - a phone.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
