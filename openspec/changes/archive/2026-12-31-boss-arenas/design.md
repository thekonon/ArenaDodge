# Design

## Context

See proposal.md for why. What shapes the approach:

- A player without upgrades fires 6 bullets a second with 1 damage each. The boss heals 5 a second. Without power-ups a solo player who hits with half their shots would never win.
- Enemies in the state refer to the world's fixed list by number (`id`): their room, first place and smooth drawing all come from it. A boss that brings new ones needs enemies that aren't in that list.
- Items work the same way: a carried item is a number in the world's list of items.
- The server decides outcomes. `callEnemies`, `rewardLives` and the like run only in `stepAdventure`, never in a browser running ahead (`adventureTick`).
- The world's 150 enemies are also what was measured: 2.7 ms per tick with three bosses attacking, with a limit of 5 ms, and updates of 17,500 bytes.

## Goals / Non-Goals

**Goals:**
- A solo player with average aim wins in a few minutes, and good aim makes it clearly faster.
- Nobody can be locked in for good: the boss can always be reached, and the way out opens in the same tick as it falls.
- Rules for arenas are in one new file, `src/adventure/arena.ts`.

**Non-Goals:**
- Scaling with the size of the group.
- Settings for arenas in Tiled, other than the health.

## Decisions

### 1. A room is an arena because of its boss
A room with a `laser-boss` or `wave-boss` is an arena. Nothing new has to be set in Tiled, and rooms people have made become arenas by themselves.

*Alternative:* a map property `arena`. One more thing to forget, and nobody asked for such a boss without an arena.

### 2. Closed teleports
`useTeleport` skips a teleport that leads to another room while its own room's special boss is in `state.bosses`. One that leads to the same room works. Someone who stands on it when the boss falls is taken at once, unless they arrived on it and haven't left it, as now.

A browser running ahead can think for a moment that the boss is dead and take its player out. It therefore doesn't open an arena itself: `state.beaten` holds the rooms whose boss is defeated, only the server writes it, and a teleport out of an arena works only when its room is in there. This costs at most the round trip, once per fight.

### 3. Enemies that aren't in the world's list
A brought enemy gets an `id` from 1000 up, counted in `state.nextFoe`, and carries its own `room`. `roomOf` uses that room when there is one, otherwise the list. `goHome` removes them instead of sending them home. `state.coming` holds their kind and place while only their marks are there.

Smooth drawing pairs these enemies by `id` between two updates, no longer by the nearest place: in a crowd that mixed them up, and they jumped by up to 50 units at 200 ms.

Ids are never used twice in an adventure, so smooth drawing can't mix up two enemies.

### 4. Places for enemies and power-ups
For each arena, a grid of 20 units is walked once from its teleports, and the places where a character with 20 units of free space can stand are kept with the world. Marks and power-ups are picked from these places with the state's random numbers, which only the server uses:

- Enemies: at random among places at least 200 from every living player and 60 from each other. If there are too few, the farthest ones are taken.
- Power-ups: at random among places at least 60 from every living player and other power-ups on the ground, and 120 from the boss, or the best place there is.

### 5. Damage, healing and counters
`Boss` gets `dealt` (all damage since the fight began), `given` (power-ups already left) and `awakeTicks`. `damageBoss` adds what a hit really took away, so the last hit counts only up to 0. Once per tick the server compares `floor(dealt / 100)` with `given`.

Healing is 1 health every 12 ticks, from `awakeTicks`, so it needs no fractions and every copy of the game agrees. New enemies come when `awakeTicks` is a multiple of 600.

### 6. Power-ups are items with fixed numbers
Each kind has one fixed number from 1000 up, and `itemOf` gives a description for it. A player's `items` then holds the same number several times, and everything that counts, describes and draws items works as it is. On the ground they lie in `state.dropped`, which has a place for each entry.

Two things need care, because a number is no longer unique:
- `pickUp` has to remove one entry of `dropped`, not all with that number.
- The messages about picked up items compare sets of numbers; they have to compare how many there are.

A life is added to `lives` instead of `items`. In a group the server decides that, like every other life.

`isBuff` includes the new kinds, so they are kept when dying and gone when leaving.

### 7. How long a fight takes
Calculated with the rules above, for 1000 health, 5 healing a second and half the power-ups being damage (300 random fights each, median):

| Players | 30% of shots hit | 50% hit | 80% hit |
|---|---|---|---|
| 1 | 4:34 | 2:35 | 1:32 |
| 2 | 3:16 | 1:47 | 1:02 |
| 4 | 2:04 | 1:06 | 0:39 |

This counts only shots at the boss. Shooting the other enemies takes time as well, so real fights are longer.

A bot then fought both arenas by the real rules, with all enemies and unlimited lives (1 to 8 fights each). The share counts all shots, also those at other enemies:

| Arena | Shots hit | Median | Most enemies alive | Power-ups |
|---|---|---|---|---|
| Observatory | 81% | 1:51 | 14 | 11 |
| Observatory | 55% | 3:49 | 15 | 15 |
| Observatory | 40% | 6:27 | 20 | 19 |
| Observatory | 32% | about 8:15 | 20 | 20 |
| Foundry | 58% | 3:29 | 17 | 14 |
| Foundry | 50% | 3:46, 5:29 and one over 7:00 | 21 | 16 |
| Foundry | 38% | 6:43 and one over 7:00 | 20 | 8 |
| Foundry | 30% | not won in 7:00 | 18 | 2 |
| Foundry, with 8 damage power-ups kept | 36% | 2:38 | 17 | 19 |
| Foundry, with 8 damage power-ups kept | 29% | 3:28 | 17 | 20 |

In the foundry players hide from the rings and see the boss only about 60% of the time, so starting there with weak aim is much harder than starting in the observatory.

Players keep the power-ups. In the calculation the second boss then takes a solo player about 40 seconds at 50%. This follows from the user's choice; if the play-test shows that it is too easy, the simplest answer is that they end with the fight.

### 8. Health bar
A bar 360 wide, 74 to 98 from the top, under the room's name and the time: the name on the left, "640 / 1000" on the right. The line about the exit is never shown in an arena, so it can use that place. Messages about items begin at 124, below it. On a phone Pause and Bag are to the right of the room's name and end above it; the browser check has to confirm this.

The small bar above an arena's boss is left out, so there is only one to look at. At the top edge of a room the view stops and your character can be behind the large bar, which is then mostly see-through.

### 9. The two rooms
Both bosses get `hits` 1000. Placed enemies, called enemies, hearts and rewards stay. The foundry's test that cover can be reached in time stays valid: the boss now wakes when a player arrives at the teleport, 820 units away and behind a wall.

## Risks / Trade-offs

- **Very long fights for weak aim, or enemies piling up.** → A bot plays both arenas solo with 30% and 50% hits, on the real rules with all enemies. Fights over 6 minutes, or lost ones where the bot never gets a power-up, are reported to the user before the play-test.
- **150 enemies in one arena**, instead of spread over rooms, could cost more time per tick. → Measured with all of them awake in one room and four players, limit 5 ms on average.
- **Random power-ups could favour one player in a group.** → Accepted: the first one there takes it, like all items.
- **A dead player waits in a locked arena.** → As before: a teammate with a heart brings them back, and teammates can come in at any time.
- **Rooms people have made can now have mistakes.** → The message says what to change, and the guide explains arenas.
