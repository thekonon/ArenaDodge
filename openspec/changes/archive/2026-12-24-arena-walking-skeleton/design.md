# Design

## Context

This is a new project with no code yet (see proposal.md, "Why"). The project config sets the constraints: TypeScript in strict mode, Vite, Vitest, running in desktop browsers, a Windows-friendly toolchain, and game logic that can be tested without a browser. The behaviour itself is defined in the four specs under `specs/`. This document covers only how the code is organised to deliver it.

## Goals / Non-Goals

**Goals:**
- A structure where every rule in the specs (movement, waves, shield, scoring, collisions) can be unit-tested by calling plain functions, with no DOM and no canvas.
- Simulation that is deterministic: the same inputs and the same random seed always give the same game. That keeps tests repeatable.
- A layout that later changes (more power-ups, enemy types, sound) can extend without restructuring.

**Non-Goals:**
- An entity-component-system framework or a generic engine layer. Plain arrays and functions are enough at this size.
- Rendering performance tuning. A few dozen circles per frame is trivial for Canvas 2D.

## Decisions

### 1. Plain Canvas 2D, no game library
We draw directly with the Canvas 2D API.
- *Alternative considered:* Phaser. It would add a large dependency and its own scene and physics model, which works against keeping logic as pure, testable TypeScript. We need only circles, text and a loop.
- We can revisit this if sprites, animation or tilemaps arrive later.

### 2. Pure simulation core plus thin browser shell

```
src/
  game/              ← pure TypeScript, no DOM access (unit-tested)
    constants.ts     arena size, speeds, radii, timings from the specs
    types.ts         GameState, InputState, Enemy, Pickup, Phase
    rng.ts           seeded random number generator (mulberry32)
    state.ts         createInitialState(), startRun()
    step.ts          step(state, input): advances one fixed 1/60 s tick
    player.ts, enemies.ts, powerups.ts, collisions.ts, scoring.ts
  input/keyboard.ts  turns keydown/keyup into an InputState
  render/render.ts   draws a GameState onto the canvas (reads it, never changes it)
  loop.ts            fixed-timestep loop driven by requestAnimationFrame
  main.ts            connects everything
```

- `step` changes the state it is given in place, for simplicity and to avoid creating objects every tick. Tests build a state, call `step`, then check the results.
- The game's phase (`start`, `playing`, `gameover`) is a field in `GameState`, and `step` handles moving between phases. The Space/Enter press reaches `step` as an "action pressed this tick" flag, so the start and restart logic can be tested too.
- *Alternative considered:* classes with methods on each entity. They work, but they mix state with behaviour and make snapshot-style test assertions harder.

### 3. Fixed timestep at 60 Hz with an accumulator
The loop adds up the real time that has passed and runs `step` once per 1/60 s that fits. Game timers count whole ticks, not fractional seconds, so rules like "score is 250 when wave 2 begins" hold exactly without floating-point drift.
- Each frame's elapsed time is capped at 250 ms, so a stall can't cause a burst of catch-up steps.
- On `visibilitychange` to hidden, the loop pauses. When the tab is visible again it resets its clock. Together these meet the "Same speed on every display" requirement.
- *Alternative considered:* a variable `dt`. It is simpler, but collisions and movement would vary with frame rate and tests would be harder to make repeatable.

### 4. Seeded randomness passed in
All randomness (spawn points, pickup positions) comes from an RNG stored in `GameState`. `main.ts` seeds it from `Date.now()`, and tests pass a fixed seed.

### 5. Keyboard by physical key
Input uses `KeyboardEvent.code` (`KeyW`, `ArrowUp`, `Space`…), so WASD sits in the same place on non-QWERTY layouts.
- `preventDefault` is called on the arrow keys and Space so the page doesn't scroll.
- All keys are released on `blur`, so a key can't get stuck held down after switching windows.

### 6. Fixed logical arena, scaled to fit
Game logic always works in 960×640 arena units.
- The canvas is scaled with CSS to fit the window while keeping its aspect ratio, and its backing size is multiplied by `devicePixelRatio` so it stays sharp.
- The HUD and screen text are drawn on the same canvas, so no DOM overlay is needed.

### 7. How spawn points are picked
To spawn an enemy, the code picks a random point on the arena edge and checks it is at least 200 units from the player. If not, it tries again, up to 20 times.
- With a 960×640 arena there is always plenty of edge outside a 200-unit radius, so the retries are effectively always enough.
- The last attempt is used anyway, as a guard against an infinite loop.
- Pickups use the same approach (150 units from the player, inset from the walls by the pickup radius of 10).

## Risks / Trade-offs

- **The game may not be fun with the starting numbers** (speeds, wave length, counts). → All the numbers live in `constants.ts`. Tuning them is a spec change, made through a follow-up OpenSpec change.
- **Clearing a wave all at once can look abrupt.** → Accepted for this first version. A later change can add spawn and despawn effects.
- **Fast enemies could pass through the player between ticks.** → At most 210 units/s ÷ 60 ≈ 3.5 units per tick, far less than the combined radius of 26, so this can't happen at current speeds.
- **Changing state in place makes accidental sharing possible.** → The renderer only reads the state. Only `step` and `state.ts` write to it.
