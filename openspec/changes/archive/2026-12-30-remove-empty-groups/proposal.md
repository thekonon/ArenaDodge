## Why

Groups stay on the server forever once created, even when nobody plays in them, so the group list fills up with old, empty groups. An empty group should disappear on its own, but not so fast that a page reload or a dropped connection loses it.

## What Changes

- **BREAKING:** a group with no one connected is no longer kept. It is removed, with its saved coins, upgrades and map, **5 minutes** after its last player leaves or disconnects. Anyone joining during those 5 minutes keeps the group, and the clock starts again when the group next becomes empty.
- Until it is removed, an empty group stays in the group list and can be joined as now.
- The save file records, for each group, since when it has been empty. When the server starts:
  - a group empty for 5 minutes or more is removed;
  - any other group keeps counting from its saved time;
  - a group saved while players were in it, or saved before this change, starts its 5 minutes when the server starts (nobody is connected after a restart).
- The group list updates for everyone when a group is removed. Someone trying to join a removed group gets the existing "That group no longer exists." message.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer-lobby`: "Groups are saved on the server" no longer keeps empty groups indefinitely. Two new requirements: "Empty groups are removed" (the 5-minute grace period and the lobby update) and "Empty time survives a restart".

## Impact

- `server/app.ts`: tracks when each group became empty, removes expired groups on a timer, saves and updates the lobby.
- `server/session.ts`: the time the group became empty.
- `server/store.ts`: saves and loads that time, and drops expired groups on load.
- Tests: `server/store.test.ts`, `server/app.test.ts` (with a short grace period and a test clock), and unit tests for the expiry rule.
- No client or message changes.
