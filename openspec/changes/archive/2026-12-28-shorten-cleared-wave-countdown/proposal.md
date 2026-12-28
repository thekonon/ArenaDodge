# Proposal

## Why

When the player shoots every enemy in a wave, they're left waiting in an empty arena for whatever is left of the wave's 15 seconds. That can be more than 10 seconds of nothing to do. Cutting the wait to 3 seconds keeps the pace up and rewards clearing a wave quickly.

## What Changes

- When the last enemy of a wave is gone and more than 3 seconds of the wave remain, the time left SHALL drop to exactly 3 seconds. The next wave then starts 3 seconds later.
- If 3 seconds or less already remain, nothing changes. The countdown never gets longer.
- It doesn't matter how the last enemy goes: a bullet kill, or a shield absorbing it.
- The HUD needs no change of its own. It already shows the time left, so it jumps to "Next wave in 3s" in the warning colour as soon as the wave is cleared.
- Ending the wave early still gives the usual +100 wave bonus, at the moment the next wave starts. Clearing waves fast therefore earns wave bonuses sooner. The score for time survived is unchanged.

### Out of scope

- A bonus for clearing a wave, or any "Wave cleared" message or sound.
- Changing the normal 15-second wave length, the 3-second warning, or how many enemies spawn.
- Letting the player skip the 3 seconds with a key.
- Ending a wave early just because few enemies are left. Only a fully cleared arena counts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `enemy-waves`: "Timed waves" lets a cleared wave end 3 seconds after its last enemy is gone, instead of always running the full 15 seconds.

## Impact

- `src/game/enemies.ts`: a new `shortenClearedWave(state)` that cuts the wave timer.
- `src/game/step.ts`: call it at the end of each playing tick.
- `src/game/constants.ts`: `CLEARED_WAVE_SECONDS = 3`.
- Tests in `src/game/enemies.test.ts` or `src/game/step.test.ts`. No changes to rendering, HUD code, or saved progress.
