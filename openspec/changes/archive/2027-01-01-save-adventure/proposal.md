# Proposal

## Why

An adventure takes 20 to 30 minutes or more, and a reload, a closed tab or a dropped connection ends it. A solo player starts from the beginning. A group member comes back with nothing, and a group that stops for the evening can never finish what it began.

## What Changes

- **Saved on the server, for signed-in players.** Each account keeps one solo adventure and one group adventure. Guests play as before, and nothing of theirs is saved.
- **Solo:** the adventure saves itself while it is played. The start screen then shows **Continue adventure**, on any device where the player signs in. They go on exactly where they were.
- **Groups have a leader:** whoever created the group, for good. If they were signed in, the group's adventure is saved for them while anyone plays it.
- **The leader can restore it later,** after minutes or weeks and after a restart of the server. The group is then in the list again, and the others join as usual.
- **Everyone's things are kept.** Whoever reloads, loses the connection or uses Leave gets their place, lives, items, coins, weapons, bought and crafted things back when they join again, however late.
- **Nobody is stuck without a key:** the keys, dynamite and letters of someone who is gone fall to the ground, at once after Leave and after 2 minutes otherwise, while others play on.
- **A new adventure replaces the saved one** of its kind, after a second press. Completing an adventure, or losing it with no way to continue, removes its save.
- **A group's adventure waits** while nobody is connected, instead of starting over, and isn't lost just because the last living player reloads.

**Out of scope:**
- saving for guests, or in the browser while the server can't be reached
- more than one saved adventure of each kind, saving by hand, or going back to an earlier save
- passing on the lead, other rights for the leader, or restoring by another member
- keeping a place free for friends, or groups that only some players can join
- joining the group again by itself after a reload; the player presses Join
- saves that survive a change of the rooms or of the game's rules; the player is told that such a save can't be continued
- Survival: its runs still end with a reload

## Capabilities

### New Capabilities

- `adventure-save`: saved adventures of an account, the group's leader, restoring a group's adventure, and coming back into one.

### Modified Capabilities

- `adventure-mode`: what happens to an adventure when a player leaves or everyone is gone, and who starts at the start point.
- `adventure-items`: what falls to the ground when someone goes, and what stays theirs.
- `adventure-shop`: coins and bought things stay with who goes.
- `adventure-weapons`: the three boss weapons stay with an owner who goes.
- `adventure-enemies`: when an adventure is lost while a living player is away, and dead players who come back.
- `multiplayer-lobby`: what remains of an Adventure group that is removed or loaded after a restart.

## Impact

- **Game rules:** `src/game/group.ts`, `src/game/types.ts` and, in `src/adventure/`, `adventure.ts`, `items.ts` and `checkpoints.ts`.
- **Server:** a new `server/adventures.ts` with the saves, new calls in `server/api.ts`, and `server/session.ts`, `app.ts` and `store.ts`. New files in `server-data/adventures/`, usually 5 to 30 KB each.
- **Browser:** saving and continuing in `src/main.ts`, the account calls in `src/account/api.ts`, the lobby and the adventure menu.
- **Messages:** `hello`, `create` and the group list get new fields, and restoring is a new message.
- **Behaviour players know:** leaving and joining again no longer brings a dead player back to life, and the things of someone who goes are no longer there for the others, except keys, dynamite and letters.
- **Dependencies:** none added.
