# Design

## Context

See proposal.md for why. What shapes the approach:

- `stepAdventure` runs on the server and in solo. A browser in a group runs ahead with `adventureTick` and `starts = false`; what only the server decides happens outside of it or with `starts`.
- Each room with a player is handed to Survival's code as a game of its own (`roomView` in `src/adventure/enemies.ts`). Chasers and shooters there move with `moveEnemies` and `updateShooters`.
- A room is an arena because of its boss (`isSpecialKind`), and a fight room because its enemies have `wave`. Enemies of waves aren't in the state until they come.
- Every update carries all enemies of the world. With 100 piles of coins in a full arena it is up to 28 KB, and a tick takes 3.3 to 4.1 ms on average.
- Doors ask for one key each, and say which one is missing.

## Goals / Non-Goals

**Goals:**
- The world is made only of things that a person can also use in Tiled. Nothing about kingdoms is written into the code.
- The new attacks use the geometry of the present ones: strips and rings.

**Non-Goals:**
- Changing `src/game/` for new enemies. Survival stays as it is, apart from types.
- A general system of abilities for bosses. There are three attacks, and one boss that uses them in turn.

## Decisions

### 1. The world

```
 STARTING AREA <-----> CROSSROADS  shop        (Laser key)(Blast key)(Grass key) --> THRONE
   signs                 |     |     |                                               main boss, exit
     |                 LASER  BLAST  GRASS
 COMBAT GUIDE            |     |     |
   practice              1     1     1     explore: chasers, shooters, the new enemy, a sign about it
                         2     2     2     fight room, 2 waves
                         3     3     3     explore, shop
                         4     4     4     fight room, 3 waves
                       ARENA ARENA ARENA   leaves the key, heavy rounds, a power; way back to the crossroads
```

- Files: `start`, `training`, `crossroads`, `laser-1` to `laser-4`, `laser-arena`, the same for `blast` and `grass`, and `throne`. That is 19.
- The start is one screen (960 × 640) with signs on the left and the teleports right and below, as drawn. The crossroads is 1440 × 960: the three doors in a row need more space than one screen has.
- Used again: observatory (laser arena), foundry (blast arena), and the walls of guard room, barracks, gatehouse, cellar and garden for levels. The present files go.
- What else the check and the tests want in the world: a key and its door in `laser-3`, dynamite and a cracked wall in `blast-1`, a door for a cleared room and the plain boss in `grass-3`, a turret and a letter in side rooms.
- About 250 enemies in the files. About 105 of them are there from the start, less than today's limit of 150.
- Arenas leave: laser the Laser key and piercing, blast the Blast key and the shield, grass the Grass key and two movement speed buffs. Each also leaves heavy rounds, so that a group of three can all have them.

*Alternative for the main boss:* a new kind of door that needs three keys. Three doors in a row need no code, show how many are still missing, and open for good one by one, so different players can carry the keys.

### 2. New enemies
Sentries, bombers and runners live in the lists that exist, with an optional `kind`:
- runners in `state.enemies`, with `tier` as their hits, so bullets, touches and drawing order work
- sentries and bombers in `state.shooters`, which have `hp`, pips, coins and auto-fire already

`updateRoom` takes those with a `kind` out before Survival's `moveEnemies` and `updateShooters` run, and hands them to `src/adventure/kingdomEnemies.ts`. All ways are found with the same `chaseStep`. Enemies that bosses bring stay chasers and shooters.

*Alternative:* own lists for each kind. Every place that goes through all enemies (counting, touching, waves, smoothing, going home, coins) would need three more.

### 3. Attacks of sentries and bombers
An `attack` like a boss's, with ticks and angle. A sentry's strip is worked out by `laserStrips`, which gets the width, the angles and a longest length. A bomber's ring is an ordinary blast wave with an optional `reach`, where it ends. Only the server begins an attack. The warning is 1 second, and updates go out every 50 ms, and at once when a boss, sentry or bomber begins an attack, so even with 200 ms of delay 0.8 seconds are left.

### 4. The charging beast
`attack` gets a stage: marked, running, stunned. The place where the charge ends is worked out once when it is marked, with a circle as wide as the boss, and is part of the state. So the strip on the screen, the way of the beast on the server and in every browser are the same.

Running is 700 units per second, 12 per tick; the beast is 80 wide, so it can't jump over anybody. Hitting players is the touch that every boss has.

### 5. The main boss
It keeps the number of its next attack and calls the function of the laser boss, the wave boss or the beast for it. These functions are split: *begin* an attack and *carry on* with it. The three bosses only add their own rhythm.

With half its health or less, the end of a charge adds a blast wave to the room. Only the server does that, as with all beginnings.

### 6. Bosses that grow
Players keep all power-ups, so they are 5 to 10 times stronger after two arenas. Calculated as for the last change (solo, all levels bought, 60 random fights, a fifth of the time not shooting at the boss, median length):

