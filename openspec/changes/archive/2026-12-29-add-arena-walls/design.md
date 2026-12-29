# Design

## Context

- **Arena:** 960×640 units, simulated at 60 ticks per second, fully deterministic from `state.rng`.
- **Wave start:** `advanceWave` bumps `state.wave` and calls `spawnWave`, which removes the previous wave's enemies, shooters and boss and spawns the new ones at the arena edges. Shots in flight stay. `startRun` also calls `spawnWave` for wave 1.
- **Movement today:** enemies, shooters and the boss move straight at the nearest active player (`moveEnemies`, `updateShooters`, `updateBoss`). Players are clamped per axis to the arena (`movePlayer`).
- **Bullets** use a swept test along this tick's path (`firstTargetOnPath`), so fast bullets never skip a target. Boss and shooter shots move in `updateBoss` and `updateShooters`.
- **Grenades** explode in `updateGrenades` through `explode`, which uses centre distance ≤ 120.
- **Pickups** spawn through `randomArenaPoint` plus a retry loop for distance from players.
- **Groups:** snapshots carry the whole state except `rng`.
- **Replays:** `coop.test.ts` holds fixed-seed replays (`WAVES_1_2`, `RECORDED_RUN`) that reach wave 4.

## Goals / Non-Goals

**Goals:**
- Random, fair wall layouts on waves 2, 5, 8 and so on, lasting that wave only.
- Nothing passes through walls: players, enemies, shooters, the boss, every kind of shot, and grenade blasts.
- Enemies route around walls and are never trapped.
- Deterministic logic with no browser APIs, cheap enough for the server's 60 Hz loop with several groups.

**Non-Goals:**
- Destructible or moving walls.
- Walls on other waves.
- Changing where enemies spawn.
- Auto-fire or shooters reasoning about line of sight.

## Decisions

### 1. Walls in the state
`GameState.walls: Wall[]`, where `Wall` is `{ x, y, w, h }`: an axis-aligned rectangle with its top-left corner at `x, y`.
- `startRun` empties it.
- `spawnWave` sets it at the end: a new layout on a wall wave, `[]` otherwise.

`isWallWave(wave) = wave % 3 === 2`. Generation runs **after** the boss spawn, as the last random draws of the wave. That keeps the draws for enemies, shooters and the boss the same as today, so wave 1 replays exactly.

### 2. Generation (`generateWalls(state)` in `walls.ts`)
1. **How many:** 4 + ⌊rng·3⌋ walls (4–6).
2. **Each try** (up to `WALL_ATTEMPTS = 500` per wall; 30 or even 100 sometimes left a crowded boss wave with only 3, while 500 gave 4–6 on all of 3000 seeds tried and costs well under a millisecond once per wall wave):
   - **Orientation:** horizontal if rng < 0.5.
   - **Size:** length 120 + rng·140; thickness 20.
   - **Position:** uniform, so the rectangle lies inside `[100, 960−100] × [100, 640−100]`.
3. **A try is accepted when:**
   - the rectangle-to-rectangle gap to every placed wall is ≥ 100;
   - for every active player, enemy, shooter, the boss and the pickup, the distance from its centre to the rectangle is ≥ its radius + 40.
4. **No room:** a wall with no accepted try is skipped, which gives fewer walls.

**Why this is always reachable:**
- Every wall is a single bar.
- Bars are ≥ 100 apart and ≥ 100 from the edges.

So no group of walls can close off a region, and every gap is wider than the boss (diameter 80). A unit test checks this over many seeds with the path field from decision 5.

### 3. Collision helpers
- **`distanceToRect(p, wall)`:** clamps `p` into the rectangle and measures to that point.
- **`pushOutOfWalls(p, r)`:** for each wall the circle overlaps, moves `p` out along the vector from the closest point. When the centre is inside the rectangle, it moves out along the shortest axis instead.
  - Called after every move of a player, enemy, shooter or boss.
  - For players this gives sliding: a move into a wall is undone only along the wall's normal.
  - The arena clamp for players still comes first.
- **`wallHitT(a, b, r)`:** the earliest fraction t ∈ [0,1] at which a circle of radius `r` moving from `a` to `b` touches any wall, or `Infinity`. It uses the slab method on each rectangle grown by `r`. Corners are treated as square, which is up to `r·(√2−1)` too generous at corners: negligible for 4-unit bullets and fine for movement.
- **`clearLine(a, b, r = 0)`:** `wallHitT(a, b, r) === Infinity`.

