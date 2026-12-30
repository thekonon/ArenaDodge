## Context

- **Boss defeat:** `damageBoss` in `src/game/boss.ts` removes the boss and sets `waveTicks` so that the next wave starts in 3 seconds.
- **Next wave:** `advanceWave` in `src/game/enemies.ts` raises the wave, credits lives and calls `spawnWave`, which drops the old enemies, spawns the new ones around the active players and then rebuilds `state.walls` from the map. Spawning checks the walls that stand before that rebuild.
- **Map:** `state.mapId` is both the map being played and the group's saved choice (`GroupSession.mapId`, the lobby list and `groups.json` read it). `setMap` changes it only between runs, and `startRun` plays on whatever it holds.
- **Screen:** the browser draws the state it receives, with no smoothing between positions, so a jump looks like a jump. The camera follows an active player, also for those who are out.
- **Path-finding** caches by the wall list object, so new walls give new paths.

## Goals / Non-Goals

**Goals:**
- A teleport that can't be mistaken for a bug: announced, and with no leftovers from the old map.
- Runs without the mode behave exactly as before, including their random numbers.

**Non-Goals:**
- Teleport mode in solo, or switching it during a run.
- Choosing or excluding destination maps.
- Different difficulty per map.
- Paying back or carrying over placed items. The user chose that they are lost.

## Decisions

- **The current map and the chosen map become two fields.** `state.mapId` stays "the map being played", so all map, camera and wall code is untouched. A new `state.chosenMapId` is what the shop's map line, the map popup's highlight, `GroupSession.mapId` (list and save) and `startRun` use. `setMap` compares with and sets `chosenMapId`, and moves the scene as today. In solo the two are always equal.
  - Alternative: put `mapId` back when the run ends. That would redraw the final scene behind the shop on the wrong map, and a server stopped mid-run would save the wrong one.
- **`state.teleportMode: boolean`** is part of the game state, so every member sees it. It is not part of `Progress`, which solo saves share. Switching raises `progressRevision`, which is what already triggers a save of the group.
- **`state.teleportTo: MapId | null`** is set in `damageBoss` when the mode is on, from `MAP_ORDER` without the current map, using the game's own random generator. The number is drawn only when the mode is on, so every other run and recorded test stays identical. Picking at the defeat, not at the teleport, lets the countdown name the map.
- **The move happens in `advanceWave`, before `spawnWave`,** through `teleport(state)` in a new `src/game/teleport.ts`. Before spawning, it must have set:
  - `mapId`, and `walls` to the new map's own walls, because spawn points are checked against them;
  - active players around the new start with `startPosition`;
  - `turrets`, `builtWalls`, `bullets`, `bossShots`, `shooterShots`, `grenades`, `blasts` and `laserBeams` to empty, and `pickup` and `teleportTo` to null.
- **A turret ghost being placed** stays with its player: it follows the cursor and its turret is still held.
- **`startRun` clears `teleportTo`** and sets `mapId` from `chosenMapId`. A run that ends during the countdown therefore leaves nothing pending.
- **No extra safety time on arrival.** Enemies already appear at least 200 units away and, on large maps, off screen.
- **T toggles it,** as a new `teleport` flag that goes into `INPUT_FLAGS` and the server's `ONE_TICK_FLAGS`. Without the second, one press would toggle on several ticks. `stepMemberShop` accepts it only in a group, not paused, and after the checks for open popups.
- **Layout:** the shop has no free line, so in a group's shop the map line (y 612) is shared: the map part centred at about x 330 and "Teleport: off · T: switch" at about x 700, each with its own tap box. Solo keeps its centred map line. Final numbers come from screenshots with the longest map text.
- **Countdown text** comes from a function in `src/game/hud.ts` using `secondsUntilNextWave`, drawn large in the upper middle of the screen, clear of the wave line and the health bar.

## Risks / Trade-offs

- **Arena is one screen.** Arriving there in a late wave with many enemies is much harder than on a large map. That is the gamble of the mode, and every map is equally likely as asked.
- **Items placed on a boss wave are worth less,** since they are lost when the boss falls. The countdown message says a teleport is coming, but not that items are lost.
- **First paths on a new map** cost one larger calculation on the server at the teleport, as at a run's start. The task list includes measuring it.
- **An old browser tab with a new server** can't switch the mode or show the countdown, but still draws the right map. Reloading fixes it.
