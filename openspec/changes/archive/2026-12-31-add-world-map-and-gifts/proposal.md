# Proposal

## Why

The adventure world now has 19 rooms, and players have no way to see where they have been or how the rooms are connected. The host and the designer also have no way to hand out an item, for example to help a stuck group or to try out a room behind a locked door.

## What Changes

- M opens a map during an adventure (a Map button on touch screens). It shows what has been explored so far: each room fills in piece by piece as it comes into view, with its walls, doors, teleports and shops, and lines between connected teleports. Rooms nobody has entered are not on it.
- In a group everyone shares one map, also those who join later, and sees their teammates on it.
- The map can be moved and zoomed. Like the inventory, it holds a solo adventure, while a group plays on.
- The server window gets two commands: `items` lists every item with its id, and `give <item> <player>` gives one to a player in an Adventure group.
- In a solo adventure the browser's console (F12) does the same with `adventure.items()` and `adventure.give("speed")`. It refuses in a group.
- Signs can name the new control with `{map}`; the sign at the start and the help line mention it.

**Out of scope:** a map for Survival (M still changes the map in its shop), a small map that is always on screen, items and enemies on the map, own markers, keeping the map after the adventure ends or restarts, gifts of coins, gifts in Survival, taking items away, and typed commands inside the game itself.

## Capabilities

### New Capabilities
- `adventure-map`: what the map of an adventure shows, how exploring fills it, sharing it in a group, and using it.
- `item-gifts`: the ids of items, listing them, and giving them to players from the server window or, solo, the browser's console.

### Modified Capabilities
- `adventure-mode`: the help line also names M for the map.
- `adventure-rooms`: signs may use `{map}`.
- `adventure-kingdoms`: the signs in the starting area also name the map.

## Impact

- **Rules:** the game state gets the explored parts of the world; new files for exploring, the map's layout and gifts in `src/adventure/`; more item numbers in `src/adventure/carried.ts`.
- **Screen:** a new window in `src/ui/`, one more panel and touch button, help line and signs, `src/main.ts`, `index.html`.
- **Server:** `server/commands.ts`, `server/main.ts` and `server/app.ts` (the commands need the groups). Updates of adventures grow by a few hundred bytes at most.
- **World:** the sign in `world/start.tmj`, and `world/README.md`.
- No new dependencies, and nothing changes in saved files. Pages and server have to be of the same version, as before.
