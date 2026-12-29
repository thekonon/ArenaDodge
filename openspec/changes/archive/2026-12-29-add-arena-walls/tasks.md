# Tasks

## 1. Game logic

- [x] 1.1 Add `GameState.walls`, `isWallWave` and `generateWalls`, called at the end of `spawnWave` and cleared in `startRun` (design §1, §2). Verify with unit tests:
  - walls on waves 2, 5, 8 and 11 and none on 1, 3, 4, 6 and 7;
  - wave 3 clears them;
  - wave 5 differs from wave 2;
  - over 500 seeds: 4–6 walls of the right shape and size, ≥ 100 from the edges and from each other, ≥ 40 clear of every player, enemy, shooter, boss and pickup;
  - over the same seeds every open cell is reachable for the boss size;
  - wave 1 draws exactly as before.
- [x] 1.2 Add the collision helpers (`distanceToRect`, `pushOutOfWalls`, `wallHitT`, `clearLine`). Make players slide along walls, and keep enemies, shooters and the boss out of walls (design §3). Verify with unit tests:
  - the helpers on hand-made cases, including corners and a start inside a wall;
  - a player holding D stops at a wall;
  - D+S slides along it;
  - no mover ever overlaps a wall over a long seeded run on a wall wave.
- [x] 1.3 Stop bullets (normal, piercing, cannon), boss shots and shooter shots at walls (design §4). Verify with unit tests:
  - a bullet fired at an enemy behind a wall leaves it unharmed and disappears;
  - an enemy in front of the wall is still hit;
  - a piercing bullet stops at the wall;
  - boss and shooter shots vanish at a wall.
- [x] 1.4 Add the path field and wall-aware movement for enemies, shooters and the boss (design §5). Verify with unit tests:
  - with a clear line, movement is identical to before;
  - an enemy behind a wall reaches the only player, who stands still, within a time bound;
  - the same for a shooter and the boss;
  - the nearest player by the way around is chosen;
  - the field is computed at most once per size class per tick.
- [x] 1.5 Grenades and pickups (design §6, §7). Verify with unit tests:
  - a grenade thrown over a wall lands at its target;
  - a target inside a wall lands just outside, on the thrower's side;
  - the blast spares an enemy, shooter, shot and boss behind a wall but hits those in the open;
  - over many seeds no pickup appears in or touching a wall.
- [x] 1.6 Re-record `WAVES_1_2` and `RECORDED_RUN` in `coop.test.ts` (design §9). First check with a probe that the state at the end of wave 1 is unchanged. Update their comments, then verify that the full suite passes.

## 2. Screen

- [x] 2.1 Add the `wall` tile to `scripts/generate-sprites.mjs`, using palette letters not used before, and regenerate. Draw walls as tiled sprites in `render.ts` (design §8). Verify:
  - all old frames are pixel-identical;
  - a sheet test for the tile's colour;
  - headless screenshots of a wave-2 layout, a wave-5 boss wave with walls (desktop) and a wall wave on a phone (844×390), built as scenes from module imports.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit`, `npx vitest run`, `npm run build` and `npm run build:server`. Measure the average tick time on a busy wall wave with 4 players, in a unit benchmark printed to the console; expect it well under 1 ms. Check that walls are in the group snapshot with a session test.
- [x] 3.2 Play-test: wave 2 walls in solo, sliding along walls, enemies and the boss (wave 5) coming around them, shots stopped, grenades over walls, and a group run.
