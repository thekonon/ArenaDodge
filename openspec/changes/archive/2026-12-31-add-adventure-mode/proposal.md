# Proposal

## Why

The game has one way to play: survive as long as you can. The user wants a second one, where a player or a group explores a world the user designs and finds the way out. This first step builds the world itself (rooms, teleports, an exit and a way to draw rooms), so puzzles, hazards and enemies can be added to it later.

## What Changes

- **Survival or Adventure:** the lobby offers both, for solo and when creating a group. Survival is today's game and doesn't change. A group's mode is chosen when it is created and stays the same.
- **A world of rooms:** each room is one screen or larger, with its own walls. Rooms are connected by teleports.
- **Each player teleports alone,** so a group can split up. Your view stays in your own room, and the player list says which room each teammate is in.
- **The exit:** the adventure is complete when every player stands on it. Everyone then sees the time it took and can play again.
- **Shooting for fun:** you aim and shoot as in Survival, though there is nothing to hit yet. In solo, your bought gun upgrades and cannons work. An adventure group has no shop, so its players have the basic gun.
- **The same walking speed for everyone:** Movement Speed upgrades and rank don't count, so later timed puzzles work for every player.
- **A menu in the adventure** (P, Esc or the Pause button) to continue or leave. In a group, the others play on.
- **Rooms are drawn in Tiled,** a free map editor, one file per room in a `world` folder. The game loads them when it is built.
- **A check of the world** lists mistakes such as a teleport that leads nowhere or an exit nobody can reach.
- **A sample world** of 3 rooms and a short guide, to copy and change.

**Out of scope:**
- doors, keys, buttons and pressure plates (planned next), hazards, checkpoints, pushable blocks, and enemies
- several worlds to choose from, saving progress in an adventure, and best times
- a shop, coins, score, lives, pickups, grenades, lasers, turrets and built walls in adventure
- drawing floors or decorations in Tiled, an editor inside the game, and adding rooms without building the game again
- switching an existing group between the two modes

## Capabilities

### New Capabilities

- `adventure-mode`: playing an adventure alone or in a group: rooms, teleports, the exit, shooting, the menu, joining and leaving.
- `adventure-rooms`: how rooms are drawn in Tiled, what a room file may contain, the check that reports mistakes, and the sample world.

### Modified Capabilities

- `multiplayer-lobby`: the choice between Survival and Adventure; groups have a mode, which is shown in the list and saved.
- `game-session`: Space on the start screen starts the selected mode.

## Impact

- **Game rules:** new files in `src/adventure/` (reading room files, checking the world, adventure rules). Small changes in `src/game/` where the map, camera, movement, bullets and tick are worked out.
- **Group play:** `src/net/messages.ts`, `src/net/prediction.ts`, `server/session.ts`, `server/store.ts`, `server/app.ts`. Saved groups from before this change load as Survival groups.
- **Screen and lobby:** `src/main.ts`, `src/lobby/`, `src/render/`, `src/storage/settingsStore.ts`, `src/ui/`.
- **New folder `world/`** with the rooms and the guide, and a new command `npm run check:world`.
- **Dependencies:** none added. Tiled is only needed to draw rooms, not to play or build.
