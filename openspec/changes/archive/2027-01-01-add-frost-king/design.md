# Design

## Context

See proposal.md for why. What shapes the approach:

- An arena is a room with a boss of a special kind (`isSpecialKind`). Closing, healing, bringing, growing and power-ups hang on that, so a new kind gets them at once. `fullHealth`, the crowd and `mainPause` ask for `main-boss` by name.
- An exit in an arena is there only after its boss (`exitGuard`), wherever it lies in the world. Moving it is a change of two room files.
- Survival has walls that players build (`builtWalls`). Ways are found round them, and the cached ones are kept as long as the list is the same object. In an adventure the list is always empty.
- From `add-frozen-kingdom`: circles with their strike and snow (`state.frost`), holes that close under a mark, and the shield with its turning.
- Measured on Easy: the main boss with 20000 health takes a bot 146 seconds (127 to 173), with about 32 extra damage.

## Goals / Non-Goals

**Goals:**
- He is made of parts the kingdom has already taught: circles, shields, breaking ice.
- No attack that can't be avoided, on any ground.

**Non-Goals:**
- Changing the main boss, except where code is shared.

## Decisions

### 1. Ice walls join the room's walls
`state.iceWalls`, each with its place, direction and ticks, in the state and in updates. Those that stand are added to the walls of the world and of the room, in one list object for as long as it doesn't change, so ways are found again twice per attack. Shots, bullets, players and enemies then treat them like walls without new code. The king walks with a view without them. Who stands where one rises is pushed to its side.

*Alternative:* `builtWalls`, as first planned. But shots wear those down, and only Survival's bullets meet them.

Places come from `arenaPlaces`: at least 100 units from walls and each other, 60 from the king and the teleports, and near players first. Each wall stands across the line from the king to the nearest player, lying or upright, whichever fits better.

*Alternative:* walls that only stop players, like holes. Then there would be nothing to hide behind.

### 2. Shards
Eight `shooterShots` per wall from its middle, beginning outside of it. With 4 to 6 walls that is 32 to 48 at once. Each wall turns its eight directions a little differently, so that they don't form rows.

### 3. Blizzard
Each round is filled one after another on the server: first a circle on each player who isn't in one yet, then random places that keep 220 units (two radii and 40) from every other. A player closer than that to an earlier circle gets none: they are in it or next to it, and two that overlap could leave no way out. For the same reason mages wait until the blizzard is over. Round two begins 0.5 seconds after round one has struck, so a player is never marked twice at the same time.

### 4. Half his health
A flag on the boss, `weakened`, that stays once it is set, also when he heals. `restoreBoss` takes it away. His shield is there when he has a direction (`facing`), as with a guard, and turns like a guard's, so a player gets round it in deep snow as well.

Ground with `appears` is laid by `lay` as a second layer. `groundAt` and the plates look at it first, when the boss of its room is `weakened` or defeated.

### 5. Numbers in the table of difficulties

| | Easy | Medium | Hard |
|---|---|---|---|
| Ice walls | 4 | 5 | 6 |
| Rounds of circles, and circles in each | 2, 8 | 3, 10 | 4, 12 |
| Pause, health, crowd, power-ups, speed | as the main boss | as the main boss | as the main boss |

`mainHealth`, `mainPause` and `mainCrowd` then count for both great bosses.

### 6. The world
`ice-arena`, 1920 × 1280, behind T2 of `ice-4`. Its T1 leads back to `ice-4`, and its checkpoint is never used: nothing comes after it but the exit, 200 units from the middle. `exit` goes from `throne.tmj` to `ice-arena.tmj`. A fifth arena boss also means a fifth extra life, so `give all` leads to 7 lives. The signs in `start` and `throne` tell the new goal, and the one at the crossroads no longer speaks of the exit.

He has 20000 health, as the main boss. 30000 was planned, but his shield makes the second half of the fight slow: the bot then needs 470 seconds on Medium and 830 on Hard. With 20000 it is 108 on Easy, 324 on Medium and 557 on Hard (medians of 10), and the main boss takes it about 340 and 560. The crowd and the enemies he calls hardly matter for the time.

## Risks / Trade-offs

- [Shield, snow, holes and circles together are too much for one player] → Everything is marked for a second, a mark closes holes, and the bot has to win half its tries on Easy. If it doesn't, the called enemies go first, then a round of circles.
- [The laser bot and turrets hit only the shield] → They hit his back when he turns to another player, or after a blast wave.
- [Ways are found again in the middle of a fight] → Twice per attack, in one room, as in Survival when someone builds. A task measures it.
- [Players who know the game look for the exit in the Throne Room] → A sign there, and the open teleport, say where to go.
- [Adventures take longer than people have time for] → Measured and told to the user. Saving for another day is a separate wish.
