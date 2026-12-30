# Design

## Context

- **Walls:** `state.walls` holds the map's walls plus random wave walls. One list is used for:
  - movement (`pushOutOfWalls`);
  - pathing (`pathField`, whose caches are keyed by the array and its layout);
  - every kind of shot (`wallHitT`);
  - grenade lines (`clearLine`) and pickups.
- **Targets:**
  - enemies chase `nearestActive(state, p)`;
  - shooters and the boss aim at it;
  - the path field's sources are the active players' cells.
- **Consumables:** grenades and lasers live on `Member` (`grenades`, `lasers`) and are reset at run start. Progress (`Progress`) is the shared wallet and upgrades; solo saves it through `progressStore.ts`.
- **Shop:**
  - keys 1–5 buy (`buyUpgrade`); `stepMemberShop` handles the layout popup, reset and ready;
  - the pause shop is `phase === 'playing' && paused` (`inShopScreen`);
  - the rows are drawn at `ROW_Y` (5 rows), with the cannon hint, prompt and reset hint under them.
- **Input:** one-tick flags go in `INPUT_FLAGS` and `ONE_TICK_FLAGS`. Key 1 sets `buy1` and `grenade`; key 2 sets `buy2` and `laser`. Fresh mouse presses use `pointerDown` against `m.pointerWasDown`.

## Goals / Non-Goals

**Goals:**
- Turrets and built walls fit the existing systems without a second collision or pathing engine.
- Runs where neither is used stay bit-identical, so the replays don't change.
- Deterministic and server-authoritative in groups.

**Non-Goals:**
- Selling, repairing, or upgrading turrets and walls.
- Turrets affecting spawns.
- Walls between runs.

## Decisions

### 1. State
- **`Turret`:** `{ x, y, hp, owner, cooldownTicks, bossTouchTicks }`, held in `state.turrets: Turret[]`.
- **`BuiltWall`:** a `Wall` plus `{ hp, owner }`, held in `state.builtWalls: BuiltWall[]`.
  - The array is replaced, never mutated in length, whenever a wall is added or removed. HP changes mutate the object, since geometry doesn't change.
- **`Member`:**
  - `turrets: number` (group holding);
  - `placing: 'turret' | 'wall' | null`;
  - `wallVertical: boolean`.
- **Solo holding:** `Progress.turrets: number`, so it is saved. The accessors `heldTurrets(state, m)` and `setHeldTurrets` read and write `progress.turrets` in solo and `m.turrets` in a group.
- **Run start:** `startRun` clears `turrets` and `builtWalls`, and every member's `placing`.

### 2. Obstacles: one derived list
- **`blockers(state)`** returns `state.walls` when `builtWalls` is empty. Otherwise it returns `[...state.walls, ...builtWalls]`, memoised on the pair of array identities so the path caches stay warm.
- **Uses `blockers`:**
  - player, enemy, shooter and boss movement (`pushOutOfWalls`, `chaseStep`, `clearLine` in chasing);
  - the path field and open cells;
  - spawn and pickup clearance;
  - turret and wall placement checks.
- **Uses `state.walls` only:** player bullets, turret bullets, and grenade landing and blast lines. These pass through built walls, as the spec requires.
- **Enemy shots** test `state.walls` (removed, as today), then built walls: removed, and 1 HP to the wall. Then turrets: circle overlap, removed, and 1 HP.
- **Why:** with no built walls, every function sees exactly today's array, so the replays don't change.

### 3. Targets: players and turrets
- **`nearestTarget(state, p)`** returns the nearest of the active players and standing turrets. It replaces `nearestActive` in enemy chasing, shooter aim, and boss chase and aim.
- **Path field:** its sources become the players' and turrets' cells. The key includes the turret cells, so it changes only when a turret is added or removed.
- **Spawning:** `distanceToNearestActive` and the views are unchanged (players only). The spawn detour rule uses `walkDistance`, which now measures to the nearest target. A spot near a turret is acceptable, since the enemy has a short way to *something*.
- **No turrets:** `nearestTarget` is `nearestActive`, so there is no change.

### 4. Turret behaviour (`turrets.ts`, run after the boss and before bullets)
- **Firing:**
  - `cooldownTicks` counts down; at 0, the turret picks the nearest enemy, shooter or boss within 350 units with `clearLine(state.walls, turret, target)`;
  - it pushes a normal bullet (damage 1) from its edge toward the target and resets the cooldown to 60;
  - with no target it stays at 0, ready.
  - Bullets are ordinary bullets, so hits, scoring and piercing need no changes.
- **Contact:**
  - each close-combat enemy overlapping a turret (radii summed) is removed, and the turret loses 1 HP;
  - the boss overlapping a turret: `bossTouchTicks++`, and every 30 ticks the turret loses 1 HP;
  - turrets at 0 HP are removed.
- **Order:** contact runs before `resolveEnemyCollisions`, so an enemy that reaches a turret first doesn't also hit a player.

