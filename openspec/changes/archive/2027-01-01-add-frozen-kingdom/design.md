# Design

## Context

See proposal.md for why. What shapes the approach:

- Runners live in `state.enemies` with a `kind`, sentries and bombers in `state.shooters`. `updateRoom` keeps those with a `kind` away from Survival's code.
- Bullets are moved and hit in `updateBullets` in `src/game/shooting.ts`, for Survival and for each room of an adventure. It knows the nearest target on a bullet's way and where the wall is.
- About 105 enemies of the sample world wait from the start, and 150 may. About 250 of at most 400 are in the files.
- Measured on Easy: a player has about 32 extra damage at the main boss, so any enemy with up to 4 hits falls to one bullet.
- The browser's messages to the server have one field for each single press (`INPUT_FLAGS`, `ONE_TICK_FLAGS`).

## Goals / Non-Goals

**Goals:**
- Each enemy asks for another way of moving: back off, go round, keep going.
- The rooms are made only of things a person can use in Tiled.

**Non-Goals:**
- A general system of effects. There is one kind of slowness, and one kind of circle.

## Decisions

### 1. Where the enemies live
Snowballs and small ones in `state.enemies` (`kind` `snowball` and `small-snowball`), guards and mages in `state.shooters`, in a new `frostEnemies.ts`. Small ones have a number from `nextFoe` and a `room`, like those a boss brings, so they already disappear with the last player and count for the fight. Only the server adds them.

### 2. Shield
`facing` and `shieldDown` (ticks) on a guard. `updateBullets` gets an optional question before a hit: does this target stop a bullet from here? In an adventure it compares the direction to where the bullet comes from with `facing`; Survival doesn't ask. `fireBot` asks the same with its owner's place. A blast wave doesn't ask, and sets `shieldDown`.

45 degrees per second is slow enough: in deep snow a player runs round it at 120 units with 69 degrees per second, so they are past the edge of the shield, 60 degrees away, in about 2.5 seconds. On usual floor it is 115 degrees per second and under a second.

### 3. Circles
`state.frost`: `{ x, y, ticks }`, one list for the mark (the first 60 ticks), the strike (one tick, on the server) and the snow (360 ticks). `groundAt` looks there after the drawn ground, and ice under it counts as snow. The next change uses the same list for the blizzard.

Is 1 second enough? With 200 ms of delay 0.8 seconds are left, and the way out is at most 90 units:

| Ground | Way in 0.8 s, from standing |
|---|---|
| usual floor | 192 |
| deep snow | 115 |
| sliding ice | 120 |

Someone who glides at full speed leaves it by going on. Holes are the only thing that could hold a player in, so a mark closes them.

### 4. Dash
`dash` in the input, `Member.dash` (`{ x, y, ticks }` or null) and `dashWait`. While it lasts, `movePlayer` moves by 1000 units per second in two halves of a tick, so that it can't get through a thin wall, and `invulnerableTicks` is at least 1. It is worked out in the browser too, so it begins at once; the server decides about hits as always.

Q: keys 1 to 3 are for items, and a player has the left hand on WASD. Shift would open a system window on Windows after five presses.

It stays on the ground for the others: `pickUp` doesn't take it away, and skips players who have it.

*Alternative:* giving it to everyone alive when the boss falls. Someone who joins later or was dead would never get it.

### 5. Ricochet
`bounces` on a bullet, 1 with the power. `wallHitT` already gives the place of the hit; a new `wallHit` also gives the side, so the speed is mirrored on that axis, and the bullet flies the rest of its tick. Survival's bullets have none and take the old way.

### 6. Frost rounds
`slow` (ticks) on enemies and bosses, set where a bullet takes health. The step that each passes to `chaseStep` gets the factor. Charges don't go through it.

### 7. Rooms

| Room | Size | Enemies there from the start, or in waves |
|---|---|---|
| `ice-1` | 1920 × 1280 | about 14: snowballs, chasers, 2 shooters |
| `ice-2` | 1920 × 1280 | 2 waves, about 20: chasers, 4 guards, snowballs |
| `ice-3` | 1920 × 1280 | about 14: 4 mages, chasers, 2 guards |
| `ice-4` | 1920 × 1280 | 3 waves, about 30 of all kinds |

So about 28 more wait from the start, 133 of 150, and about 330 of 400 are in the files. Guards have 2 hits or more, so that one survives a blast wave and is pushed. Ice and snow lie in fields with at least 100 units of usual floor between them and every wall on one side.

The exit stays in `throne`; T2 there leads to `ice-1/T1` and gets `checkpoint`.

## Risks / Trade-offs

- [Guards stop a group that only has guns] → Two players can stand on both sides, and alone one can run round it on any ground.
- [Snowballs make three enemies out of one and an update larger] → It is measured with the fight in the Frost Keep.
- [Ricochet makes the ring cannon and a narrow room too strong] → It adds hits, not damage. The bot's fight times before and after show how much, and they are told to the user.
- [Players think the adventure goes on behind the exit] → For a short time it does, as an extra. The sign at the teleport says so, and the next change removes it.
- [Too hard after four bosses] → There is a checkpoint at the Ice Gate, and the bot has to get through in half of its tries.
