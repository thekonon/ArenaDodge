# Design

## Context

Touch mode sends the sticks to the simulation as `InputState.move`, `aimDir` and `fire`. `updateAim` and `fire` in `src/game/shooting.ts` run per member in `step.ts`. In a group, `sanitizeInput` (`src/net/messages.ts`) cleans each input and `GroupSession.setInput` keeps held flags until the next input. The client (`src/main.ts`) sends `tracker.controls().aimDir` during a run. That value is the *last* aim, kept after the thumb lifts, so today `aimDir` is never null once the stick has been used. The start screen is a DOM lobby over the canvas. The shop is drawn on the canvas, and its taps are mapped by `shopTapAction`. The Leave group button is a DOM button sized with the canvas.

## Goals / Non-Goals

**Goals:**
- Auto-aim and fire decided inside the pure simulation, so it is unit-tested and correct in groups.
- A per-device setting, toggled from the start screen and the shop, in touch mode only.
- The aim stick still overrides auto-aim.

**Non-Goals:**
- Auto-fire with a keyboard and mouse, target leading, range limits, an in-run toggle.

## Decisions

### 1. A held `autoFire` input flag
`InputState` gains `autoFire: boolean`, set to false in `NO_INPUT`. It joins `INPUT_FLAGS`, so `sanitizeInput` accepts only `true`. The session holds it like the keys: it is not a one-tick flag. Old clients that omit it get false.
*Alternative:* aim on the client from the snapshot and send `aimDir` plus `fire`. That needs no protocol change, but in a group it aims at enemy positions about one snapshot old, and the rule couldn't be tested in the simulation.

### 2. Target choice in the simulation
`autoTarget(state, m)` in `shooting.ts` returns the nearest of `state.enemies` and `state.boss`, by distance between centres, or null. On a tie it keeps the first found: enemies in array order, then the boss. Before `updateAim` and `fire`, `step.ts` builds the member's shooting input with `withAutoFire(state, input, m)`:
- **Manual aim:** if `input.aimDir` is set and non-zero, the input is returned unchanged.
- **Auto-fire on, with a target:** if `input.autoFire` is set and there is a target, the result has `aimDir` pointing from the member to the target and `fire: true`. At zero distance it keeps the current aim.
- **Otherwise:** the input is returned unchanged, so with no target nothing fires unless Space is held.

The fire cooldown, Rapid Fire, piercing and cannons are untouched, because the result goes through the existing `fire()`.

### 3. The client sends the aim stick only while pushed, when auto-fire is on
Auto-aim takes over only when `aimDir` is null, so with auto-fire on `main.ts` sends `aimDir` only while `controls.fire` is true (the stick is pushed beyond its dead zone). When the stick is released, `aimDir` becomes null and auto-aim takes over again. With auto-fire off nothing changes. `autoFire` is sent as true only in touch mode, during a run, with the setting on.

### 4. Setting storage
New `src/storage/settingsStore.ts` provides `loadAutoFire(storage)` and `saveAutoFire(storage, on)`, using the key `arena-dodge.autofire.v1` with the value `'1'` or `'0'`. Like `progressStore`, a null or throwing storage means off, and saving fails quietly.

### 5. A DOM toggle button
New `src/ui/autoFireButton.ts` (`createAutoFireButton(stage, canvas, initial, onChange)`) builds `<button id="auto-fire">`. It is styled like Leave group, sized with the canvas (1em = 16 arena units), and placed at the top right of the arena. Its label is "Auto-fire: on" or "Auto-fire: off", and a click switches it and calls `onChange`. `main.ts` shows it when the game is in touch mode and either the start screen is shown or the phase is the shop with your cannon layout popup closed. The arena's top right is empty on both screens.
`createTouch` ignores pointers that start on a `button` as well as typing targets. That way tapping the button, or a lobby button, is never also a canvas tap.

### 6. Help line
`prompts(touch, autoFire = false)` returns the auto-fire help line when both are true. The start screen passes the setting.

## Risks / Trade-offs

- **Auto-fire is strong.** It never misses a stationary target, which makes touch play easier than desktop. That is acceptable for an opt-in option meant to help players on phones. Fire rate and damage are unchanged.
- **Aim can swing suddenly.** Aiming at the nearest target's current position may flip when two enemies are about equally close. Bullets are fast and enemies are close, so this is acceptable, and target leading is left out of scope.
- **Mixed builds.** A group server running an older build drops `autoFire` and the player just doesn't fire. Server and client ship together, so this only happens with a stale page.
