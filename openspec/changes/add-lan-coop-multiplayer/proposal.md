# Proposal

## Why

Arena Dodge is single-player only. Friends at the same place, on the same home network, can't play it together. Real-time co-op turns it into a shared evening game: up to 4 people in the same arena, dodging the same waves and fighting the same bosses, saving into a shared bank of coins and upgrades.

## What Changes

- **A game server you start yourself.** `npm run server` builds the game and starts a small Node server on one PC. The server serves the game page to the home network on port 8080, and prints the addresses friends should open. It runs the game rules for every group, 60 times a second, from the inputs each player's browser sends, and sends every player the result.
- **A lobby on the start screen.** You pick a player name, which is remembered in the browser. Then you choose one of:
  - **Play solo:** exactly today's game, with your own browser save, untouched.
  - **Create group:** you give the group a name.
  - **Join:** you pick one of the existing groups from a list showing each group's name, its members and whether a run is in progress.

  A group holds up to 4 connected players. If the server can't be reached, the lobby says so, and solo still works.
- **Shared bank:** a group has one wallet and one set of upgrades, including the cannons and their layout. They are saved in a file on the server, so they survive server restarts. Solo progress is kept apart and never mixed in.
- **Co-op runs:**
  - Every group member who is connected when the run starts plays in the same arena. Each player moves, aims and shoots for themselves.
  - Players are told apart by a colour tint and a name tag.
  - Pickups go to whoever touches them.
  - Enemies, and the boss and its shots, go for the nearest player still in the run.
- **Being hit:** an unshielded player who is hit is **out for the run**. They watch from then on, and the run ends when the last player is out. A player who disconnects during a run is out too, and a player who joins during a run watches until the next shop.
- **Harder with more players:** each extra player in a run adds 50% more enemies per wave and 50% more boss health. With 4 players, wave 1 has 10 enemies instead of 4.
- **Team score:** one team score for the run. It counts time, waves, everyone's hits and the boss bonus, and the whole score goes into the shared wallet.
- **The group shop:**
  - any member can buy from the shared wallet, and everyone sees the change at once;
  - the cannon layout popup works for each player separately, and changes go to the shared layout;
  - Space marks you ready, and the next run starts once every connected member is ready;
  - reset (R twice) is not available in a group.

Out of scope:
- playing over the internet, hosting online, accounts, passwords and encryption (home network only);
- predicting your own moves locally, or smoothing lag beyond what a home network needs;
- chat, kicking players, a group leader, deleting or renaming groups (the save file can be edited by hand);
- reviving players during a run;
- spectating groups you're not in;
- mobile or touch controls;
- solo gameplay changes of any kind.

## Capabilities

### New Capabilities
- `multiplayer-lobby`: the start-screen choice between solo and group, the player name, listing, creating and joining groups, the 4-player limit, what happens when the server is unreachable, the server command, and saving groups on the server.
- `co-op-play`: real-time group runs. It covers who takes part, a player being out, when a run ends, the team score and shared bank, scaling waves to the number of players, the group shop with its ready check, disconnecting and joining mid-run, and showing the other players.

### Modified Capabilities
- `game-session`: "Start screen" now leads to the lobby. "Touching an enemy ends the run" is worded for several players: a hit takes that player out, and the run ends when no one is left. With one player, nothing changes.
- `enemy-waves`: in "Wave spawning", the enemy count scales with the players in the run, and spawn points avoid every player. In "Enemies chase the player", enemies go for the nearest player still in the run.
- `boss-fights`: "Boss waves" scales the boss's health with the players and avoids every player when spawning. "Boss movement" and "Boss shots" target the nearest player still in the run.
- `shop`: "Starting the next run from the shop" needs every member ready in a group. "Resetting progress" is solo only.

## Impact

- **Game logic** (`src/game/`): the state goes from one `player` to a `players` list. Each entry holds a position, shield, boosts, aim, fire cooldown, shot counter, an "out" flag, a name and a colour slot. `step` takes one input per player. Every rule that uses "the player" is updated. With one player the game behaves exactly as now, and the existing tests are updated mechanically to `players[0]` and must still pass.
- **New `src/net/`:** the message types and checks shared by the client and the server.
- **New `server/`:** a Node server that serves `dist/`, runs WebSocket group sessions, and saves groups to `server-data/groups.json`.
- **Client:**
  - a DOM-based lobby on the start screen;
  - a network session that sends inputs and draws the server's snapshots;
  - the renderer draws several players with name tags, and the HUD shows your own shield and boosts plus a list of the players.
- **Dependencies:** `ws` ^8.23 for the WebSocket server (and `@types/ws`).
- **Scripts:** `npm run server` builds the client and the server, then starts the server. The server is bundled with `vite build --ssr`, so no new build tool is needed. The Vite dev server proxies `/ws` to a running game server.
- **Security:** the server listens on your home network, without authentication. Every message from a client is treated as untrusted and checked against the expected shape. Names have length limits and there are message size caps. The save file is checked when it's loaded.
