# Design

## Context

- **Saved progress.** `Progress` holds `sideGun: boolean` and `sideAngle: number`. `parseProgress` fills in a default for each new field when it is missing, and rejects the save when a field is present but invalid.
- **Side Gun.**
  - `fire()` pushes one Side Gun bullet on every 5th main shot, using `sideGunDir(aim, angle)`.
  - `turnSideGun` and the `turnLeft`/`turnRight` inputs (Q/E) turn it.
  - The shop draws it as row `[4]`.
- **Mouse.** `src/input/mouse.ts` reports only the cursor position, in arena units, as `aim`. Mouse buttons aren't read at all yet.
- **Shop logic.** `stepShop` handles one-tick key presses. The shop is the `'shop'` phase, and no game time passes in it.
- See proposal.md for the cannon rules and prices.

## Goals / Non-Goals

**Goals:**
- One list of cannon angles replaces the Side Gun fields, and older saves convert cleanly.
- The popup's rules (opening, closing, picking a dot, dragging, snapping, blocking other keys) all live in the pure simulation and are unit-tested. The browser layer only reports the cursor position, whether the mouse button is held, and which keys were pressed.

**Non-Goals:**
- A general UI or widget system. The popup is one hand-drawn screen.
- Touch-specific gestures. Pointer events cover mouse, pen and touch alike, but only mouse is tested.

## Decisions

### 1. `cannons: number[]` replaces `sideGun` and `sideAngle`

- `Progress.cannons` holds the angle of each owned cannon in degrees, so its length is the number owned (0–4). The default is `[]`.
- New cannons are appended with the next default angle from `CANNON_DEFAULT_ANGLES = [180, 90, 270, 45]`. Prices come from `CANNON_PRICES = [500, 750, 1000, 1250]`.
- `parseProgress` decides the cannon list like this:
  - if `cannons` is present, it must be an array of at most 4 valid angles, otherwise the whole save is invalid;
  - else, if `sideGun === true` and `sideAngle` is valid, the list is `[sideAngle]`;
  - else, if `sideGun` is present but isn't a boolean, or `sideAngle` is present but invalid, the save is invalid, as today;
  - otherwise the list is `[]`.
- The parsed `Progress` no longer has `sideGun` or `sideAngle`, so the next save writes the new format and the old fields disappear.
- *Alternative considered:* keep `sideGun`/`sideAngle` and add `extraCannons`. That means two places to read angles from, and the Side Gun has to be special-cased in firing, rendering and the popup forever.

### 2. Popup state lives in `GameState`, not in a new phase

- `GameState` gains `layoutOpen: boolean` and `dragCannon: number | null`. They aren't saved. `endRun` and `startRun` set `layoutOpen = false` and `dragCannon = null`.
- `stepShop` works like this:
  - when `layoutOpen` is false, C (with at least one cannon owned) opens the popup, and every other key works as today;
  - when it's true, only C/Esc (close) and the pointer are handled. The guard is checked before the other shop keys.
- *Alternative considered:* a new `'layout'` phase. That would duplicate "no time passes" and the shop rendering underneath, and every `phase === 'shop'` check would need a second case.

### 3. Pointer input: a held flag, with press detection inside the simulation

- `mouse.ts` adds `pointerdown` on the canvas and `pointerup`/`pointercancel` on the window, and reports `isDown()`. `main.ts` passes it in as `InputState.pointerDown` (held). The cursor is the existing `aim`.
- The simulation keeps `pointerWasDown` from the previous tick, and a *press* is `pointerDown && !pointerWasDown`. This keeps the browser code dumb and makes "press on a dot" and "release" testable with plain `InputState` sequences.
- The keyboard adds `layout` (KeyC) and `close` (Escape) as one-tick presses, and drops KeyQ/KeyE. `turnLeft`, `turnRight` and `turnSideGun` are removed.

### 4. Ring geometry and snapping (pure functions in `shop.ts`)

- Constants: `LAYOUT_CENTER = (480, 330)`, `LAYOUT_RING_RADIUS = 150`, `LAYOUT_DOT_RADIUS = 16` and `LAYOUT_PICK_RADIUS = 24`.
- In the popup the aim points straight **up**. So a cannon at angle θ, measured clockwise from the aim, sits at `(cx + R·sin θ, cy − R·cos θ)`.
- `angleAt(cursor)` returns `atan2(dx, −dy)` in degrees, normalised to 0–360, which is clockwise from up.
- `snapCannonAngle(a)`:
  - rounds to the nearest 15°, wrapping 360 to 0;
  - if the result is 0, returns 15 when `a < 180` (the cursor is right of the arrow) and 345 otherwise.
- **Pressing:** a press picks the dot nearest the cursor within `LAYOUT_PICK_RADIUS`, or none.
- **Dragging:** while the button is held, `cannons[dragCannon] = snapCannonAngle(angleAt(cursor))` every tick, so the dot follows the cursor live.
- **Releasing:** on release, `dragCannon = null`, and `progressRevision` is bumped once if any angle changed during the drag. That gives one save per drag, not one per tick.

### 5. Firing

- `fire()` loops over `progress.cannons` on every 5th main shot and pushes a damage-1 bullet along `sideGunDir(aim, angle)` for each. The function is renamed `cannonDir`.
- The order of bullets is cannon 1 first, so tests can index them.

### 6. Rendering

- **Shop row [4]:** `Cannons  2/4   next 1,000 coins`, `MAX` when all 4 are owned, and `C: cannon layout` under the rows while at least one is owned.
- **Popup:** a dimmed backdrop and a panel, titled "Cannon layout", with this content:
  - the ring, with the player circle in the centre and an aim arrow at the top labelled "aim";
  - a numbered dot for each cannon, drawn in the cannon aim-line colour; the dragged dot is drawn brighter;
  - under each dot, its angle;
  - the footer "Drag a cannon to move it · C / Esc: close".
- **During a run:** one faint aim line per cannon, as the Side Gun has now.

## Risks / Trade-offs

- **Losing a drag if the page closes mid-drag.** The angle is in memory but not saved until release. That's acceptable, since a drag takes under a second.
- **Overlapping dots.** When cannons share an angle, the nearest-dot pick grabs one of them, the lowest index on a tie. The player can drag it away to reach the others, and the numbers make it clear which is which.
- **Cursor outside the canvas.** `aim` keeps its last position over the canvas, so dragging past the edge freezes the dot at the last angle until the cursor comes back. `pointerup` on the window still ends the drag.
- **Breaking Q/E.** Anyone used to Q/E loses it. The shop hint for C replaces it.
