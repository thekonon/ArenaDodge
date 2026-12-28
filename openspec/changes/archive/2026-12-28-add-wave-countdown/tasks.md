# Tasks

## 1. Countdown logic

- [x] 1.1 Add `game/hud.ts` with two pure functions:
  - `secondsUntilNextWave(state)`, which returns `Math.ceil((WAVE_DURATION_TICKS - state.waveTicks) / TICKS_PER_SECOND)`;
  - `isWaveWarning(state)`, which returns true when that value is 3 or less.

  Add `WAVE_WARNING_SECONDS = 3` to `constants.ts`. Verify: unit tests for the scenarios "Countdown at the start of a wave" (15), "Countdown rounds up" (8 at 450 ticks), "Final second" (1 at 870 ticks, and 1 at 899 ticks), both warning-colour scenarios (true at 3 s left, false at 4 s left), and "Countdown restarts with each wave" (15 after `advanceWave` crosses into wave 3).

## 2. HUD rendering

- [x] 2.1 In `render/render.ts`, draw "Next wave in Ns" under the wave number. Use the normal HUD colour, or a warning colour (amber `#ffb347`) when `isWaveWarning` is true. Use "1s", with no plural handling needed. Verify: `npm run build` passes, and in the browser the countdown ticks from 15 to 1, turns amber at 3, and resets to 15 when the wave number goes up.

## 3. Integration check

- [x] 3.1 Play through at least two wave changes. Check that the countdown reaching 1 lines up with the enemies being replaced, and that it isn't shown on the start or game-over screens. Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. That updates the HUD requirement in `openspec/specs/game-session/spec.md`.
