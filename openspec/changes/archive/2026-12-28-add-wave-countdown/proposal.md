# Proposal

## Why

A new wave starts every 15 seconds. It clears the current enemies and spawns more, faster ones at the arena edges, but nothing on screen says when that will happen. Players get caught out by the switch. Showing a countdown in the HUD lets them get into position before the next wave arrives.

## What Changes

- The HUD shows how many whole seconds remain until the next wave, for example "Next wave in 7s", counting down from 15 to 1.
- During the last 3 seconds before a wave starts, the countdown is drawn in a warning colour so it catches the eye.
- Nothing about how waves work changes. They still last 15 seconds, and their timing, spawning and scoring stay exactly as they are.

### Out of scope

- A break between waves, or starting the next wave early once all enemies are destroyed.
- Markers showing where enemies will spawn.
- A countdown sound, or a large centre-screen "3, 2, 1" banner.
- Showing the countdown on the start or game-over screens.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `game-session`: the **HUD** requirement adds the next-wave countdown and its warning colour for the last 3 seconds.

## Impact

- `src/game/`: one small pure helper that works out the seconds left until the next wave from the wave timer, with unit tests.
- `src/render/render.ts`: the HUD draws the countdown under the wave number.
- No state, input or dependency changes.