| Shots that hit | 1st, 1000 | 2nd, 1000 | 2nd, 4000 | 3rd, 1000 | 3rd, 7000 | Main, 5000 | Main, 20000 |
|---|---|---|---|---|---|---|---|
| 30% | 2:02 | 0:23 | 1:35 | 0:15 | 1:50 | 1:03 | 4:07 |
| 50% | 1:04 | 0:14 | 0:58 | 0:09 | 1:08 | 0:38 | 2:30 |
| 80% | 0:37 | 0:10 | 0:38 | 0:06 | 0:44 | 0:25 | 1:38 |

So the kingdom bosses get 4 and 7 times their health, and the main boss 20000. `state.beaten` holds the rooms that are won, fight rooms too; only those with a kingdom boss count here. `maxHp` is set when the fight begins or starts over, only on the server; browsers get it with the state.

A power-up comes for each tenth of the full health when that is more than 100. With one per 100, the main boss would leave 200.

*Alternatives:* fixed numbers in the room files fit only one order of the kingdoms, and the order is free. Taking power-ups away after an arena would undo what was chosen before.

The numbers above are calculated. A bot then played the fights (solo, reacting after a third of a second, all orders of the kingdoms, 18 tries for each boss, with what it had found and bought). All fights were won:

| Boss | Shots that hit | As 1st (1000) | As 2nd (4000) | As 3rd (7000) |
|---|---|---|---|---|
| Laser boss | 58–64% | 1:02 | 0:46 | 0:44 |
| Wave boss | 36–43% | 3:11 | 1:29 | 2:16 |
| Charging beast | 45–49% | 1:30 | 0:59 | 1:11 |
| Main boss (20000) | 44% | 2:50 | | |

These are medians. The shortest fight of all took 38 seconds, so the factors stay as they are.

### 7. The exit in an arena
`World` keeps the number of the room that has the exit if that is an arena. The exit counts, is drawn and pulls the hint "At the exit" only when that room is in `state.beaten`. The way to `complete` stays as it is, and the teleport back stays too, for teammates who died elsewhere.

### 8. Signs
`World.signs` holds text, place, width, size and colour. The browser replaces `{move}` and the others by the words that `src/render/prompts.ts` has for keys and touch, so that a changed key has to be changed in one place. They are drawn as pixi text under the teleports, bold and centred so that they can be read at the game's low resolution, made once per room and kept until the room or the kind of device changes.

*Alternative:* pictures or image layers from Tiled. They couldn't tell keys from touch, and would need files.

### 9. Themes and practice rooms
A theme has its own tiles for floor, edges and walls. The script that makes the sprites draws them from the present ones with other colours: a tint could only have made them darker, not redder. Colours are dark, and warnings keep their bright outline. The laser theme uses a red so dark that the red strips stand out.

In a practice room `hurtPlayers` lets shots and enemies disappear and gives the 2 seconds of safety, but takes no life and no shield. When nobody is left, `placeEnemies` runs for that room alone. Only the server does both.

### 10. Limits
400 enemies in the files, 150 there from the start, and arenas still bring none beyond 150 alive in the world. Numbers of brought enemies begin at 1000, so there is no clash.

## Risks / Trade-offs

- **The adventure gets much longer, and losing means starting over.** A solo player has 2 lives for up to 4 levels before the first extra one. → A bot played each kingdom as the first one, 10 times with exact aim (30% of all its shots hit in the Laser and Blast kingdoms, 45% in the Grasslands) and 10 times with poor aim. It reached the arena in 10, 10 and 9 tries (laser, blast, grass) with exact aim, and in 9, 10 and 7 with poor aim, so no enemies were taken away. It had 395 to 480 coins at the first shop. Saving progress would be a change of its own.
- **Once players are strong, chasers and shooters of the last kingdom fall quickly.** → Accepted: their touches still cost lives, and levels lie on the way to a boss that has grown.
- **Room files made by people:** a second or third arena now has more health than they wrote. → The guide says so.
- **Updates get bigger with more enemies in the world.** → Measured with 80 waiting, the main boss and 60 others around four players: 19 KB and 0.5 ms. An arena with 150 enemies and 100 piles of coins: 28 KB and 2.7 ms; the goal is less than 32 KB and 5 ms per tick on average.
- **Text on the floor may be hard to read on a phone, or lie under buttons.** → Screenshots of the starting area on a desktop and a phone-sized screen before anything else is built on it.
- **Bombers and runners in fight rooms may be unfair together with few lives.** → Each new enemy appears first in level 1, one or a few at a time.

## Migration Plan

Nothing is saved from an adventure, so there is nothing to convert. Server and browsers need the same version: restart `npm run server` after building.
