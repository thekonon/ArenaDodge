# Tasks

## 1. Shorten a cleared wave

- [x] 1.1 Add `CLEARED_WAVE_SECONDS = 3` to `constants.ts`. In `enemies.ts`, add `shortenClearedWave(state)`: when `state.enemies` is empty and more than `CLEARED_WAVE_SECONDS × TICKS_PER_SECOND` ticks of the wave remain, set `waveTicks` so exactly that many remain; otherwise do nothing. Verify with unit tests:
  - with no enemies at 5 s into a wave, 3 s remain afterwards;
  - with no enemies and 2 s remaining, the timer is unchanged;
  - with one enemy left, the timer is unchanged;
  - calling it again on later ticks never adds time back.
- [x] 1.2 In `step.ts`, call `shortenClearedWave` as the last thing in a playing tick, after `resolveEnemyCollisions`, and only if the run is still in the `playing` phase. Running last catches both bullet kills and a shield removing the last enemy, and the HUD reads the new time on the same frame. Verify with step-level tests:
  - shooting the last enemy of wave 2 at 5 s makes `secondsUntilNextWave` 3 and `isWaveWarning` true on that tick, and wave 3 begins exactly 180 ticks later;
  - a shield absorbing the last enemy with 10 s left drops the time to 3 s;
  - the score goes up by 100 when the early wave ends;
  - a run that dies on the same tick as clearing goes to the shop without changing the wave timer.

## 2. Integration check

- [x] 2.1 In the browser, clear wave 1 quickly. Check that:
  - the countdown jumps to 3 in amber right away, and wave 2 arrives 3 seconds later;
  - clearing a wave with under 3 seconds left doesn't add time;
  - normal waves, where enemies are still alive, last the full 15 seconds.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive rewrites "Timed waves" in `enemy-waves`. It creates no new specs and removes no requirements.
