# Design

## Context

Enemies are `{x, y, tier}` in `state.enemies`. The tier is both the number of hits left and the size and colour of the enemy. `spawnWave` (`src/game/enemies.ts`) fills a wave from the seeded RNG, and `moveEnemies` chases the nearest active player. Bullets hit enemies and the boss through `firstTargetOnPath` and `updateBullets` (`shooting.ts`). `collisions.ts` resolves contact with enemies, the boss and `bossShots`, including shield absorb. `autoTarget` (auto-fire) picks the nearest of enemies and boss. Rendering (`src/render/render.ts`) draws sprites from the generated sheet (`scripts/generate-sprites.mjs`, re-run with `--force`), and also draws aim lines with a Pixi `Graphics`. Groups get the full state as JSON snapshots (`toSnapshot` drops only `rng`), so new state fields reach clients with no protocol change. `coop.test.ts` pins a recorded solo replay with seed 42 that reaches wave 4.

## Goals / Non-Goals

**Goals:**
- Shooters and their shots as plain data in the pure simulation, unit-tested, and deterministic from the seed.
- Waves 1–2 unchanged, draw for draw.
- A shot that reads as light: a glow, not a flat sprite.

**Non-Goals:**
- Ranged AI (keeping distance, leading aim), shot spreads, shootable shots.

## Decisions

### 1. Separate `shooters` and `shooterShots` lists
`GameState` gains `shooters: Shooter[]`, where a shooter is `{x, y, hp, shotTicks}`, and `shooterShots: ShooterShot[]`, where a shot is `{x, y, vx, vy}`. Both start empty and are cleared by `startRun`.
*Alternative:* a `kind` field on `Enemy`. That overloads `tier`, which is both hits and size, and every `state.enemies` user would need a branch. Separate lists keep close-combat code untouched, and the few places that must see "all enemies" get a small helper.

### 2. Spawning
In `spawnWave`, with total `T = enemyCountForWave(N, P)`:
- **Count:** `S = N >= 3 ? max(1, floor(T/4)) : 0` shooters, plus `T − S` close-combat enemies.
- **Order:** close-combat enemies first, using the same draws as now, then the shooters, then the boss as now.
- **Each shooter:** a spawn point from `spawnPointAwayFromPlayers` with radius 14, `hp = shooterHitsForWave(N) = min(4, 1 + floor((N−3)/4))`, and a first shot after `60 + floor(rng × 121)` ticks, so between 1 and 3 seconds.

Waves 1–2 make the same draws as today. From wave 3 the run differs, so the recorded replay changes (§7). `spawnWave` also clears `shooters`, but not `shooterShots`, which keep flying like boss shots. `shortenClearedWave` treats the wave as cleared only when both enemy lists are empty and there is no boss.

### 3. Movement and firing
New `src/game/shooters.ts` with `updateShooters(state)`, called in `step.ts` right after `moveEnemies`:
- **Movement:** each shooter moves toward `nearestActive` at `0.6 × enemySpeedForWave(N)`, using the same step as `moveEnemies`.
- **Firing:** each shooter counts `shotTicks` down. At 0 it pushes a shot with velocity `150 × unit(target − shooter)` from its centre (at zero distance it fires straight down), then resets to 180 ticks.
- **Shots:** after that, each shot moves by `v × DT` and is removed once its tail is fully outside the arena.

Constants: `SHOOTER_SPEED_FACTOR = 0.6`, `SHOOTER_RADIUS = 14`, `SHOOTER_SHOT_INTERVAL_TICKS = 180`, `SHOOTER_FIRST_SHOT_MIN_TICKS = 60`, `SHOOTER_FIRST_SHOT_MAX_TICKS = 180`, `SHOOTER_SHOT_SPEED = 150`, `SHOOTER_SHOT_LENGTH = 16`, `SHOOTER_SHOT_HALF_WIDTH = 1.5`, and `SHOOTERS_FROM_WAVE = 3`.

### 4. Bullets, contact and auto-fire
- **Bullets:** `firstTargetOnPath` also checks shooters, with radius 14. A hit takes `min(damage, hp)` from the shooter, adds that to `state.hits` (score), spends that much damage, and removes the shooter at 0. Piercing works as with tiers.
- **Contact:** `resolvePlayer` checks shooter bodies right after enemies, with the same rule: the shield removes the shooter. Shooter shots come after boss shots: a shot touches when `closestOnSegment(player, tail, head).dist < PLAYER_RADIUS + 1.5`, where tail = head − unit(v) × 16, and the shield removes the shot. `closestOnSegment` moves to `math.ts` so both files can use it.
- **Auto-fire:** `autoTarget` includes shooters.

### 5. Shooter sprite
- **The sprite:** the generator gains a `shooter` sprite, a 14×14 pixel purple body with a dark "barrel" eye, using new palette entries (for example `V: '#9b5cff'` and `v: '#5a2d9e'`) and the existing outline colour.
- **The hit dots:** a `pip` sprite, 2×2 white pixels, drawn under the shooter, one per hit left, centred, 4 units apart, when `hp ≥ 2`.
- **Regenerating the sheet:** run `npm run sprites -- --force`. The packed positions in `sprites.json` may shift; frames are looked up by name, so that's harmless. Check with `git diff` that the existing frames' pixels are unchanged, by comparing a headless screenshot before and after.

### 6. The glowing shot
The glow is drawn with a dedicated Pixi `Graphics` in the world layer, set to `blendMode = 'add'`, and redrawn each frame. Each shot is drawn as three strokes from tail to head:
1. a wide faint stroke: magenta `#ff3fd2`, width 7, alpha 0.18;
2. a medium stroke: width 4, alpha 0.4;
3. a bright core: pale pink `#ffd6f5`, width 1.5, alpha 1, with a small bright dot at the head.

Because the world renders at the low pixel resolution and is then scaled up, the glow stays pixel-styled, like the rest of the game. It is drawn after enemies and before the players, so a shot over a player stays visible.
*Alternative:* a rotated glow sprite. Pixel sprites rotated to arbitrary angles look ragged at this size, and additive strokes read better as light.

### 7. The recorded replay
`coop.test.ts`'s `BEFORE_CO_OP` reaches wave 4, so it changes on purpose.
- Re-record it once, as `RECORDED_RUN`, with a comment saying when and why it was re-recorded.
- Add `state.shooters.length` and the shot count to the recorded tuple.
- Keep the "group of one plays like solo" test against the new recording.

A new check makes sure waves 1–2 are untouched: a replay stopped at the end of wave 2 must match a value recorded on `master` before this change.

## Risks / Trade-offs

- **Difficulty jump at wave 3.** The new threat arrives together with tier 2, but a shooter dies in one hit there, and its shots are slow and visible. The numbers are constants, so they're easy to tune after play-testing.
- **Group performance.** More objects mean slightly bigger snapshots. At most a quarter of the wave plus a few shots each, so it's negligible.
- **Overwriting the sprite sheet** with `--force` would lose any hand edits to the sheet. §5 checks for them before committing.