### 4. Shots
- **Bullets:**
  1. `updateBullets` computes `tWall = wallHitT(from, to, BULLET_RADIUS)`.
  2. `firstTargetOnPath` takes a `maxT` and ignores targets at or beyond it.
  3. After resolving hits, a bullet with `tWall` finite is removed, piercing ones included. Cannon bullets are bullets, so they are covered.
- **Boss shots and shooter shots:** after moving, a shot whose path this tick has a finite `wallHitT` (using its radius) is removed. Shooter shots use their head point and radius 0.

### 5. Getting around walls (`pathField` in `walls.ts`)
- **Grid:** `PATH_CELL = 20`, 48 × 32 cells.
- **Size classes:** two, by mover radius: `small` (r = 18, the largest enemy tier; also used for shooters) and `boss` (r = 40). A cell is open for a class if its centre is at least `r` from every wall rectangle and at least `r` inside the arena.
- **The field:** a multi-source Dijkstra (8 neighbours, diagonal steps cost √2, allowed only when both orthogonal neighbours are open) from the cells of all active players. It gives every open cell its walking distance to the nearest player.
- **Cost:** at most 1536 cells. A small binary heap is used, and the field is computed lazily: at most once per class per tick, only on wall waves, and only when some mover has no clear line.
- **Moving:**
  - **Clear line** (`clearLine(mover, target, r)`) **to its usual nearest target:** moves exactly as today, straight. With no walls, that is always the case, so behaviour and replays off wall waves are unchanged.
  - **Otherwise:** from its cell (or the nearest open cell, if it sits in a blocked one next to a wall), it steps toward the centre of the open neighbour with the lowest distance, at its normal speed, then `pushOutOfWalls`.

  "Nearest player" for a blocked mover is therefore the nearest *by the way around*. That is a small, sensible reading of the spec, noted here.
- **Edge case:** with no reachable player cell, which can't happen given decision 2, the mover moves straight as today.

### 6. Grenades
- **Landing:** `grenadeTarget` computes the landing point as today. If it is inside a wall, the landing point becomes `from + (to − from) · (t − ε)`, where t is the entry fraction `wallHitT(thrower, target, 0)` on that wall. That is just outside the wall on the thrower's side.
- **Blast:** `explode` also needs `clearLine(at, target.centre)` for enemies, shooters, shots and the boss. The boss's reach test stays "edge within 120".
- Grenades in flight ignore walls (they're lobbed). The arc is drawing only.

### 7. Pickups
The spawn retry loop also rejects points whose distance to a wall is less than `PICKUP_RADIUS + 10`. If every attempt fails, the final point is pushed out with `pushOutOfWalls`. That still keeps one random draw per attempt, as today.

### 8. Drawing
- **Tile:** a `wall` frame, 10×10 pixels (20 units, one wall thickness), in `generate-sprites.mjs`. It is a stone-brick tile in the border's blue-greys. Its palette letters are new and unused: the earlier grenade sprites taught that a letter clash silently recolours another sprite. A sheet test checks that the tile is mostly grey-blue and that all old frames are unchanged.
- **In the renderer:** a `walls` container sits between the floor and the world layer, holding one `TilingSprite` per wall at world scale. It is rebuilt only when the walls change, compared by a key string, so groups and solo don't rebuild every frame.

### 9. Replays
Walls on wave 2 add random draws and change enemy paths from wave 2 on. So `WAVES_1_2` (which stops at the end of wave 2) and `RECORDED_RUN` (which reaches wave 4) are re-recorded. First, a probe checks that the state at the last tick of wave 1 is identical before and after. Their comments are updated to say why.

Outcome: wave 1 ends identically. On wave 2 the script's player walks into the walls and is caught, so both recordings now end there (tick 726), and the full replay no longer reaches the shooter waves. Shooters, the boss and walls on later waves stay covered by their own unit tests and the seeded wall-wave runs in `walls.test.ts`.

## Risks / Trade-offs

- **Square-cornered sweeps** make wall corners slightly "fat" for movers, by at most 7 units for the biggest enemy. That's not noticeable, and the code is much simpler.
- **Grid paths look a bit stepped** around corners. Clear-line movement takes over as soon as the corner is passed, which smooths most of it.
- **Server cost:** two Dijkstras over 1536 cells, only on wall waves, only when needed. The design expects well under 1 ms per tick, and the check task measures it.
- **Cover:** a player can hide from shooters behind walls. That's intended (shots stop at walls), and shooters still walk around to them.
- **Auto-fire** keeps targeting the nearest enemy even behind a wall, wasting shots. It's accepted for now and listed out of scope.
