# Design

## Context

See proposal.md for the motivation. What shapes the approach:

- The whole game is one `GameState`, advanced by `step` and sent to group members as a snapshot. It has one `mapId` for everyone, and `mapOf(state)` gives the size, start and walls.
- In a group run the browser runs the same rules ahead (`stepAhead`, `src/net/prediction.ts`) and redraws from each server update. `src/render/smoothing.ts` shows any move over 100 units at once.
- `startRun`, `advanceWave`, `updateScore` and `spawnWave` are tied to waves, and `stepShop` to the shop.
- The server and browser are both built by Vite, so both can include the same room files.

## Goals / Non-Goals

**Goals:**
- Survival behaves exactly as before, including its random sequence.
- Solo, the server and the browser's own copy share one set of adventure rules.
- Triggers and effects (plates, doors) can be added later without changing how rooms are stored.

**Non-Goals:**
- A general engine for game modes. There are two.
- Any wiring of triggers in this change.

## Decisions

### 1. All rooms lie on one big hidden map
The rooms are placed side by side with a 200-unit gap, and everything in them is shifted to those coordinates. A teleport only changes a player's x and y. The room someone is in follows from their position, so it is not stored.

*Instead of:* a room id on every player, bullet and wall. That would touch every rule that compares positions, and the snapshot too.

The gap is wider than `MAX_GLIDE`, so smoothing shows a change of room at once. A small helper gives the room at a point. The camera, movement and bullet removal use that room's rectangle where they use the map's today; Survival has a single "room", the whole map.

### 2. `GameState.game` tells the modes apart, and `step` branches once
`game: 'survival' | 'adventure'`. At the top of `step` and `stepAhead`, an adventure goes to `src/adventure/adventure.ts`, which reuses `updateAim`, `fire`, `updateBullets` and the movement code. It never calls waves, score, pickups or the shop. The complete screen is a new phase, `'complete'`.

`MapId` gets the value `'world'`, which `mapOf` answers with the hidden map. It is left out of `MAP_ORDER`, so nobody can choose it, a message can't name it, and teleport mode can't pick it. The aim clamp in `src/net/messages.ts` must cover the world's size.

*Instead of:* a separate state type. The renderer, server session, prediction and smoothing would each need a second version.

### 3. Your own teleport runs ahead, completion does not
A teleport depends only on your own position, so the browser's copy and the server get the same result. Each member has one new field, the teleport they arrived on, cleared once they are over 30 units away. It is in the snapshot, so replaying inputs gives the same answer. Only the server ends the adventure, because that depends on teammates.

### 4. Room files are read by our own small reader, at build time
`import.meta.glob('/world/*.tmj', { query: '?raw' })` puts the files into both builds, and `vite dev` reloads when one changes. A pure function turns the texts into either a world or a list of mistakes. It accepts an object's class in either `class` or `type`, because Tiled versions differ.

*Instead of:* loading files while the server runs. New rooms would work without a build, but the browser and server could then have different worlds.

### 5. The check walks the rooms on a grid
A flood fill with 10-unit cells, for a circle of the player's radius, from the start through each teleport it reaches. It lists rooms, teleports and exits never reached. `npm run check:world` is a small script that loads the game's own check through Vite, because Node can't run the project's TypeScript imports directly. A normal test runs the same check.

### 6. World walls are not sent to browsers
Survival snapshots include `walls`. A large world would send hundreds of rectangles 20 times a second, although each browser has them already. In an adventure, the snapshot's `walls` is empty and the browser fills in its own list. Reusing one list object also keeps the wall caches working.

### 7. The menu belongs to the browser
In solo, an open menu means no ticks. In a group, the browser sends no-key inputs, as an unfocused window does today. The server needs no pause for adventures, and one player can't stop the others.

### 8. A solo adventure is its own state
`main.ts` keeps the Survival `solo` state untouched and makes a separate adventure state with a copy of its progress. The code that saves progress and credits scores only looks at the Survival state. On the server, `takeEndedRun` returns nothing for an adventure.

A group's session starts its adventure when the first member joins, not when it is loaded or left empty.

## Risks / Trade-offs

- [Changing shared movement, camera and bullet code could alter Survival] → The scripted runs in `src/game/recordedRun.ts` and all existing tests must pass unchanged.
- [The browser and server have different worlds after an update, while a page is still open] → The server's position wins and a reload fixes it, as with any rule change today.
- [Sample rooms are written by hand, not in Tiled] → The play-test opens them in Tiled, changes one and saves it.
- [With no enemies or puzzles, there is little to do] → Accepted. This is the base for doors and plates, planned next.
- [A designer can make a one-way route into a room with no way to the exit] → Players can leave with the menu. The guide mentions it, and the check may cover it later.

## Migration Plan

Saved groups without a mode load as Survival. If an older version of the server is started again, it ignores the mode and would treat Adventure groups as Survival groups with no coins; nothing else is lost.
