# Tasks

## 1. Server

- [x] 1.1 Add `server/emptyGroups.ts` with `EMPTY_GROUP_GRACE_MS`, `isExpired` and `loadedEmptySince` (design §2). Verify with unit tests: not expired before 5 minutes, expired at exactly 5 minutes, null never expires; for a loaded time, a missing, invalid or future value gives `now`, and a past one is kept.
- [x] 1.2 Add `GroupSession.emptySince`, and `SavedGroup.emptySince` saved and loaded (design §1, §4). Verify with store tests: round trip, an old file gives null, and an invalid value gives null.
- [x] 1.3 In `app.ts`: set and clear the clock in `leaveGroup` and `joinGroup`, save when a group empties, run the 1-second sweep (cleared on close), and at start-up skip expired groups and re-save (design §1, §3, §4). Add the `emptyGroupGraceMs` and `now` options. Verify with app tests using a fake clock:
  - the last player leaving and the grace passing removes the group from the lobby and from `groups.json`;
  - a join inside the grace keeps it;
  - a disconnect counts like a leave;
  - restarting with a group empty for less than the grace keeps it until the rest of the grace;
  - restarting after the grace drops it from the list and the file;
  - an old file starts the grace at start-up;
  - a join to a removed group gets "That group no longer exists.".

## 2. Check

- [x] 2.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`, and check that no file has CRLF line endings.
- [x] 2.2 Play-test:
  - create a group, leave it, and see it still listed;
  - rejoin within 5 minutes and see the progress kept;
  - leave, wait 5 minutes, and see it vanish from the list on another browser;
  - restart the server within the 5 minutes and see it still listed.

## Workflow follow-up

- Commit, archive with the spec sync, merge to `master` and delete the branch when the user confirms.
