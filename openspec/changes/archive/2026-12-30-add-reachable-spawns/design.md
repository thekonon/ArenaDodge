# Design

## Context

- **Where spawns are chosen:** `offscreenPoint(state, r)` in `src/game/enemies.ts` picks spots for Divide (`spawns: 'offscreen'`). For up to `SPAWN_ATTEMPTS` (20) tries, it:
  1. picks a random active player;
  2. draws a point in the 300-unit band around that player's view, cut to the map;
  3. accepts it if it is off every view, at least r + 10 from walls, and at least 200 from every player.

  It checks nothing about which side of a wall the point is on. The fallback (counted in `spawnStats.fallbacks`) clamps the last point and pushes it out of walls.
- **Walking distances:** `src/game/walls.ts` already builds them. `pathField(state, cls)` is a cached multi-source Dijkstra over 20-unit cells, giving each cell's walking distance (in cells) to the nearest active player, for a mover of size class `small` (18) or `boss` (40). Cells a mover can't stand in are Infinity.
  - It is a pure function of the walls and the players' cells.
  - It costs about 0.8 ms to build on Divide, and it is cached until a player changes cell or the walls change.
- **Walls during spawning:** `spawnWave` sets `state.walls` last, after spawning. On Divide the walls are always the map's two walls, already in `state.walls` from run start (`startRun` sets them before calling `spawnWave`), so the field during spawning uses the right walls. `classic` uses edge spawning, which this change does not touch.

## Goals / Non-Goals

**Goals:**
- Every off-screen spawn is on the players' side of the walls, with a walking way at most a little longer than the straight line.
- Deterministic and cheap: at most one field build per size class per wave start.
- The `classic` arena is byte-identical: no extra random draws there.

**Non-Goals:**
- Changing chase behaviour, the band, or the 200-unit minimum.
- Guaranteeing an arrival time in seconds; the rule is distance-based, so it works for any wave speed.

## Decisions

### 1. The detour rule
A candidate p with radius r passes if:

`walk(p) ≤ SPAWN_DETOUR_FACTOR × straight(p) + SPAWN_DETOUR_SLACK`

- `walk(p)` is the field value at p's cell × `PATH_CELL`, for the size class of the mover: `boss` for the boss, `small` for enemies and shooters (as they chase today).
- `straight(p)` is `distanceToNearestActive(state, p)`.
- **Values:** `SPAWN_DETOUR_FACTOR = 1.3` and `SPAWN_DETOUR_SLACK = 60`. The slack covers grid rounding: cell centres and 8-way steps make an open-floor walk up to about 8% longer than straight, plus up to a cell at each end.
- **Unreachable:** an Infinity field value (a closed cell, or none reachable) fails.
- **Why this rule:** the user chose "no big detour". It is speed-independent, and it directly means "not behind a wall". With the T walls, any spot on the other side of a wall needs a detour of hundreds of units around a wall end, which is far beyond 1.3× plus 60.
- **Alternatives considered:**
  - A time limit in seconds: early waves would spawn much closer to the screen.
  - A fixed walking cap: it ignores the straight distance, so it still allows a short way through a doorway but rejects far open spots for no reason.
  - A line-of-sight check: it rejects spots just round a wall end that are fine.

### 2. Where it is computed
- Add `walkDistance(state, p, cls): number` to `walls.ts`. It returns `pathField(state, cls)[cell(p)] * PATH_CELL`, or Infinity, using the state's own grid.
- The field is cached, so all spawns of a wave for one class share one build. There are at most two builds per wave start (small, and boss on boss waves).
- When no active players exist, today's edge fallback stays.
- **Cache by layout (found while implementing):** `spawnWave` gives `state.walls` a new array every wave, and the open-cell cache was keyed by array, so each wave start rebuilt the open cells and step graph (about 5 ms per class, so a wave start took 9 ms). The open-cell cache is now keyed by the wall layout's content (bounded, emptied past 64 entries), so Divide works it out once. The path field itself stays keyed per walls array, so sessions on the server don't evict each other's fields. A wave-10 start with 4 players now averages 1.2 ms (worst 2.4 ms).

### 3. Attempts and fallback
- **Attempts:** on `offscreen` maps, the attempt count rises from 20 to `OFFSCREEN_SPAWN_ATTEMPTS = 60`, since part of the band can be behind a wall (for example, above the long wall when the player is in the start room). Each attempt makes the same draws as today. `classic` keeps `SPAWN_ATTEMPTS`.
- **Fallback:** while trying, remember the candidate that passes every other rule with the smallest excess `walk − (1.3 × straight + 60)`. If no candidate passes fully, use that best one. If none even passed the other rules, use today's clamp and push-out fallback.
- `spawnStats.fallbacks` counts both kinds. Tests assert it stays 0 over the test seeds.

### 4. Determinism and replays
- **Divide:** the walk check adds no random draws, but accepted points change (and the attempts with them), so Divide's replays in `coop.test.ts` are re-recorded.
- **classic:** its replays must stay identical; that is the check that `edges` spawning is untouched.

## Risks / Trade-offs

- **Spawns bunch on one side:** a player standing hard against a wall in a corner of a room gets spawns only from the open sides. That is intended: it is where enemies can come from.
- **Field cost at wave start:** at most two builds of about 0.8 ms each, once per wave. That is negligible next to a 16 ms frame and doesn't affect the per-tick budget.
- **Grid rounding near walls:** a point within one cell of a wall end may read a slightly long walk. The 60-unit slack absorbs it, and spots are already r + 10 from walls.
- **Players far apart in a group:** the rule uses the nearest player, so an enemy spawned near player B but measured to player A is fine either way. It only has to reach someone quickly.
