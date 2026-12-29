# Design

## Context

- **Server:** `server/app.ts` is one Node HTTP server. It serves `dist/` (GET and HEAD only) and a WebSocket at `/ws`, using the `ws` package; there are no other dependencies. Every incoming message is checked in `src/net/messages.ts`. Groups persist through `server/store.ts`, written atomically (temp file, then rename) with a debounce.
- **Game rules:** the simulation (`src/game`) is pure and deterministic, and players are `Member`s. `movePlayer` uses `(240 + 24·speedLevel) × boost`. `fire()` keeps an integer `fireCooldownTicks` and sets it to the interval after each shot.
- **Solo:** runs are simulated in the browser (`src/main.ts`). The page connects to the server only for groups, and in development (`npm run dev`) Vite passes `/ws` on to port 8080.
- **Tests:** the recorded replays in `coop.test.ts` pin solo behaviour.

## Goals / Non-Goals

**Goals:**
- Accounts with careful password handling and no new runtime dependencies (Node's `crypto` is enough).
- Rank 0 plays exactly as today: the replays stay unchanged.
- The rank bonus lives in the simulation, so solo and groups share one rule and it is unit-tested.

**Non-Goals:**
- Google sign-in, email, leaderboards, anti-cheat for solo scores, HTTPS. See the proposal.

## Decisions

### 1. Account store: `server/accounts.ts`
`createAccountStore(dataDir)` loads and saves `accounts.json`:

```
{ version: 1, accounts: [{ id, nickname, email, passwordHash, totalScore, createdAt, sessions: [sha256hex, ...] }] }
```

- **Ids:** `randomUUID()`. The login method stays separate from the id, so Google can later add `googleSub` to the same account.
- **Saving:** the same temp-and-rename write as `store.ts`. A save is scheduled after each change, with a short debounce, and flushed on shutdown. An unreadable file is set aside as `accounts.json.bad-<time>`, like groups.
- **Lookups:** by lower-cased nickname, by lower-cased email, and by session-token hash.
- **Sessions:** at most 10 per account; the oldest is dropped. They never expire. That's acceptable on a home server, and Sign out and the host reset remove them.

### 2. Passwords and tokens
- **Hash:** `scrypt(password, salt16, 64, { N: 16384, r: 8, p: 1 })`, stored as `scrypt$16384$8$1$<salt b64>$<hash b64>`.
- **Checking:** with `timingSafeEqual`. When no account matches, a dummy hash is still checked, so the response time doesn't reveal whether a nickname exists.
- **Tokens:** 32 random bytes (base64url). Only `sha256(token)` is stored, and the token itself is returned once.
- **Never logged:** passwords and tokens.

### 3. HTTP API in `server/api.ts`
Requests to `/api/*` are routed before the static files. Bodies are JSON, at most 4 KB, and are checked with pure functions in `src/net/accountMessages.ts`, which are unit-tested. Errors come back as `{ error: "<message for the player>" }`.

| Endpoint | Auth | Result |
|---|---|---|
| `POST /api/register` `{nickname, email, password}` | none | 201 `{token, account}`; 400 invalid, 409 taken |
| `POST /api/sign-in` `{login, password}` | none | 200 `{token, account}`; 401 wrong; 429 limited |
| `POST /api/sign-out` | Bearer | 204 (removes that session) |
| `GET /api/me` | Bearer | 200 `{account}`; 401 |
| `POST /api/solo-run` `{score}` | Bearer | 200 `{account}`; 400 if not an integer 0–10,000,000 |

`account` is `{ nickname, email, totalScore, rank }`: the player's own data only.

**Rate limit:** an in-memory map from remote address to failed sign-in times. With 10 failures inside 10 minutes, `/api/sign-in` answers 429 until the oldest drops out of the window. Registering also counts toward the limit, so nicknames can't be probed endlessly.

Vite's dev proxy gains `/api → http://localhost:8080`.

### 4. WebSocket identity
`hello` gains an optional `token`; `sanitize` accepts a string of 1–100 characters.
- **Valid token:** `client.accountId` is set, and `client.name` is the account's nickname, whatever name was sent.
- **Invalid token:** the client is treated as a guest, and the server sends `{t: 'error', message: 'Your sign-in has expired. Please sign in again.'}`. The page then clears its token.
- **Rank on join:** the group member's `rank` is set from the account.

### 5. Rank in the simulation
- **`Member.rank`:** a new field, 0–10, default 0. `rankForTotal(total) = min(10, floor(total / 20000))` and `rankFactor(rank) = 1 + 0.03 × rank` go in `src/game/ranks.ts`.
- **Movement:** `movePlayer` multiplies its speed by `rankFactor(m.rank)`.
- **Firing:** `fire()` uses a fractional cooldown. Each tick, if `cd > 0` it does `cd -= 1`. A shot fires when `cd <= 0`, and then `cd += interval / rankFactor`, where `interval` is the current integer interval (Attack Speed, then Rapid Fire). At rank 0 the cooldown only ever holds whole numbers and reaches exactly 0, so `cd += interval` equals today's `cd = interval`, and the replays stay identical. At rank 10 with no upgrades that gives 8 shots in 60 ticks, and with Attack Speed 5 it gives 16.
- **When rank changes:** only between runs (in the shop or on the start screen). Solo sets the member's rank from `/api/me` when the page loads and after each credited run. The server sets it on join and after crediting. A run in progress never sees its rank change.

### 6. Crediting runs
- **Solo:** `main.ts` watches the solo state go from `playing` to `shop`. If signed in, it sends `POST /api/solo-run` with `state.score`, and the reply updates the panel and the solo member's rank. If the request fails, the score is not counted, and the panel shows "Score not saved (server unreachable)." There's no retry queue.
- **Groups:** `GroupSession.tick()` notices the change from `playing` to `shop` and returns `{ endedScore, playedSlots }`, where `playedSlots` are members with `inRun` set at that moment, including those who are out. Watchers aren't `inRun`. `app.ts` maps the slots to the clients' `accountId`s, adds the score to each, updates those members' `rank`, and sends each signed-in client `{t: 'account', account}`, so their panel updates live.

### 7. Host reset from the server window
`server/main.ts` reads stdin lines. `reset-password <nickname>` calls `accounts.resetPassword(nickname)`, which:
1. makes a new password from 12 characters of an unambiguous alphabet (no 0/O/1/l);
2. re-hashes it and clears all sessions;
3. saves.

The new password is printed once. Unknown commands print a one-line help. Typing into the running server means no second process can edit the file and race with the server's own saves.

### 8. Client: `src/account/`
- **`api.ts`:** a `fetch` wrapper that adds `Authorization: Bearer <token>`. The token is kept in `localStorage` under `arena-dodge.session.v1`; if storage is blocked, the player stays signed in until the tab closes.
- **`accountPanel.ts`:** DOM in the lobby, sized with the canvas like the lobby itself.
  - **As a guest:** "Sign in" and "Register" buttons. Each opens a small form in the lobby area. Register has nickname, email and password fields (`autocomplete="username" / "email" / "new-password"`); Sign in has login and password (`current-password`). The form also has a Cancel button and shows error lines.
  - **Signed in:** "Ana · Total 45,600 · Rank 2: +6% speed and fire rate · next at 60,000", with a "Sign out" button.
  - **No server:** "Accounts need the game server." (when `/api/me` or the first request can't connect).
- **Lobby:** the name field is hidden while signed in, and the nickname is used. Typing in the form never starts a run, as `isTypingTarget` already ensures.

## Risks / Trade-offs

- **Passwords over plain http on the home Wi-Fi.** Anyone on the same Wi-Fi who sniffs traffic could read a password as it is sent. Over ZeroTier the tunnel is encrypted. The register form will say "Use a password you don't use anywhere else." HTTPS is out of scope; the right fix later is a domain with a certificate, which would also enable Google sign-in.
- **Fake solo scores.** Accepted; see the proposal. The cap limits the damage, and the host can edit the file.
- **Tokens that never expire.** A stolen browser stays signed in until Sign out or a host reset. This is acceptable for a home game.
- **Fractional fire cooldown.** The replays pin rank 0, and unit tests pin the counts at rank 10.
- **Losing `accounts.json`** means losing every account. It's saved atomically, and the proposal suggests the host back up `server-data/`.
