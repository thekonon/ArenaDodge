# Proposal

## Why

The host can hand out items and move players, but can't help anyone who is dead: both commands refuse them. Getting someone back takes a living teammate, a heart and two commands, and a solo player or a whole group that died can only start the adventure again from the beginning.

## What Changes

- The server window gets the command `respawn <player>`, which brings back a dead player of an Adventure group (`respawn Ana`, or `respawn Ana in Friends`).
- In a solo adventure the browser's console does the same with `adventure.respawn()`. It refuses in a group.
- The player stands up where they died, with all the lives they had at most, and safe for 2 seconds. What they dropped still lies there. No heart is needed or used up.
- It also rescues an adventure that is lost, as long as nobody has started it again: it goes on where it stopped, with the same doors, bosses, waves and time.
- `world/README.md` explains the command.

**Out of scope:** respawning in Survival (it has its own way to buy teammates back), bringing back several players with one command, choosing the place or the number of lives (`teleport` and `give life` work afterwards), undoing a restart, respawning from inside the game or by other players, a message on the player's screen, and new wording for what `give` and `teleport` answer about dead players.

## Capabilities

### New Capabilities
- `respawn-command`: bringing a dead player back from the server window or, solo, from the browser's console, also after the adventure was lost.

### Modified Capabilities
- `adventure-enemies`: a lost adventure can go on when the host, or a solo player, brings someone back.

## Impact

- **Rules:** `src/adventure/lives.ts` (bringing back, shared with hearts), a new `src/adventure/respawn.ts`, and the order of the last steps of a tick in `src/adventure/adventure.ts`.
- **Server:** `server/commands.ts` (one command and the help).
- **Browser:** `src/main.ts` (one function in the console's `adventure`).
- **Text:** `world/README.md`.
- No new messages between browser and server, no new dependencies, and nothing changes in saved files.
