# Design

## Context

- **Pickups:** `powerups.ts` spawns one pickup at a time. `chooseKind` picks with one `nextRandom` call over the eligible kinds. Shield is left out while *every* active player is shielded, which is how "the player" reads in groups. `collect` applies the effect to the first active player touching the pickup.
- **Input:**
  - Shop keys are one-tick press flags on `InputState` (`buy1`…`buy5`). The keyboard sets them on keydown (not on repeat).
  - In groups the server keeps them between ticks through `ONE_TICK_FLAGS` in `server/session.ts`.
  - `sanitizeInput` copies the flags listed in `INPUT_FLAGS` in `src/net/messages.ts`.
- **Aiming:**
  - `mouse.ts` ignores touch pointers, so on phones `input.aim` is null unless a mouse was used.
  - Touch aiming comes through `input.aimDir` (the aim stick) or auto-fire, which sets `aimDir` before `updateAim`.
  - `m.aimDir` always holds the current aim direction.
- **Damage:**
  - Bullets add one to `state.hits` per point of damage (tier, shooter hp, or boss hp). The score is `hits × 25` plus time, wave and boss bonuses.
  - `damageBoss` kills the boss at 0 hp.
- **Groups:** snapshots carry the whole state except `rng`, so new state fields reach browsers with no message changes.

## Goals / Non-Goals

**Goals:**
- A grenade pickup.
- Holding up to 3 grenades.
- Throwing with key 1 or a touch button.
- A blast that clears enemies and shots in 120 units and hurts the boss without killing it.
- Deterministic, unit-testable logic, working the same in solo and groups.

**Non-Goals:**
- Buying grenades in the shop.
- Friendly fire.
- Grenades that bounce or collide in flight.
- A grenade killing the boss.
- Rebinding the key.
- Sound.

## Decisions

### 1. State
- **`Member.grenades: number`** (0–3), set by `createMember` and reset to 0 for every member in `startRun`.
- **`GameState.grenades: ThrownGrenade[]`**, where a `ThrownGrenade` is `{ x, y, fromX, fromY, toX, toY, ageTicks }`. `x`/`y` is the current ground position, interpolated in a straight line.
- **`GameState.blasts: Blast[]`**, where a `Blast` is `{ x, y, ageTicks }`. Blasts are kept for `BLAST_SHOW_TICKS = 20` so renderers in solo and groups can draw the ring. They have no effect on play.
- `startRun` empties both lists.

These all live in the state, so they reach group browsers in snapshots.

### 2. Input
- **`InputState.grenade: boolean`:** a one-tick press flag. It is added to `NO_INPUT`, to `INPUT_FLAGS` (sanitize) and to `ONE_TICK_FLAGS` (server), like `buy1`.
- **Keyboard:** `Digit1`/`Numpad1` sets both `buy1` and `grenade`. `step` reads `buy1` only in the shop and `grenade` only while playing, so the key does the right thing in each phase. Key repeat is ignored, so holding 1 throws once.
- **Touch:** a new DOM button in `src/ui/grenadeButton.ts`, made like `autoFireButton.ts`. Its tap sets a pending `grenade: true` that `main.ts` merges into the next tick's input, the way shop taps are merged. Buttons count as typing targets, so a tap on it never starts a stick.

### 3. Throwing (`grenades.ts`, `throwGrenade(state, input, m)`)
Called for each active member right after `fire` in the playing step. If `input.grenade && m.grenades > 0`, the grenade is thrown and lands as follows:

- **A cursor position is known, and the aim stick and auto-fire are not in use** (`input.aim && !input.aimDir && !input.autoFire`): it lands toward the cursor, at the cursor's distance capped at `GRENADE_MAX_RANGE = 300`. With the cursor exactly on the player, it lands at the player.
- **Otherwise** (touch, or no cursor yet): it lands `GRENADE_TOUCH_RANGE = 200` units along `m.aimDir`.
- The landing point is clamped into the arena.
- The member's count drops by one, and a `ThrownGrenade` is pushed with `ageTicks = 0`.

