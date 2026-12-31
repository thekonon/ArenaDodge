# Design

## Context

- **Today:** the browser sends its input 60 times a second. `GroupSession.setInput` keeps only the latest, `tick()` steps the game with it, and `server/app.ts` sends the whole state to every member after every tick. `src/main.ts` draws that state as it arrives.
- **The rules can run in the browser:** `step(state, inputs)` is the same code solo uses. A tick took about 0.02 ms in a two-player wave 15 on the development PC, and equal inputs gave equal games.
- **Constraints found in the code:**
  - Updates leave out `rng`. Random numbers are drawn in `advanceWave` (spawning, walls), `updatePowerUps`, `fireVolley` and `pickTeleport`.
  - Enemies, shooters and shots have no ids.
  - The path caches in `src/game/walls.ts` are keyed by the wall list *object*. Every parsed update holds new objects, so running the rules on it would recompute the paths each time, which is slow on large maps.
- **Measured:** an update is 2–6 KB of JSON, so 1–3 Mbit/s per player at 60 a second.

## Goals / Non-Goals

**Goals:**
- One set of game rules. The browser's copy uses the server's functions, not a rewritten version.
- With a steady connection and no teammate interfering, the browser's guess is exactly right, so there is nothing to correct.
- Prediction, input queue and smoothing are plain modules, tested with a fake network and no browser.

**Non-Goals:**
- Hiding every wrong guess about enemies. Teammates' actions can't be known in advance.
- Supporting old tabs with a new server beyond not breaking them.

## Decisions

### The browser runs the run ahead, from the server's last state

For each update in a run, the browser takes the server's state, drops its own inputs the server has already used, and replays the rest on top. Each new local tick then adds one more. This shows the game at the moment the player's latest input will reach the server, so what they shoot at is where the server will have it.

- The parsed update is used only once, so it is changed in place and needs no copy. Values the server decides are set aside first (see below).
- The local copy stands still once 30 ticks (half a second) have passed without an update, while inputs are still sent and kept. A replay covers at most 60 ticks. The two limits are separate so that a long but steady ping doesn't stop the local copy.
- Updates are only stored when they arrive, and the replay runs at the next tick. After a stall, a burst of old updates then costs one replay, not one each.
- *Alternative: predict only your own character and draw the rest late.* It is simpler, but enemies would be shown a round trip in the past while you are in the present, so touching and dodging would look wrong far more often.
- *Alternative: every browser runs the game and syncs every few seconds.* Measured: with 100 ms delay, 87–90% of three-second fights in waves 8 and 15 ended differently on two screens.

### A run's tick is split into actions and outcomes

`step.ts` gets one function for the playing tick, used by both sides, with a switch for whether outcomes count. The order of the parts does not change. The local copy leaves out:

| Left out | Why |
|---|---|
| Pausing, `advanceWave`, `shortenClearedWave` | Waves, spawns and teleports come from the server; also draws random numbers |
| `updatePowerUps`, `updateScore`, `resolveEnemyCollisions` | Pickups, score, hits and the end of the run are the server's |
| The boss's volley (`fireVolley`) | Its spread is random; the shots appear with the next update |

Bullets, grenades and the laser do remove enemies locally, so shots feel right. Their side effects (`hits`, `bossBonus`, kills towards a life, a picked teleport) are hidden by the next decision.

- *Alternative: send `rng`, so spawns can be predicted too.* It would let a modified browser look ahead at spawns and pickups, and saves one round trip on something no one is waiting for.

### What the server decides is always drawn from its last update

Before replaying, the browser keeps the update's `score`, `hits`, `bossBonus`, `wave`, `waveTicks`, `teleportTo`, `pickup`, `progress`, and each member's `lives`, `shielded`, `invulnerableTicks`, `killsTowardLife`, `wavesTowardLife` and `out`. They are put back into the state that is drawn. Grenades, lasers and turrets held do come from the local copy, so using one shows at once.

### Inputs carry numbers

- Client to server: `{ t: 'input', n, seen, input }`. `n` counts up from 1 after each `joined`. `seen` is the `at` of the newest update received.
- Server to client: `{ t: 'snap', you, ack, at, state }`. `ack` is the last `n` used for this member, and `at` is the server's clock in ms.
- Checks: `n` must be a whole number above the last one received, and `seen` a finite number no later than the newest `at` sent. Otherwise the message is ignored. Messages without `n` (an old tab) are merged until a tick uses them, exactly as today.
- An unfocused but visible window, and a phone held upright, now send all-off inputs every tick instead of once, because the numbering drives the local copy. A hidden tab still sends one and stops.

