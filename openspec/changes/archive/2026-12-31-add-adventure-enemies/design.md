# Design

## Context

See proposal.md for the motivation and the specs for the behaviour. What shapes the approach:

- **The world is one hidden map** with all rooms side by side, 200 units apart. Who is in which room follows from the position. The space between rooms is not a wall.
- **The game state already has** `enemies`, `shooters`, `boss` (one or none) and their shots, and Survival's rules for them. An adventure leaves them empty, but `updateBullets` runs in it, so bullets can already hit them.
- **Path finding** (`src/game/walls.ts`) uses one grid over the whole map and the distance to the nearest of all players. For the adventure's world that grid would be far too large, and it knows only the map's edges, not the rooms'.
- **Items and doors** are fixed lists in the world, and the state refers to them by number (`taken`, `opened`).
- **Group play:** the browser repeats `adventureTick` for inputs the server hasn't used yet. In Survival it leaves out everything the server must decide (`outcomes = false`).
- `Member.lives`, `out` and `invulnerableTicks` exist. `isActive` already leaves out players who are out, and the camera already follows the first active teammate for them.

## Goals / Non-Goals

**Goals:**
- Survival's enemy code is shared, not copied, and Survival plays exactly as before.
- The cost of enemies depends on the rooms where players are, not on the size of the world.

**Non-Goals:**
- More than one boss at a time in the state.
- Enemies that work together, patrol or remember a player they lost.

## Decisions

### 1. Enemies are a fixed list in the world, and living ones are in the state
`World.enemies` holds place, kind and hits. At the start every one goes into `state.enemies`, `state.shooters` or `state.boss`, with two new optional fields: `id` (its number in the list) and `awake`. The `id` gives its room and its place to return to. A room is cleared when no enemy in the state has an `id` of that room, so nothing extra has to be stored.

*Alternative:* put a room's enemies into the state when someone enters. That makes updates smaller, but after a teleport a player on a slow connection would see an empty room first.

### 2. One boss in the world
The state, bullets, drawing, arrows and about 70 lines of tests know one boss or none. A list would change all of Survival's boss code for something nobody has asked for yet. The check reports a second boss in plain words. A later change can lift this.

### 3. A new `src/adventure/enemies.ts` decides who acts, and shared code moves them
In each tick, for each room with a living player, enemies are woken. Then the room is handed to Survival's own `moveEnemies`, `updateShooters`, `updateBoss` and `updateTurrets` as a game of its own: a copy of the state whose lists hold only what is in that room, with the room's walls, and with the wave whose speeds the specs ask for (wave 3). Afterwards the lists are put back. Survival's functions don't change for this, and nothing in one room can see into another.

*Alternative:* split the loops of those functions so that they take a target and a speed. That was the first plan. It changes Survival's code for the same result.

For all other rooms: enemies go back to their places, asleep, and shots in them are removed. This also keeps enemies from waiting right at the teleport a player left through.

### 4. Paths are found per room and only near players
The path functions get an area: its rectangle, its walls and its targets. In Survival this is the whole map, with the same results as today. In an adventure it is one room.

- The walls of each room are kept in a list per set of opened doors, like `wallsWith`, so opening a door only makes that room's paths new.
- Distances are worked out only up to 1500 units of walking (the limit in the specs). That bounds the work to about 17,000 cells however large the room is.
- The cells an enemy can stand in are worked out from the cells around each wall, not from every cell and every wall. A room of 10 × 10 screens has 154,000 cells. For the same reason the possible steps from each cell are kept as 8 bits instead of a list.
- `withReplayedPaths` also covers adventures, so a replay doesn't find the same paths again.

*Alternative:* enemies that only run straight at players. They would get stuck at the first corner, and rooms are full of walls.

### 5. The order within a tick
1. Dynamite, then each living player as today: move, aim, shoot, teleport, items.
2. Enemies: rooms without players, waking, moving, shooting; then turrets; then bullets.
3. On the server and in solo only: touches and hits, deaths, hearts, doors of cleared rooms.
4. Lost, if nobody is alive. Otherwise complete, if everyone alive is at the exit. "Lost" has to come first, because with nobody alive "everyone" is at the exit.

The browser's own copy in a group does steps 1 and 2 without boss volleys, whose spread is random, as in Survival. A shooter's first shot after waking comes from its `id` instead of a random number, so both sides agree on it.

### 6. Hits reuse Survival's collisions with 2 lives
`resolvePlayer` already takes a life, gives 2 seconds of safety and removes what touched the player. It now looks only at things in the player's room. `lives` is set to 2 at the start of an adventure and never to `maxLives`. What a kill gives in Survival (lives, score, boss bonus, wave time, teleport mode) is skipped in an adventure.

### 7. A dead player is `out`, and the body is their position
Nothing moves a player who is out, so `x` and `y` are the body. On death, `leaveItems` puts everything but the buffs on the ground there, as when leaving. Otherwise a key or the only heart could be out of reach for good. Hearts need no key press: walking up to the body is enough, which also works on touch screens.

### 8. `lost` is a new phase
It works like `complete`: the same half second of waiting, the same restart and the same buttons, with another title. A phase of its own keeps "who won" out of the drawing code. When a player leaves, the check for "nobody alive" runs again.

### 9. Doors are told apart by what opens them
A gate gets `opens`: `key`, `blast` or `cleared`, instead of "no key means cracked". The world check opens a `cleared` door once every enemy of its room can be reached. An enemy that can be reached on foot can always be shot.

### 10. What it looks like
- Waiting enemies use the same sprites, darker. Doors for cleared rooms have a skull mark instead of the keyhole.
- The body is the player's sprite, grey and see-through, with the name above it.
- Lives are hearts in the top right corner. The boss's health bar is over the boss, as in Survival.
- The heart item gets a sprite made by `scripts/generate-sprites.mjs`, like the other items.

## Risks / Trade-offs

- [Survival could change by accident, because it shares the code] → The recorded runs and all existing tests must pass unchanged after path finding is changed, before any adventure enemy exists.
- [Updates get larger: up to 150 enemies, 20 times a second] → This is about as many as in a late Survival wave with four players. The size is measured with 150 enemies and compared with such a wave.
- [Opening a door in a very large room means working out its cells again] → Measured for a room of 10 × 10 screens; it must take less than one update (50 ms).
- [Dead players can't come back when there are no hearts left] → Intended: the designer decides how many there are. The others can still finish the adventure, and it then counts for everyone.
- [Leaving and joining again gives 2 new lives without a heart] → Accepted. It costs the buffs, and the player starts at the start point.
- [Hearts are useless in solo] → Follows from "adventure lost" when a solo player dies. The heart's description says that it is for teammates.
- [A designer makes a room that can't be survived] → The check only finds out whether enemies can be reached. The guide gives advice on numbers.

## Migration Plan

Nothing to migrate. Existing room files stay valid, and saved groups contain no adventure progress. Groups need the server to be built and started again, as with every change to the rooms.
