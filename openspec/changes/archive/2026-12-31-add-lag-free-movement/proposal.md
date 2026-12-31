# Proposal

## Why

In a group, the browser only draws what the server sends, so every key press shows up a full round trip late. On a deployed server that makes your own character feel heavy, while solo play feels instant. Your own character should react at once; only teammates may appear slightly late.

## What Changes

- **Your own character reacts at once in a group run.** Moving, aiming, shooting, throwing grenades, firing the laser and placing turrets show on your screen without waiting for the server.
- **The server still decides everything that counts:** hits, lives, who is out, pickups, score, coins, waves and teleports. Your screen shows those when the server says so, one round trip later. If your screen guessed wrong, it is corrected smoothly.
- **Teammates move smoothly,** shown a moment late.
- **Every input counts, in order.** The server uses each player's inputs one per game tick instead of only the latest, so a character walks on the server exactly as it did on its player's screen.
- **Less data:** the server sends about 20 updates a second during a run instead of 60. In the shop it still sends 60, so shopping feels as it does now.
- **No growing lag:** a player whose connection can't keep up gets fewer updates, instead of falling further and further behind.
- **A test aid for the host:** the server can be started with an artificial ping, to try the game as it feels from far away.
- **Unchanged:** the game's rules, solo play, and what is saved.

**Out of scope:**

- Reacting at once in the shop, the pause shop, the map and cannon popups, or when pausing. They keep waiting for the server.
- Letting the browser decide hits. The user chose the server, so everyone agrees and nobody can cheat; now and then a player is hit by something they just dodged on their own screen.
- Rewinding the server's game to a player's point of view when judging hits.
- Direct connections between browsers.
- Compressing messages, or a ping display on screen. Both can be added later.

## Capabilities

### New Capabilities

- `responsive-group-play`: how a group run feels over a network: what reacts at once, what the server decides, how corrections and teammates look, and how slow connections are handled.

### Modified Capabilities

None. The rules of a group run stay as they are in `co-op-play` and the other specs.

## Impact

- **Game rules:** `src/game/step.ts` is split so that a run's tick can be played without its outcomes; a small change in `src/game/boss.ts`. The server's and solo's results stay identical.
- **Network:** `src/net/messages.ts` (inputs get a number, updates say which input was used last), `src/net/client.ts`, and new modules for the local copy of the run and for smoothing, all testable without a browser.
- **Browser:** `src/main.ts` draws the local copy in group runs.
- **Server:** `server/session.ts` (queue of inputs), `server/app.ts` (update rate, slow connections, artificial ping), `server/main.ts`.
- **Dependencies and saved files:** no changes.
- **Deploying:** open tabs should be reloaded after the server is updated.
