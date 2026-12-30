# Proposal

## Why

Every run is played on Divide, and the old one-screen arena is hidden. Players want to choose where they play, and want bigger maps with places to hide and dig in: rooms, alcoves and a keep they can fortify with the new walls and turrets.

## What Changes

### Five maps
- **Arena:** the old one-screen arena, exactly as it was (random wave walls, enemies from the edges). Now offered to players.
- **Divide:** the current map, unchanged (3 × 3 screens).
- **Ruins (new, 4 × 4 screens):** you start in an open plaza in the middle. Ruined buildings surround it: rooms with one or two doorways and inner corners to hold, plus broken wall pieces for cover.
- **Canyon (new, 5 × 3 screens):** three long bands joined by narrow passes, with dead-end alcoves and caves along the band walls to hide in. Fights happen at chokepoints.
- **Fortress (new, 4 × 4 screens):** you start inside a walled keep in the centre, with a gate on each side. Small bunkers are scattered over the open field around it.
- **The new maps' shared rules:** enemies arrive from just off-screen with a short way in, pickups appear on screen, and there are no random wave walls. Every gap is wide enough for the boss, and every part of the map can be reached.

### Choosing a map
- **Map cards:** each map is shown as a card with its name, its size (for example "4 × 4 screens") and a small preview of its walls and start point.
- **In the lobby:** the start screen's lobby shows the five cards. The selected one is used by Play solo (and Space) and by Create group.
  - The choice is remembered in the browser. The first visit selects Divide.
- **In the shop:** after a run (and in a new group's "GET READY" shop), **M** or a tap on the map line opens a "Choose map" popup with the same cards.
  - Keys 1–5 or a click or tap pick a map. Esc or M closes the popup.
  - In a group any member can change the map. Changing it clears everyone's ready mark, and every member sees the new map.
  - The pause shop has no map choice, since the run is still going.
  - The shop shows the current map's name and size under the prompt.
- **Group list:** each group's entry shows the map it plays.

### Elsewhere
- **The server** saves each group's map with its progress. A saved group without one gets Divide.
- **Spawns and pickups:** the off-screen spawn and on-screen pickup rules, written for Divide, also apply to Ruins, Canyon and Fortress.

## Out of scope

- Voting on maps, or random map rotation.
- Map-specific enemies, upgrades or scores. The wallet and upgrades are shared across maps.
- Changing the map in the middle of a run.
- Loosening the rule that a built wall can't seal off an area: hideouts narrow their entrances but never close them.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `game-maps`:
  - modified requirement: runs are played on the chosen map;
  - new requirements: the large maps follow Divide's spawn and pickup rules; the Arena, Ruins, Canyon and Fortress maps; rules every map keeps; map cards; choosing a map in the lobby; changing the map in the shop.
- `multiplayer-lobby`:
  - modified requirements: a group is created on the selected map, and the map is saved with the group;
  - new requirement: the map cards in the lobby, and the map in each group list entry.

## Impact

- **Simulation (`src/game`):**
  - `maps.ts`: three new maps, map names and sizes, and preview geometry;
  - `types.ts`: `MapId` gains 'ruins', 'canyon' and 'fortress'; `Member.mapMenuOpen`; a `mapMenu` input flag;
  - `step.ts`: the shop's map popup;
  - a new `setMap` that switches a game's map between runs.
- **Client:**
  - `lobby/lobby.ts`: the map cards, remembered via `storage/settingsStore.ts` or a new map store;
  - `render/ui.ts` and `render/shopLayout.ts`: the shop's map line, the popup and its taps;
  - a shared preview drawer;
  - `main.ts`: switches the solo game's map before starting.
- **Network and server:**
  - `net/messages.ts`: `create` carries an optional map, `GroupInfo` carries the map, and the `mapMenu` flag is added;
  - `server/app.ts`, `session.ts` and `store.ts`: the group's map, saved and loaded.
- **Tests:** map validity sweeps (connectivity, boss fit, spawns), shop popup, lobby model, messages, store, and session. The existing replays are unchanged.
