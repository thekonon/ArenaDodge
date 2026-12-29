# Design

## Context

See proposal.md for why we're making this change. Today the whole game runs in the browser:
- `src/game/` is a pure, seeded, fixed-tick simulation. `step(state, input)` advances `GameState` by 1/60 s.
- `main.ts` drives it with a fixed-step loop, the keyboard and the mouse, and saves `progress` to local storage when `progressRevision` changes.
- The renderer (PixiJS for the world, plus a Canvas 2D UI layer) only ever reads `GameState`.

The simulation assumes exactly one player:
- the `GameState` fields `player`, `aimDir`, `fireCooldownTicks` and `shotsFired`;
- the shop UI fields `resetArmed`, `layoutOpen`, `dragCannon`, `dragChanged` and `pointerWasDown`.

These are used in about 46 places in source and 133 in tests.

The project's constraints still hold:
- the game logic stays separate from rendering and input, and can be tested without a browser;
- the scripts must work on Windows.

## Goals / Non-Goals

**Goals:**
- **One simulation for solo and co-op.** The server runs the same `step()` code with N players. Solo with one player behaves exactly as today, with the same RNG draws, so every existing behaviour test still holds after a mechanical rename.
- **The server is the only authority in a group.** Browsers send inputs and draw snapshots, so the game state can't disagree between players and can't be cheated from one browser.
- **Everything testable runs in Vitest without a browser:** the multi-player rules, message checks, group sessions with a fake clock, saving and loading, and one end-to-end test with a real server and WebSocket clients.

**Non-Goals:**
- Lag compensation, client prediction or interpolation. Home-network delay of a few milliseconds is fine at 60 snapshots per second.
- Reconnecting a dropped player to their own character mid-run. They're out and play again from the next run.

## Decisions

### 1. `players[]` in the state, and per-player shop UI
`GameState` gets `players: Member[]` in place of `player`, `aimDir`, `fireCooldownTicks`, `shotsFired` and the shop UI fields. A `Member` holds:
- `slot` (1 to 4), `name`;
- `inRun` (playing this run), `out` (hit during this run), `ready`. A member who leaves is removed from the list at once, so there is no `connected` flag;
- the character: `x`, `y`, `shielded`, `invulnerableTicks`, `rapidFireTicks`, `speedBoostTicks`;
- `aimDir`, `fireCooldownTicks`, `shotsFired`;
- the shop UI: `resetArmed`, `layoutOpen`, `dragCannon`, `dragChanged`, `pointerWasDown`.

The state also gets:
- `mode: 'solo' | 'group'`;
- `runPlayerCount`, which is P, fixed when a run starts.

**Stepping:**
- `step(state, inputs: InputState | InputState[])` takes one input per entry in `players`, by index. A single input is player 0's, so solo callers and tests keep passing one input.
- The playing phase loops over members in index order for move, aim and fire.
- The world parts (enemies, boss, bullets) run once.

**Targets:**
- `nearestActive(state, point)` returns the closest member with `inRun && !out`. Enemies, the boss, boss shots, the "far from players" spawn checks and the pickup-kind rule all use it.
- Collisions loop over the active members. A deadly hit sets `out`, and when no active member is left, `endRun`.

**Solo:**
- Solo is `mode: 'solo'` with one member, so P = 1 and the scaling factor is exactly 1.
- Scaled counts use `Math.round(base × (1 + 0.5 × (P − 1)))`, which is `base` when P = 1, so solo spawns and RNG draws are unchanged.

**Tests:** a small codemod rewrites `s.player` → `s.players[0]!`, `s.aimDir` → `s.players[0]!.aimDir` and so on. The per-player helpers (`movePlayer`, `updateAim`, `fire`, `activeBoosts`, …) take the member as an optional last argument that defaults to player 0. All existing tests must pass unchanged in meaning.

