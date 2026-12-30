## Why

A long group run stays on one map from start to end, so once a group has found its spot, every wave plays the same. Teleport mode lets a group choose a run that changes: each boss they defeat takes them to another arena, where they must find their footing again.

## What Changes

- **A setting for groups:** the group shop's map line also shows "Teleport: off" or "on". Any member switches it with T or a tap. It is off by default, saved with the group, and can't be changed while a run is paused. Like changing the map, switching clears every ready mark.
- **After a boss is defeated with the mode on:** one of the other four maps is picked at random. During the usual 3 seconds before the next wave, the screen says where the group is going, for example "Teleporting to Ruins in 3".
- **The teleport:** when the next wave starts, every player still in the run is at the new map's start point and the wave spawns there.
- **What stays behind:** placed turrets, built walls, pickups, and every shot and grenade in the air. No coins are paid back. Players keep everything they carry, including turrets they haven't placed.
- **The chosen map** is only where a run starts. The group's choice in the shop, the lobby list and the save does not change when they teleport, and the next run starts there again.
- **Unchanged:** solo play, and groups with the mode off.

## Capabilities

### New Capabilities

- `teleport-mode`: the group setting, how the next map is picked, the countdown message, and what moves and what stays behind.

### Modified Capabilities

- `game-maps`: with teleport mode on, a run can move to other maps after it starts.
- `built-walls`: built walls are also gone after a teleport.
- `turrets`: placed turrets are also gone after a teleport.
- `multiplayer-lobby`: the setting is saved with the group, and the list shows the group's chosen map even while they are elsewhere.

## Impact

- **Game rules:** a new `src/game/teleport.ts`; `src/game/boss.ts` (picks the map), `src/game/enemies.ts` (teleports as the wave changes), `src/game/state.ts`, `src/game/types.ts`, `src/game/mapChoice.ts`, `src/game/step.ts`.
- **Input and network:** a new `teleport` input flag in `src/input/keyboard.ts`, `src/net/messages.ts` and `server/session.ts`.
- **Server:** `server/session.ts`, `server/store.ts` and `server/app.ts` save and load the setting. Older saves load with it off.
- **Screen:** `src/render/shopLayout.ts`, `src/render/ui.ts`, `src/render/prompts.ts` and `src/game/hud.ts`.