### 4. Flight and blast (`updateGrenades(state)`)
Runs in `step` right after `updateBullets`. Blast kills are therefore counted before `updateScore`, and enemies cleared this tick can't touch a player in `resolveEnemyCollisions`.

Each tick:
1. Old blasts age, and are dropped after 20 ticks.
2. Each grenade's age goes up by one. Its position is interpolated from `from` to `to` over `GRENADE_FLIGHT_TICKS = 30`. At 30 it explodes and is removed.
3. **The blast,** at the landing point with radius `GRENADE_BLAST_RADIUS = 120`:
   - **Enemies** with centre distance ≤ 120 are removed, adding `tier` to `hits`.
   - **Shooters** with centre distance ≤ 120 are removed, adding `hp` to `hits`.
   - **Boss shots and shooter shots** with position within 120 are removed.
   - **The boss,** if its centre is within `120 + BOSS_RADIUS`: `applied = min(GRENADE_BOSS_DAMAGE = 10, hp − 1)`, then `hp −= applied` and `hits += applied`. It never calls `damageBoss`, so no kill bonus and no early wave end.
   - A `Blast` is pushed.

   Players are not touched. A blast that clears the last enemy lets `shortenClearedWave` shorten the wave, as a bullet kill does.

Grenades still in flight when the run ends are cleared by the next `startRun`. The shop draws no world, so they don't show.

### 5. Pickup kind
`PickupKind` gains `'grenade'`. The eligible list is `['shield', 'rapidFire', 'speed', 'grenade']`:
- Shield is removed while every active player is shielded, as today.
- Grenade is removed while every active player holds 3.

There is still one `nextRandom` call, but over up to 4 kinds, so the same seed now gives different pickups. `collect` does `grenades = min(3, grenades + 1)`.

### 6. Replays
The fixed-seed recordings in `coop.test.ts` (`WAVES_1_2`, `RECORDED_RUN`) could have changed with the pickup kinds. In the implementation they did not. On seed 42 the scripted player never collects a pickup: all three expire. The kind still costs exactly one `nextRandom` call. So nothing that the recordings check moves, and they stay as they were, still guarding everything else.

### 7. Drawing
- **Sprites:** `generate-sprites.mjs` gains `pickup-grenade`, a 10-pixel (20-unit) olive grenade with a pin, distinct from the other three, and `grenade`, a 5-pixel thrown grenade. Then `npm run sprites` regenerates the sheet. The pickup ring colour for grenades is a lime green (`#c8e05a`), also used for the HUD line.
- **In flight:** drawn at its ground position, lifted by a small arc for looks only: `y − sin(π·t)·24`.
- **Blast:** an expanding ring from 20 to 120 units over 20 ticks, fading out, drawn in the world graphics layer (warm orange-white).
- **HUD:** `grenadeCount` in `hud.ts`. `ui.ts` draws "Grenades N" under the shield line, above the boosts, only when N > 0.
- **Start screen:** `prompts.ts` adds "  ·  Grenade: 1" to the keyboard help line. The touch help is unchanged, because the button explains itself.

### 8. Touch button
"Grenade ×N", at the bottom right of the arena (right 1.25em, top 86%), sized like the auto-fire button. It shows only in touch mode, during a run, while the viewed player is active and holds grenades. The aim stick floats wherever the right thumb lands, so a fixed corner button doesn't block it.

## Risks / Trade-offs

- **Replays.** They didn't need re-recording (decision 6). A later change that makes the scripted player collect a pickup would change them.
- **Key 1 does two jobs.** The phases never overlap, so a press can't both buy and throw. A press in the last tick of a run does nothing in the shop, because shop input starts after the start guard.
- **The blast measures from enemy centres,** a little smaller than the drawn ring for big enemies. It's simple, and the ring is drawn at the true 120.
- **Strong late game.** Three grenades can clear a crowded wave. The 1-in-4 pickup chance, the 7 s pickup lifetime and losing grenades at run end keep this in check. The numbers are constants and easy to tune after the play-test.
