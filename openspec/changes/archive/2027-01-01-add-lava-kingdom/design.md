# Design

## Context

See proposal.md for why. What shapes the approach:

- Runners are in `state.enemies` with a tier of 1 to 4 that also gives their size and colour. Everything in `state.shooters` has `hp` without a limit, and a fixed size.
- Updates say how many hits each waiting enemy has left as one digit (`waiting.ts`).
- `state.frost` already has circles that are marked, strike, and stay as ground. `markCircles` of the Frost King finds places with a way out between them. `beginLasers` and `beginCharge` already serve several bosses.
- `state.explored` says which rooms somebody has been in. It is in every update, stays after continuing and is emptied by a new start.
- The input knows keys 1 to 0 as `buy1` to `buy0`.
- The world is at 505 of 700 enemies. The largest update measured is about 31 KB, and 32 KB is our limit.

## Goals / Non-Goals

**Goals:**
- Heat decides where players walk, and never kills without a warning of several seconds.
- The new parts reuse attacks that players and code already know: circles, strips, charges, shots.

**Non-Goals:**
- A general system of temperatures. Rooms are hot or not.

## Decisions

### 1. Heat
`Member.heat`, a number from 0 to 100, changed in `adventureTick` right after the player has moved, so a browser runs it ahead like the movement. Only `hurtPlayers` on the server takes the life. The browser holds its own heat at 100 until the update comes.

The rates are in the table of difficulties (`heatSeconds`: 50, 40, 30), lava and water are fixed. Lava is only heat and not a hit of its own: then there is one rule to learn, crossing it is a choice, and marks that leave lava can never trap anyone.

*Alternative:* lava that hurts at once. Together with volcanoes that would make ground that can't be left unhurt.

### 2. Lava and water are ground
Two more kinds of `ground`, drawn and placed like snow. `groundAt` asks burning circles first. Lava that comes at half the king's health uses `appears`, which exists.

### 3. Burning circles
`FrostCircle` gets `fire`: how long it is lava after it has struck, and `volcano` for those of the king. One list, one rule for the strike, and the places are found by the code of the blizzard. Fireballs are `shooterShots` with `fire`, so walls, turrets, blast waves and hits need nothing new; like shards they are worked out from place and time on every screen.

A room's volcano needs no state: it erupts at ticks told from `runTicks` and its number, on the server.

### 4. Strong enemies
All three kinds are in `state.shooters`, hounds too, since a tier can't be 120. Hounds move by the code of the runners. In `waiting.ts` a room with an enemy of more than 9 hits is sent as numbers with commas instead of digits.

Their health is set by measuring: at the Ice Throne's end players do about 40 damage per hit, 6 to 12 times a second. 120, 200 and 400 are then about 3, 5 and 10 hits. The blast wave's 1 damage hardly counts, but it still pushes them.

### 5. Volcano King
`volcanoKing.ts` with a list of four attacks, as in `mainBoss.ts`. `isGreatBoss` includes him, so health, crowd and pause on Medium and Hard come from there. New in the table: `volcanoes` (3, 4, 5). The heat of 1.5 asks for a `weakened` boss of that kind in the room.

### 6. Portals
A teleport with `opens: 'visited'`. `isClosed` also asks whether the room it leads to is explored. No new state, and it survives continuing and saving. `reachMistakes` ignores them as a way, and so do the layout and the lines of the map. They are the last teleports in a room's file, and arenas mark their checkpoint, so nothing that takes "the first teleport" changes.

They lead into the arena itself: a group that has died there can try again without walking through four levels. Whoever goes in is closed in as always.

*Alternative:* the level before the boss. On Easy and Medium that is a fight room that closes as well.

### 7. The starting area
`start` becomes 1920 × 640. The left half stays exactly as it is, so the camera at the start shows the same signs. The right half has the craftsman and the portals, each 200 apart.

### 8. Early vaults
Small chambers of walls with a puzzle door, at the edges, away from the shortest way and from where enemies wait:

| | Level 1, steel | Level 2, crystal | Level 3, feather |
|---|---|---|---|
| Laser kingdom | targets | plates | levers |
| Blast kingdom | blocks | targets | plates |
| Grasslands | blocks | plates | targets |

Each has 2 or 3 parts. Level 2 is a fight room, where blocks aren't allowed. Every kingdom so teaches three of the four kinds, whichever is visited first.

### 9. The rooms
All 1920 × 1280, hot, theme `lava`.

| | Title | Kind | Enemies |
|---|---|---|---|
| `lava-1` | Ember Pass | explore | about 14: hounds, chasers, shooters |
| `lava-2` | Magma Hall | fight, 3 waves | about 22: spitters, hounds, runners |
| `lava-3` | Obsidian Cave | explore, 2 volcanoes | about 14: golems, spitters, hounds |
| `lava-4` | Caldera | fight, 4 waves, 1 volcano | about 30 of all kinds |
| `lava-arena` | Volcano's Heart | arena | the king, 6 called |

## Risks / Trade-offs

- [Heat is a nuisance instead of a decision] → Pools everywhere within a few seconds, and a whole minute from one to the next on Easy. The bot and the play-test show whether it ever matters, and the seconds are one number each.
- [Overheating hits a player in the middle of a fight with 1 life left] → The bar blinks from 75 on, at least 7 seconds before, on usual floor.
- [Bigger updates] → Measured with four players in the king's second half on Hard, as before.
- [Portals make the walk through kingdoms pointless] → They open only for levels that were reached on foot.
- [Two craftable items more make players stronger before the great bosses] → Both only protect from heat. But three pieces from a first kingdom allow a Guardian core or Snowshoes earlier than before. The bot fights the three kingdom bosses with one of them.
- [Adventures get longer] → Measured and told to the user. They can be saved since the last change.
- [Much at once] → Order of the tasks: portals and craftsman, vaults, then heat, enemies, boss, and the world last. Each group is playable.