### 5. Placing a turret
- **Keyboard:** the `turret` flag (key 3, together with `buy3`) during a run, not paused, toggles `m.placing = 'turret'`, but only if the member holds one.
  - While placing, the one-tick `place` flag puts a turret at `input.aim` (a map point) if `turretFits(state, p)`, and uses one held turret.
  - `close` (Esc) or `turret` again cancels.
- **Client:** `place` is set by `main.ts` on a fresh left-click while the viewer is placing, so the simulation needs no mouse rules.
- **Touch:** `turretTap` places at once at the first fitting point stepping back from 120 to 30 units along `aimDir` (every 10 units). If none fits, nothing is placed.
- **`turretFits`:** inside the map by radius 16, at least 16 from every blocker, and at least 32 from every other turret.

### 6. Buying and placing a wall
- **Buying:** in the pause shop, `buy7` charges 200, sets `m.placing = 'wall'` and `m.wallVertical = false`. It requires fewer than 2 standing walls owned by that member, and no other placement under way.
- **Each tick while placing:**
  - `rotate` (R together with `reset`, or right-click) flips `wallVertical`;
  - `place` at `input.aim` adds the wall if `wallFits`;
  - `close` refunds and cancels.
- **Resuming waits:** `placing === 'wall'` blocks that member's resume (solo) and ready presses (group), so a wall can't be left half-placed.
- **Aim:** `inputAim` returns map positions while the viewer is placing a wall, even though the run is paused.
- **Snapping:** the wall's top-left corner snaps to the 20-unit path grid, so it lines up with cells, and validity can be cached per snapped spot and orientation.
- **`wallFits`:**
  1. inside the map;
  2. at least 2 units from every blocker and turret;
  3. not overlapping any player, enemy, shooter or boss circle;
  4. connectivity: for both size classes, the open cells with the wall added must form no more connected regions than without it.

  The connectivity check runs a flood fill on the 144 × 96 grid, about 1 ms. The result is cached by snapped key and blocker layout, so drawing the ghost every frame is cheap.

### 7. Shop
- **Keys:** `buy6` and `buy7` come from keys 6 and 7.
- **Layout:** `ROW_Y` becomes 7 rows, 34 units apart from 244. The cannon hint moves under the Cannons row, and the prompt and reset hint go to 520 and 556. Taps map rows 6 and 7 to `buy6` and `buy7`.
- **Row text:** row 6 shows `Turret  held N/2  300 coins`, or MAX. Row 7 shows `Wall  placed N/2  200 coins`, "2/2 placed", or "pause only" in the shop after a run.
- **Reset:** `resetProgress` also sets the held turrets to 0. In solo the count lives in progress, so the reset covers it.

### 8. Input wiring
- **New flags:** `buy6`, `buy7`, `turret`, `turretTap`, `rotate`, `place`, all one-tick. They are added to `INPUT_FLAGS`, `ONE_TICK_FLAGS` and `sanitizeInput`.
- **Keyboard:** Digit3 also sets `turret`; KeyR also sets `rotate`; Digit6 and Digit7 set `buy6` and `buy7`. Esc is already `close`.
- **Mouse:** right-click sets `rotate`. The context menu is prevented over the game.
- **Placing:** `main.ts` sets `place` on a fresh left press while the viewer is placing. On touch, it sets it when the finger lifts during wall placement, using the finger's map point as the aim.

### 9. Drawing
- **Sprites:** new frames, `turret` (32 px) and `wall-built`, a tile tinted from the wall's palette. The existing frames must stay byte-identical (compare-sheets reports "0 differ").
- **Built walls** are drawn like walls, with the `wall-built` tile, and rebuilt when the layout key changes.
- **HP bars:** shown above any turret or built wall below full HP.
- **Ghosts:** a translucent green (fits) or red (doesn't fit) circle or rectangle at the snapped aim, for the viewer only.
- **Placement hint:** a line at the bottom of the screen, "Click to place · R / right-click: rotate · Esc: cancel", or for turrets "Click to place · 3 / Esc: cancel".
- **HUD:** "Turrets N" in the right column. The help line adds "Turret: 3".
- **Touch buttons:** `#turret` (above Laser, at top 66%), `#rotate-wall` and `#cancel-wall` (bottom centre, during wall placement only).

## Risks / Trade-offs

- **Pathing cost:** built walls change the blocker layout, so the open cells are rebuilt (about 5 ms per class) once per placement or destruction, then cached by layout. Turrets change the field's sources, which costs one rebuild per turret change.
- **Exploiting turrets:** turrets pull enemies away from players, which is intended. With 2 held and a 300-coin price, they can't be spammed without a big wallet.
- **Sealing in:** blocked by the connectivity rule. Walls can still narrow gaps, which is a tactic.
- **Group fairness:** walls and turrets have owners only for the 2-wall limit. Any member's enemies are drawn by anyone's turret.
- **Spec gap:** the boss chases turrets, but a turret placed inside a narrow gap may be unreachable for the boss's size. The boss then targets the nearest reachable target: the path field for the boss class has those sources, and an unreachable source simply doesn't pull.