**Shop in group mode:**
- Buying works as before. It runs on the server, one input at a time, so two members buying at once can never overspend.
- The popup uses that member's own UI fields.
- `action` toggles `ready` (ignored during the 0.5 s guard, like solo's start press). The run starts when every member is ready and there is at least one member.
- Reset is ignored.

**Alternative rejected:** a separate co-op simulation. That would mean two copies of every rule, drifting apart.

### 2. Server: Node + `ws`, bundled with Vite, serving the built game
`server/main.ts` uses `node:http` to serve `dist/` with a path-safe static handler: the path is decoded and resolved, it must stay inside `dist/`, and a missing file falls back to `index.html`. The same HTTP server hosts a `ws` `WebSocketServer` on path `/ws`. It listens on `0.0.0.0:8080` (`PORT` can override) and prints its IPv4 addresses on the home network.

**Build:** `vite build --ssr server/main.ts --outDir dist-server` bundles the server together with the shared `src/game` and `src/net` code into one file.

**Scripts:**
- `npm run server` runs `vite build && vite build --ssr … && node dist-server/main.js`;
- `npm run server:start` runs the server without rebuilding;
- `vite.config.ts` proxies `/ws` to `localhost:8080` while you use `npm run dev`.

**Alternative rejected:** `tsx` or ts-node, an extra tool when Vite is already there. Node 24's type stripping can't be used either, because the code imports without `.ts` extensions.

### 3. One tick loop per server, groups as `GroupSession` objects
`GroupSession` is a pure class with no sockets inside, which keeps it testable. It holds:
- `id` (`crypto.randomUUID()`) and `name`;
- `progress`, the shared bank;
- `state: GameState`, in group mode;
- `pending: InputState[]`, the latest input per member.

Its methods are `addMember(name)` (returns the slot, or refuses when there are 4), `removeMember(slot)`, `setInput(slot, input)` and `tick()`.

**One-tick flags:** keys pressed for a single tick (`action`, `buy1`–`buy5`, `layout`, `close`, `reset`) are OR-ed into `pending` until a tick uses them, then cleared. Held keys, aim and `pointerDown` just replace the previous value. This way a key press is never lost between ticks.

**The loop:**
- one fixed-step loop for the whole server, `setInterval(…, 4)` with an accumulator on `performance.now()`;
- it steps every group that has connected members at exactly 60 ticks per second;
- it sends each member of each group a snapshot after every tick.

A group with nobody connected doesn't tick. If its last player disconnects mid-run, the run ends and is banked first.

### 4. Protocol: small JSON messages, checked on both ends
`src/net/messages.ts` holds the message types and hand-written guards. There are no extra dependencies, and the guards are unit-tested.

| Direction | Messages |
| --- | --- |
| Client → server | `{t:'hello', name}`, `{t:'create', name}`, `{t:'join', groupId}`, `{t:'leave'}`, `{t:'input', input}` |
| Server → client | `{t:'lobby', groups:[{id, name, members, full, inRun}]}`, `{t:'joined', groupId, slot}`, `{t:'error', message}`, `{t:'snap', you, state}` |

**Checks on every incoming message:**
- it's at most 4 KB (`ws` `maxPayload`);
- `JSON.parse` sits inside a try;
- every field has the expected type, and any other field is ignored;
- names are trimmed and limited to 1–16 or 1–20 characters, with control characters stripped;
- aim coordinates are clamped to the arena.

**Rate limit:** each connection gets 200 messages per second, and anything beyond that is dropped.

**The snapshot** is the group's `GameState` without `rng`, sent as JSON. It's about 2–6 kB at 60 Hz, a few hundred kB/s per player, which is fine on a home network.
- **Why full state:** the renderer already draws from `GameState`, so the client turns a snapshot straight into a draw. There's no second view model to keep in sync.

### 5. The client: lobby in the DOM, the same renderer, a network play loop
**The lobby:** a lobby `<form>` in `index.html`, styled to sit over the start screen. It's shown only while the phase is `start` and you're not in a group.
- Its fields are the name (saved under `arena-dodge.name.v1`) and the group name, plus the buttons and the group list.
- `keyboard.ts` ignores key events whose target is an `input` element, so typing a name never moves the player or starts a run.

**`src/net/client.ts`:**
- connects to `ws(s)://<page host>/ws`, retrying every 3 s while not connected;
- passes on lobby updates;
- has `create`, `join`, `leave` and `sendInput`.

**In group play,** `main.ts` switches its loop:
- every fixed tick it sends the current keyboard and mouse input. On `visibilitychange` to hidden, or on `blur`, it sends one all-off input, so a hidden tab doesn't keep running;
- it draws the latest snapshot with the existing renderer, passing `you` so the HUD shows your own shield and boosts.

**In solo** the loop is exactly today's.

### 6. Drawing several players
- Every member with `inRun && !out` is drawn with the `player` sprite in their slot's colour:
  - slot 1: the art's own cyan;
  - slot 2: orange (`#ffb36b` in text);
  - slot 3: green (`#a8ff6b`);
  - slot 4: pink (`#ff8ad8`).
- A multiply tint can't turn cyan into warm colours (orange came out murky green), so at start-up the renderer makes a hue-shifted copy of the `player` frame per slot with a `ColorMatrixFilter`, rendered once to a texture with nearest scaling. The sprite sheet isn't changed.
- The shield ring, aura and flicker are drawn per member.
- Name tags and the player list are on the UI canvas, so they stay sharp.
- The aim lines are drawn only for you.
- The HUD shows your shield and boosts, plus a list in the top-left under the score: a coloured dot, the name, and "out" or "ready".

**Alternatives rejected:** a multiply tint (see above), and extra sprite frames per slot. That would mean re-running the generator, which would overwrite any art you've edited.

### 7. Saving groups on the server
- **Where:** `server-data/groups.json`, gitignored, in the shape `{ version: 1, groups: [{ id, name, progress }] }`.
- **Writing:** after any `progressRevision` change, a debounced 500 ms write goes to a temp file, which is then renamed over the real one. A crash mid-write leaves the old file intact.
- **Loading:** at start-up each group's progress goes through the existing `parseProgress`.
- **Bad file:** if the file is unreadable or the wrong shape, it's renamed to `groups.json.bad-<timestamp>`, a warning is logged, and the server starts empty, so nothing is overwritten.
- **Group names** are not unique. Groups are told apart by id, and the list shows names.

## Risks / Trade-offs

- **The refactor touches nearly every game file.** → It's done first as its own task, with solo behaviour pinned by the full existing suite (282 tests), before any networking.
- **Windows Firewall blocks port 8080** for other devices the first time. → The server prints a hint, and the play-test task covers allowing Node on private networks.
- **No prediction.** Your own movement waits one round trip, about 5–20 ms on Wi-Fi, which is barely noticeable. → It can be revisited if the play-test feels laggy.
- **Snapshot traffic** at 60 Hz with full JSON. → Fine on a home network. Sending deltas or fewer snapshots is a later optimisation.
- **The server is open to anyone on the network** with no authentication. → It's a home network only, all input is checked, and there are size and rate limits. The proposal rules out internet hosting.
- **Hidden tabs:** the server keeps ticking, and a player in a background tab just stands still after the all-off input. That's accepted, because co-op can't pause for one person.

## Migration Plan

- **Solo saves:** no change. The browser key and format stay the same.
- **Groups:** new data that lives only on the server.
- **Rollback:** revert the commits. `server-data/` can be deleted.
