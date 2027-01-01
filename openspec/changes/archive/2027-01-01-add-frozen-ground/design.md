# Design

## Context

See proposal.md for why. What shapes the approach:

- `movePlayer` has no memory: each tick it moves a character by `speed × direction`, or returns at once without input. Survival uses the same function.
- A browser in a group repeats its own unused inputs on every update (`prediction.ts`). Whatever decides a movement has to be in the state, or the repetition gives another result than the server.
- Teammates are drawn between the places the server sent, so they need nothing new.
- The ways of enemies are cached for each list of walls (`blockers`, `pathField`). A list that changes means working them all out again.
- `walls` is left out of updates, and browsers take the world's own.

## Goals / Non-Goals

**Goals:**
- Survival's movement gives exactly the same numbers as before.
- The ground is a rule about players only, which keeps enemies and their cached ways untouched.

**Non-Goals:**
- Ground that changes enemies.

## Decisions

### 1. Only players
Snow and ice change players' speed, and holes stop only them. So holes never go into `state.walls`, no way has to be found again, and ice is always more dangerous for players than for what hunts them.

*Alternative:* enemies walk round holes. Every step onto ice would throw away the cached ways of the room, twice per plate.

### 2. Gliding
`Member.glide`: the speed in units per second, or null off the ice. `movePlayer` gets its direction as now. In an adventure, `groundAt(world, p)` then says how to walk:
- usual floor or snow: as now, times 0.6 on snow. `glide` is null
- ice: `glide` begins as the movement of the tick before (remembered in rooms with ice only), moves towards the wanted speed by at most `400 × DT`, and the character moves by it

After walls and holes have pushed the character out, `glide` is what it really moved, divided by `DT`. So a wall takes only the part that went into it. The early return without input stays for everyone who isn't gliding.

400 gives 0.6 seconds from full speed to standing. It is the number most likely to change in the play-test, and has one place in the code.

### 3. Breaking ice
`lay` cuts each `thin-ice` rectangle into plates and numbers them. `state.cracks` holds `{ plate, ticks }` for those that aren't whole. Up to 60 ticks it is cracked and waits there while somebody touches it; from 61 to 360 it is a hole; then it goes from the list. Both happen in `adventureTick`, so a browser shows its own player's cracks at once.

Holes near the player are added to the walls for that one push-out. A hole that has a player's centre inside is taken from the list first.

### 4. Cost in updates
A glide is two numbers per player. At most about 20 plates can be cracked or open for each player at the same time (5 to 6 seconds of walking), so it stays under 1 KB for four.

### 5. Ice Trial
A room of 3 × 1 screens, `ice-trial`, with `practice` and the theme `frost`. T3 in `training`, above its T2, leads there. It stays once the kingdom is there: it is where its ground is explained.

## Risks / Trade-offs

- [Sliding feels bad, above all with a touch stick] → It is tried in a room without danger before anything is built on it. If it does, the number is changed, or the kingdom uses less of it: no other part depends on it.
- [Rounding makes the browser and the server drift apart] → Both compute with the same inputs and numbers, and the 200 ms test allows at most 2 units.
- [A player in a fight is shut in by their own holes] → At most 5 seconds, and everything that makes a fight harder there is the room's designer's choice. The guide says to leave usual floor next to it.
- [Pale blue hides the blue player] → Screenshots of everything on frost are a task of their own.
