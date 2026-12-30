## Context

`server/app.ts` keeps every `GroupSession` in a `groups` map, created on `create` and loaded from `groups.json` at start. `leaveGroup` removes a member (on `leave`, on another `create`/`join`, and on socket close), but the group itself is never deleted. The tick loop skips groups with no members. `store.ts` saves `{ id, name, progress, mapId }` per group with a debounce. A `join` for an unknown id already answers "That group no longer exists."

## Goals / Non-Goals

**Goals:** remove a group (and its save) 5 minutes after it becomes empty; keep that clock across restarts; keep the lobby and the file in step.

**Non-Goals:** a host command to delete groups, a configurable limit in the UI, or any client change.

## Decisions

### 1. Where the clock lives
- `GroupSession.emptySince: number | null` (epoch ms). It is set by the server, not the simulation, so the game state and snapshots are untouched.
- `app.ts` sets it to `now()` in `leaveGroup` when `memberCount` reaches 0, and clears it in `joinGroup` once the member is added.
- A new group is created with `null`, and its creator joins at once.

### 2. The expiry rule (pure, tested)
In a new `server/emptyGroups.ts`:
- `EMPTY_GROUP_GRACE_MS = 5 * 60_000`;
- `isExpired(emptySince, now, graceMs)`: true when `emptySince !== null && now - emptySince >= graceMs`;
- `loadedEmptySince(saved, now)`: the saved time if it is a finite number not in the future, otherwise `now`. A missing value covers both old saves and groups saved while occupied, since nobody is connected after a restart.

### 3. Removing groups
- `app.ts` runs a sweep every second (a `setInterval`, cleared in `close`).
- The sweep deletes each group with `memberCount === 0` that `isExpired`, logs `[groups] removed empty group "<name>"`, and then, if any were removed, calls `saveGroups()` and `broadcastLobby()`.
- **Options:** `ServerOptions` gains `emptyGroupGraceMs?` (default `EMPTY_GROUP_GRACE_MS`) and `now?: () => number` (default `Date.now`), so tests can use a short grace and a fake clock.

### 4. Saving and loading
- `SavedGroup` gains `emptySince: number | null`, written by `saveGroups` from each session.
- **Load:** `store.load()` stays a plain parser; it returns the raw `emptySince` (a finite number, or null).
- **Start-up in `app.ts`:**
  - each group's time is `loadedEmptySince(saved, now())`;
  - a group already expired is skipped and logged;
  - if any were skipped, the file is saved again, so they're gone from it.
- The save happens on removal and on load-time skips. An empty group's time is saved when it becomes empty, because `leaveGroup` calls `saveGroups()` when the group empties.

## Risks / Trade-offs

- **Lost progress:** a group's upgrades are lost 5 minutes after everyone leaves. This is the requested behaviour and is noted as BREAKING in the proposal.
- **Clock jumps:** a wall-clock change could expire groups early or late. This is acceptable for a home server; a saved time in the future is treated as "now".
- **Race with join:** a join that arrives after the sweep removed the group gets the existing "no longer exists" error. The sweep and message handling run on one thread, so a group can't be removed while a member is in it.
