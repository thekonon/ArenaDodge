# Design

## Context

A solo adventure is one `GameState` in `main.ts`, stepped in the browser. It is plain data. A fresh one is 28 KB of JSON, of which 26 KB are walls and waiting enemies that snapshots already leave out or pack into digits. Items, doors, enemies and puzzles are in it as positions in the lists of the built world, so it only means something together with exactly that world.

A group's adventure is a `GameState` in `GroupSession` on the server. `removeMember` drops a member's things and deletes them at once. `joinAdventure` starts over whenever the one who joins is alone. An empty group isn't ticked and is removed after 5 minutes. Groups have no leader: nobody remembers who created one.

Accounts live in `server/accounts.ts`; `/api/` calls carry the sign-in token, and `hello` carries it on the socket. Items on the ground are marked with the slot of who died with them (`from`), and slots are reused.

## Goals / Non-Goals

**Goals:** no item or coin is lost or doubled by going, coming back, saving and restoring; a save is restored exactly or refused; saving never stalls the games of other groups.

**Non-Goals:** converting old saves, and proving that a solo save wasn't edited by its own player. It can't reach Survival, a wallet or a score.

## Decisions

### 1. One form for every save
`src/adventure/save.ts` turns a state into `{ version, world, state }` and back. Walls are left out and waiting enemies packed, as in `toSnapshot`, but the random numbers stay in. That makes 3 to 30 KB. Saving only the last checkpoint with the inventories would be smaller, but would send players back and need its own rules for what counts as done.

`world` is a hash of the texts of all room files. `version` is raised when the state or the rules change so that old saves would misbehave. A test holds the list of fields of the state and its members and fails when it changes, with a message to raise the version.

### 2. Files
`server/adventures.ts` writes `server-data/adventures/<account id>.solo.json` and `.group.json`, through a temp file that is renamed. One file per save keeps a damaged one from affecting others, and a save every few seconds from rewriting `groups.json` with all groups. Writes are asynchronous with one at a time per file, the latest waiting; stopping the server writes what is pending. Account ids are checked against the id pattern before they become a file name.

### 3. Solo: the browser sends, the server keeps
| Call | Does |
|---|---|
| `GET /api/adventures` | Summaries of both saves: version, world, difficulty, room, time; for the group also its name and players |
| `POST /api/adventures/solo/continue` | The save, and a new ticket |
| `PUT /api/adventures/solo` | Stores a save, with ticket, counter and, on the first save of a new adventure, `begins` |
| `DELETE /api/adventures/solo` | Removes it, with the ticket |

These need the sign-in. The body limit is 256 KB for `PUT` only. The server checks the envelope and the summary, and treats the state as an opaque value that only goes back to the same account. The browser checks it when loading.

- **Ticket:** a random value per started or continued adventure. A save with an old ticket is refused, so a PC left open can't overwrite what was continued on the phone.
- **Counter:** counts up with each save, so a slow earlier request can't overwrite a later one.
- **`begins`:** `new` is refused when a usable save exists; `replace` isn't, and the browser sends it only after the second press. That covers a start while the server was away.

Saves are sent every 300 ticks, on phase changes and on Leave, and with `keepalive` on `pagehide` and when the tab is hidden. Browsers allow 64 KB for such requests, and a test keeps the largest save of a finished run below 48 KB. `sendBeacon` was rejected since it can't carry the sign-in.

### 4. Groups: the server saves by itself
`GroupSession` gets `leader`: the account id of the creator, or null. It is stored in `groups.json`. The group file holds the group's id, name, teleport setting and the save, with the identities of its members (decision 7). It is written every 600 ticks of play, on phase changes, when the last player goes and on stopping. Turning the state into text takes about 0.5 ms, once per group in 10 seconds.

When the server starts, a loaded Adventure group whose leader has a usable save with its id gets that state. Otherwise it is new, as today.

