# Tasks

## 1. Simulation state and input

- [x] 1.1 Add shooting constants to `game/constants.ts`: bullet speed 600, bullet radius 4, fire interval 10 ticks, kill score 25. Extend `types.ts` with `Bullet`, `InputState.fire` and `InputState.aim`, and with `GameState.bullets`, `aimDir`, `fireCooldownTicks` and `kills`. Update `createInitialState`, `startRun` and the `testUtils` input helper. Verify: `npx tsc --noEmit` passes and the existing 41 tests still pass.

## 2. Aiming and firing

- [x] 2.1 Add `game/shooting.ts` with `updateAim` (direction toward `aim`, previous direction kept when `aim` is null or on the centre). Verify: unit tests for every "Aiming with the mouse" scenario.
- [x] 2.2 Add firing with the tick cooldown, and bullet movement with removal once fully outside the arena. Verify: unit tests for "Holding Space fires" (6 per second, immediate first shot, tapping, and Enter not firing via `action`) and for "Bullet movement" (position after 0.5 s, direction fixed when fired, off-arena removal).
- [x] 2.3 Add swept bullet–enemy hits that remove both, at most one enemy per bullet, and increment `kills`. Verify: unit tests for "Bullets destroy enemies", including the two-enemy case, bullets passing over pickups, and a fast bullet that grazes an enemy between ticks still hitting it.

## 3. Session changes

- [x] 3.1 Wire the new steps into `step.ts` in the order from design.md. Bullet hits must come before player–enemy collisions. Verify: a unit test where a point-blank shot destroys an enemy on the tick it would have hit the player, and the run continues.
- [x] 3.2 Update `scoring.ts` to add 25 × kills. Verify: unit tests for "Shooting enemies" (score 125) and "Shield kills score nothing", and that the existing 250 scenario still passes.
- [x] 3.3 Make `startRun` clear bullets and reset the aim, cooldown and kill count. Verify: the restart test also checks no bullets remain.

## 4. Browser shell

- [x] 4.1 Report `fire` from the keyboard (Space held, Enter excluded). Add `input/mouse.ts` to track the cursor inside the canvas in arena units, and merge both into the input each tick in `main.ts`. Verify in the browser: holding Space fires toward the cursor, and moving the cursor off the canvas keeps the last aim.
- [x] 4.2 Render bullets, the aim line and the crosshair cursor, and add "Aim: mouse · Shoot: hold Space" to the start screen's controls hint. Verify in the browser: bullets and the aim line are visible, and the hint shows on the start screen.

## 5. Integration check

- [x] 5.1 Play a full run. Shoot enemies and watch the score rise by 25 per kill. Use a shield. Get caught, restart, and check that no bullets carry over. Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Review and play-test, then archive with `/openspec-archive-change`. That adds `player-shooting` to `openspec/specs/` and updates `game-session`.
