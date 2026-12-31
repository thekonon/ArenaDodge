# Design

## Context

See proposal.md for why. What shapes the approach:

- `GameState.boss` is one boss or null. About 30 places in shared code and many Survival tests use it: bullets, hits, turrets, auto-aim, drawing and arrows.
- `src/adventure/enemies.ts` already hands each room with a player to Survival's code as a game of its own (a "view" of the state). Bullets, hits and auto-aim still run on the whole state.
- The server decides outcomes. A browser runs the same rules ahead, but the present boss's shots are left to the server because their spread is random (`volleys` is false).
- Players walk 240 units per second and have a radius of 14. They have 2 lives, and a solo player can't be brought back.
- Enemies and items are fixed lists in the world; the state refers to them by number.

## Goals / Non-Goals

**Goals:**
- What is drawn as dangerous is exactly what hurts.
- A player who reacts to a warning can always get away in time, also with 200 ms delay.
- Survival's code for its boss, its tests and its recorded runs don't change.
- Everything in the two boss rooms can be made in Tiled, so the user can build more of them.

**Non-Goals:**
- A general system for boss attacks. There are two, each with its own file.

## Decisions

### 1. Adventures get a list of bosses; Survival keeps its one
`GameState.bosses` holds an adventure's bosses, and `boss` stays null there except in views, where it is that room's boss. Bullets, hits and auto-aim then run on views too: once for each room with a living player. With at most one boss per room, the shared code never sees more than one.

Drawing and arrows ask one helper for the boss of the room being shown.

*Alternative:* turn `boss` into a list everywhere. That changes all of Survival's boss code and tests for something only Adventure needs.

*Alternative:* keep one boss at a time and swap it by room. That fails as soon as two players fight in two rooms.

### 2. Both attacks are plain timers in the state
A boss has `attack: { ticks, angle } | null` and its present countdown `shotTicks`. Waves are a list of `{ x, y, radius }`, because one can still be on its way when the next begins.

| | Laser boss | Wave boss |
|---|---|---|
| First attack after waking | 2 s | 2 s |
| Warning, standing still | 1 s | 1 s |
| Attack | 3 lasers for 0.5 s, 60 wide, 30° apart | ring growing at 160 units/s to the room's farthest corner |
| Time between two warnings | 4 s | 5 s |

- **Lasers:** the middle one points at the nearest target when the warning begins, and doesn't turn after that. Someone in the middle of a strip needs 44 units to get out, about 0.2 s of walking. Between two strips there is room for a character from about 170 units away from the boss, so keeping a distance pays off.
- **Waves:** players walk faster than the ring, so from most places there is time to reach a wall. From one end of a 2-screen room to the other the ring takes about 10 s, so two rings can be on their way at once.

### 3. Walls decide with the tests the game already has
- **Laser:** each one ends where a circle as wide as the laser would first touch a wall, closed door or the room's edge (`wallHitT`). A player is hit when their circle touches the resulting strip. The warning draws the same strip.
- **Wave:** a player is hit when the ring crosses their circle and the straight line from where the ring began to their centre is clear (`clearLine`). To draw it, the distance to the first wall is worked out once for each of 720 directions when a ring begins. The ring is drawn only in directions where it hasn't reached a wall.

The ring therefore doesn't bend around corners. That is less like a real blast wave, but it makes "behind a wall" something players can see and trust.

*Alternative:* let the wave spread along walking paths around corners. Then no place is really safe, and nobody could tell where it will arrive.

### 4. The server starts attacks and decides what they do
A browser running ahead goes on with an attack it knows about, but never begins one, and never decides hits, called enemies or rewards. This is the rule for the present boss's shots. The warning appears later by the time an update takes to arrive, and the attack then comes on time. The server sends an update at once when an attack begins, instead of waiting for the next one (up to 50 ms). With a round trip of 200 ms, 0.8 s of warning are left.

*Alternative:* let browsers begin attacks too, as nothing in them is random. The direction depends on where all players are, though, so strips could jump after the player has already reacted.

### 5. One Tiled property for everything that comes later: `appears`
- `boss-half`, for chasers and shooters: they appear when their room's boss has half its health or less, or is defeated.
- `boss-defeated`, for items: they lie there once their room's boss is defeated.

Called enemies have numbers like all others, so counting, clearing a room and the world check work as before. Until they are called they aren't in the state's lists. The state keeps a list `coming` of `{ id, ticks }` for the second in which their marks are shown; those count as "left" for a door. The boss itself remembers that it has called.

Whether an item is there yet follows from the state: its room's boss is still in `bosses`, or it isn't. Nothing extra is stored or sent.

*Alternative:* let the boss make enemies at random places. The designer could then not see or test what happens, and the check couldn't tell whether a room can be cleared.

### 6. The reward has two parts
- **The life** belongs to the kinds `laser-boss` and `wave-boss` and needs nothing in Tiled. The server adds it to everyone alive, in all rooms. There is no upper limit: it follows from the number of such bosses.
- **The power** is an item (`piercing`, `shield`) that the designer places, normally with `appears` = `boss-defeated`. It then follows all rules for items, and could also be hidden elsewhere.

Powers behave like buffs: they stay with a player who dies, and are gone when the player leaves. Having the same power twice changes nothing.

- **Piercing** adds 1 to the damage of every bullet from the player's gun and cannons. A solo player who has bought Survival's highest Piercing level still gets something from it, which "every shot is piercing" would not give them.
- **Shield** uses the `shielded` flag, the ring around the character and the 1 second of safety from Survival. A new `shieldTicks` counts the 30 s until it is back.

### 7. The two rooms
Both are 1920 × 1280. Positions may move a little when they are play-tested.

**Observatory** (laser boss, 60 hits): the teleport is on the left and the boss right of the middle. Six pillars of 100 × 100 stand in two rows, so there is always one to step behind but never a wall that covers everything. Two chasers and a shooter wait there, and two chasers and a shooter are called.

**Old Foundry** (wave boss, 60 hits): the boss is in the middle. Eight short walls, upright and lying, stand around it at two distances, so that from everywhere one can be reached before the ring arrives. Three chasers wait there, and three are called. They make it hard to stay behind one wall.

Each room has a heart that lies there from the start, for groups.

**The way through the world:** the hall gets two teleports on its left side, away from its enemies. The gap in the garden's wall at x = 500 gets a door for the Sun key. The last corridor of the cellar, before its teleport to the garden, gets a door for the Storm key. The note in the hall says so.

### 8. Tests
- Each attack gets tests that try many places in a room and compare "is hit" with "is inside what is drawn", using the same function that the drawing uses for its shape.
- One test walks a player from every free cell of the Old Foundry to the nearest place behind a wall, with the boss at its place, and checks that they arrive before the ring.
- The recorded Survival runs stay as they are.

## Risks / Trade-offs

- **[Too hard with 2 lives, above all solo]** → Warnings of 1 second, a life from each boss, and the choice which one comes first. The numbers are constants in one file and easy to change after the play-test.
- **[Bullets now run once per room]** → A bullet belongs to the room it is in, as already for its edge test. A test compares a run with one room with the result before.
- **[A drawn ring costs time on phones]** → The directions are worked out once per ring, not each frame. The browser check includes a phone-sized screen.
- **[Red strips are hard to tell apart for colour-blind players]** → A strip has an outline and stripes, and the laser itself is bright and solid. The ring has a thick bright edge.
- **[Updates get larger]** → A few numbers per boss and ring. The size is measured with 5 rooms, as last time.
- **[The boss follows a player into a corner where no wall helps]** → It moves only 45 units per second and stands still while it attacks; players can lead it away.