`{ t: 'restore' }` from a signed-in player joins them to the group of their save. If it no longer exists, it is made again with the same id and name first. `create` gets `replace` with the same meaning as in solo; without it the server refuses. The group that is replaced gets `leader = null` and plays on unsaved.

`GroupInfo` gets `savedFor`, the leader's nickname or null, which the menu shows. Nicknames are already public in groups.

### 5. Members who are gone
`GameState` gets `away: { member, ticks }[]`. Keeping them in `players` with a flag was rejected: every rule that loops over players, from aiming to the exit, would need to know the flag.

- `removeMember` moves the member there. `ticks` is 7200 after a lost connection and 0 after Leave with others connected. When the last connected player goes it is 7200 in both cases.
- `stepAdventure` counts `ticks` down on the server. At 0, keys, dynamite and letters are put down where the member was, and the marks on things at their body go. An empty group isn't ticked, so nothing falls while nobody plays.
- Restoring sets every `ticks` above 0 to 18000, since friends need time to join.
- `returnMember` puts them back in the lowest free slot, or at the nearest free place of the room when theirs is blocked.
- `startAdventure` empties `away`. `continueAdventure` brings its members to the checkpoint too, and `giveBack` includes them.

Only keys, dynamite and letters can be needed to get on, so only they fall. Dropping everything, as today and as first planned, contradicts keeping inventories. Dropping nothing could lock a group out for good. Since someone who returns stands exactly where their key lies, they usually pick it up at once.

### 6. Marks instead of slots
Things at a body are marked with a slot, which a newcomer may get while the owner is away. So on going, `from` and `by` marks change from the slot to a mark, a number from 10 up that the entry's member also has as `slot`, and on returning to the new slot. At most 8 entries are kept. The one gone longest, never the leader's, is given up with the existing `leaveItems`, which drops everything they carry.

### 7. Who is who
The browser makes a random 128-bit key with `crypto.getRandomValues`, keeps it in local storage and sends it in `hello`. (`crypto.randomUUID` doesn't exist on pages opened over plain http in the home network.) An identity is the account id, or a SHA-256 hash of key and name. `GroupSession` keeps identities beside the state, so they never reach snapshots, and the group file holds only hashes. A page without a key is a newcomer each time.

If the identity is still connected, the server pings the old connection. Without an answer within 1 second it is closed, and the join goes on. If it answers, it is another window of the same player, and the join is an ordinary one.

### 8. Losing, completing and joining
`loseIfNobodyAlive` returns false while a living member with `ticks` above 0 is away. The adventure can then be `playing` without a living player, which was impossible before: completing needs at least one player at the exit, since 0 of 0 would count. `joinAdventure` starts the adventure only when it has never begun.

### 9. Start screen
Two buttons appear above Play solo while Adventure is selected, with one line each about what they continue. Summaries are fetched when the page opens, after signing in, and on coming back to the start screen. The question for the second press belongs to the lobby and goes when something else is selected.

## Risks / Trade-offs

- **Guests and offline players lose a solo adventure on reload.** → Chosen by the user; the start screen and the menu say so.
- **A teammate who never returns keeps a boss weapon or hearts.** → Nothing in the world needs them. Starting over brings them back.
- **A key is out of reach for 2 minutes** after a lost connection. → The list says who is away.
- **Anyone can join a restored group** and take a place. → As with every group today; what the others own is still kept.
- **Every change of a room ends saved adventures.** → Said on the start screen. Converting would need stable names for everything placed.
- **A last save on closing the page can fail** on a bad connection. → At most 5 seconds are lost.
- **Disk use.** → Two files of up to 256 KB per account, on the host's own PC.
- **An error in the state is saved with it.** → A new adventure can always be started.

## Migration Plan

Server and browsers come from the same build. `groups.json` without a leader loads with none. Going back to the earlier version needs no step: it ignores the new folder and field, and its groups start over as they did. The Docker volume already holds `server-data`.
