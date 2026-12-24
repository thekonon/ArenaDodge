# Tasks

## 1. Project scaffold

- [x] 1.1 Create `package.json` with dev dependencies `vite`, `typescript` and `vitest`, and the scripts `dev`, `build` (`tsc --noEmit && vite build`) and `test` (`vitest run`). Verify: `npm install` succeeds.
- [x] 1.2 Add `tsconfig.json` with `strict: true`, plus `vite.config.ts`, an `index.html` holding a single `<canvas>`, and a `src/main.ts` stub. Add `.gitignore` covering `node_modules` and `dist`. Verify: `npm run build` succeeds and `npm run dev` serves a page with an empty canvas.
- [x] 1.3 Add a trivial Vitest test. Verify: `npm test` runs and passes.

## 2. Simulation core

- [x] 2.1 Add `game/constants.ts` (all numbers from the specs), `game/types.ts`, and `game/rng.ts` (seeded mulberry32). Verify: a unit test shows the same seed gives the same sequence.
- [x] 2.2 Add `game/state.ts` with `createInitialState(seed)` (start phase) and `startRun(state)`. Verify: unit tests show `startRun` gives score 0, wave 1, the player at (480, 320), no pickup and no shield.
- [x] 2.3 Add `game/step.ts`. It handles phase changes (start → playing → gameover → playing on the action key) and advances game time only while playing. Verify: unit tests for "Start screen" and for "Game over and restart" (reset after restart).

## 3. Player movement

- [x] 3.1 Add `game/player.ts`: movement from the input, normalized diagonals, and clamping to the arena so the player can still slide along walls. Verify: a unit test for each scenario in `specs/player-movement`.

## 4. Enemy waves

- [x] 4.1 Add `game/enemies.ts`: the 15 s wave timer, clearing the previous wave, spawning 2 + 2×N enemies on the edge at least 200 units from the player (with retries), chasing, and the speed formula with its cap. Verify: a unit test for each scenario in `specs/enemy-waves`, using a fixed seed.

## 5. Power-ups

- [x] 5.1 Add `game/powerups.ts`: the 10 s spawn timer and its conditions, the 150-unit distance from the player, the 7 s lifetime, and collecting the pickup. Verify: unit tests for "Shield pickup appears" and "Collecting a pickup".
- [x] 5.2 Add `game/collisions.ts`: circle-overlap checks. A shielded hit uses up the shield, removes the enemy and starts 1 s of invulnerability. An unshielded hit switches to gameover. Verify: unit tests for "Shield absorbs one hit" and "Touching an enemy ends the run", including the near miss.

## 6. Scoring

- [x] 6.1 Add `game/scoring.ts`: +10 per whole second survived and +100 when each wave ends. Verify: a unit test showing the score is 250 when wave 2 begins.

## 7. Browser shell

- [x] 7.1 Add `input/keyboard.ts`: `KeyboardEvent.code` mapped to an InputState, an action flag for each Space/Enter press, `preventDefault` on arrows and Space, and all keys released on `blur`. Verify in the browser: arrows and Space don't scroll the page, and switching windows while holding a key doesn't leave the player moving.
- [x] 7.2 Add `loop.ts`: a fixed 1/60 s step with an accumulator, frame time capped at 250 ms, and a pause while the tab is hidden. Verify in the browser: switch tabs for 30 s and come back. The game resumes where it was.
- [x] 7.3 Add `render/render.ts`: the arena background and border, the player (with a visible ring when shielded or invulnerable), enemies, the pickup, the HUD (score, wave, shield), and the start and game-over screens. The canvas is scaled to fit the window and sharp on high-DPI screens. Verify in the browser: every element is visible, and resizing the window keeps the aspect ratio.
- [x] 7.4 Connect everything in `main.ts`. Verify: `npm run build` succeeds with no type errors.

## 8. Integration check

- [x] 8.1 Play it from start to finish in the browser. Start with Space, survive into wave 2 and check the score passes 250, collect a shield and absorb a hit, get caught, see the final score, then restart and check everything is reset. Also check that `npm test` and `npm run build` both pass.

## Workflow follow-up

- Review and play-test, then archive with `/openspec-archive-change` so the four specs move into `openspec/specs/`.