### The server queues inputs

`GroupSession` holds a queue per member and takes one input per tick.

- **Empty queue:** the last input's held keys, sticks and aim are used again without its one-tick presses (`ONE_TICK_FLAGS`), as today.
- **Too long:** above 6 waiting, the oldest are merged until 6 are left. If the queue never got below 2 for 60 ticks, the surplus is merged down to 1, so a stall leaves no lasting delay.
- **Merging** keeps the later input's held values and every one-tick press of both. The `ack` jumps over the merged one, and the browser corrects the small difference.
- **Speed:** one input per tick is also what stops a modified browser from moving faster.
- The queue is used in the shop as well, so there is one path for inputs.

### Update rate and slow connections

- During a run an update goes out every third tick (20 a second), and at once when the shop or pause shop opens or closes. In the shop every tick is sent, as today: shopping isn't predicted, and dragging a cannon would otherwise get slower.
- The server compares the `at` it last sent a member with their `seen`. More than 500 ms apart, it sends that member one update per second until they catch up. This replaces the 1 MB limit as the usual guard; the limit stays as a last resort. `bufferedAmount` alone is not enough, since the operating system's own buffers hide a lot of waiting data.

### Wall lists keep their identity

When an update's `walls` have the same content as the last one's, the browser reuses the previous list object. The same goes for `builtWalls`, compared by place and size, with the health copied over. The path caches then stay warm, as on the server.

### The browser remembers paths per target

Found while measuring: the server's cache keeps only the latest path field, so replaying a second in which the player walks through several cells computed each cell's field again, taking 11–24 ms per replay on Fortress. The local copy therefore remembers one field per target cell and takes the nearest of them, up to 48 fields per layout and size. The distances are exactly the same, and the server's path-finding is untouched.

### Smoothing is only for drawing

It never feeds back into the local copy.

- **Your character and enemies:** after an update, the difference between where something was drawn and where it now is becomes an offset that shrinks to nothing in about 200 ms. Above 100 units it is dropped at once. The camera follows your drawn position, and the cursor's map point is worked out from the same view.
- **Matching enemies without ids:** each enemy takes the nearest old one of its kind within 32 units, otherwise no offset. A wrong match costs a slightly odd glide, nothing more.
  - *Alternative: give enemies ids.* It would touch the game state, its messages and many tests for a purely visual gain.
- **Teammates:** drawn between the last positions received, 100 ms (two updates) behind. In the local copy they stand where the server last had them, because enemies choose whom to chase by it.
- **Shots:** not smoothed. They are quick and mostly predicted exactly.

### Where the code goes

- `src/net/prediction.ts`: unacknowledged inputs, replay, the values kept from the server, wall list reuse.
- `src/render/smoothing.ts`: offsets and teammates' positions; returns the state to draw.
- `src/main.ts` only connects them. In the shop, or paused, it draws the server's state directly.

### Artificial ping

`SIMULATED_PING_MS=100 npm run server:start` makes the server hold every message for half of it in each direction, keeping their order. It is off by default and logged at the start when on. It is an environment variable like `PORT`, so it also works with Docker and on Windows (`$env:SIMULATED_PING_MS=100`).

## Risks / Trade-offs

- [A player is hit by something they dodged on their screen] → Accepted by the user. The play-test at 100 ms checks how often it is noticed.
- [An enemy touches you on your screen and nothing happens for a moment] → Same cause, lasts one round trip; the hit then shows if the server agrees.
- [The local copy and the server drift apart by a bug, giving constant small corrections] → A test plays a run through a fake network and requires zero correction for a lone player without hits.
- [Browsers differ in the last digit of `Math.sin` or `Math.hypot`] → Every update starts again from the server's state, so differences can't add up.
- [Phones: replaying many ticks, or path-finding on large maps] → At most 60 ticks per replay, one replay per tick, and warm path caches. Measured on Fortress as a task.
- [Splitting `step.ts` changes the rules by accident] → The server's side keeps the same order, and all existing tests must pass unchanged.
- [Less frequent updates look rougher when watching] → The local copy moves the world between updates for watchers and players who are out too.

## Migration Plan

Deploy the server and the page together, as always (one image). Open tabs keep working without the improvement until reloaded. There is nothing to migrate in saved files; to go back, start the previous version.
