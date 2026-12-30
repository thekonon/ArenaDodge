# Tasks

## 1. Simulation

- [x] 1.1 Add the state (design §1): `Progress.lifeLevel` with its parsing, default and reset; `Member.lives`, `killsTowardLife` and `wavesTowardLife`; `maxLives`; the `startRun` reset; and the constants. Verify with progress tests (an old save gives 0, an invalid value is rejected) and a start test (lives = 1 + level).
- [x] 1.2 Losing a life in `collisions.ts` (design §2). Verify with tests: each kind of hit costs a life and removes the thing that hit (the boss stays); 2 s of safety; the shield goes first; on the last life the player is out. The replays stay unchanged.
- [x] 1.3 Kill credit (design §3): owners on bullets and grenades, and `creditKill` from bullets, cannons, turret bullets and contact, the grenade, the laser and the boss. Verify with tests: the 100th kill gives a life; a tier drop doesn't count; a turret kill counts for its owner; shield and life removals count for nobody; full lives aren't kept; a group's kills are counted per player.
- [x] 1.4 The wave refill (design §4). Verify with tests: a life on reaching wave 6 and 11; nothing for a watcher; both counters together.

## 2. Shop and input

- [x] 2.1 Extra Life in the shop (design §5): `buy8` everywhere (types, keyboard, messages, the session), `buyUpgrade('life')` with its prices and MAX, and the pause-shop life. Verify with tests: buying, MAX, not enough coins, bought while paused, key 8 in a run does nothing, and the keyboard flag.
- [x] 2.2 The shop row and the layout shift (design §5), and the tap mapping for row 8. Verify with shop layout tests.

## 3. HUD

- [x] 3.1 Hearts and the "next ♥" line (design §6), only when the maximum is above 1. Verify with screenshots.

## 4. Check

- [x] 4.1 Screenshots: the shop with row 8 (desktop, phone, and a group with the Leave button), the HUD with hearts, and a player blinking after a lost life.
- [x] 4.2 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`, and check that no file has CRLF line endings.
- [x] 4.3 Play-test:
  - buy Extra Life, take a hit and keep playing;
  - earn a life back by kills and by waves;
  - buy one while paused;
  - in a group, check that lives are separate;
  - check a phone.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
