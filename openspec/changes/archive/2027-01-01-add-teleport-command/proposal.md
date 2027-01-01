# Proposal

## Why

The host can hand out items, but can't move anyone. Trying out a room far into the world, bringing a late friend to the group or freeing a stuck player means walking all the way, through every locked door and closed arena.

## What Changes

- The server window gets two commands: `rooms` lists all rooms with their ids, and `teleport <player> <room or player>` sends a player of an Adventure group to a room (`teleport Ana throne`) or to a teammate (`teleport Ana Ben`).
- In a solo adventure the browser's console does the same with `adventure.rooms()` and `adventure.teleport("throne")`. It refuses in a group.
- Players arrive at the room's entrance, where they would first come in on foot, with the usual second of safety. Next to a teammate they arrive exactly where that one stands.
- It works into and out of arenas and fight rooms, also during a fight, and past locked doors.
- `world/README.md` explains the commands.

**Out of scope:** teleporting from inside the game or by other players, moving a whole group at once, sending someone to a position within a room, teleporting in Survival, moving dead players or bringing them back, opening the doors that were skipped, and a message on the player's screen (they see the new room and its name).

## Capabilities

### New Capabilities
- `teleport-command`: listing the rooms, and sending a player to a room or a teammate from the server window or, solo, from the browser's console.

### Modified Capabilities

- `adventure-bosses`: the host can take a player out of an arena during the fight.
- `adventure-fights`: the same for a fight room.

## Impact

- **Rules:** a new file in `src/adventure/` for the list, the entrance of a room and the move itself.
- **Server:** `server/commands.ts` (two commands and the help).
- **Browser:** `src/main.ts` (two functions in the console's `adventure`).
- **Text:** `world/README.md`.
- No new messages between browser and server, no new dependencies, and nothing changes in saved files.
