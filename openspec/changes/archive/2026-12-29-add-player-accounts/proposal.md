# Proposal

## Why

Today nothing carries over between sessions except a browser's coins and upgrades, and in groups players are just a typed name. Accounts give each player an identity across devices and runs, and a long-term goal: a total score that keeps growing, with a small permanent speed and fire-rate bonus every 20,000 points as a reward for playing a lot.

## What Changes

- **Optional accounts on the game server.**
  - **Registering:** with a nickname, email and password. Nickname and email are unique, ignoring case, and the password is at least 8 characters.
  - **Signing in:** with the nickname or email. The browser stays signed in until Sign out.
  - **Guests:** they play exactly as now.
- **Accounts kept on the host PC.** They're saved in `server-data/accounts.json`, with salted scrypt password hashes and hashed sign-in tokens. Nothing is ever emailed.
- **Password reset by the host:** typing `reset-password <nickname>` into the server window prints a new password.
- **Total score.**
  - **Solo:** a signed-in player's solo run score is sent to the server when the run ends.
  - **Groups:** the server credits the team score to every signed-in member who played the run.
- **Ranks.** Rank = min(10, floor(total / 20,000)). Each rank gives +3% movement speed and +3% fire rate, up to +30% at rank 10, on top of upgrades and power-ups, in solo and in groups.
- **Start screen.**
  - **Account panel:** Sign in, Register and Sign out, plus the nickname, total score, rank, bonus and the score needed for the next rank.
  - **Lobby name:** signed-in players play under their nickname instead of the name field.
- **New HTTP endpoints** under `/api/` on the game server. The WebSocket hello can carry the sign-in token, so the server knows which group member is which account.

## Capabilities

### New Capabilities

- `player-accounts`: registering, signing in and out, how accounts are stored on the host, the host's password reset, and guests.
- `score-ranks`: total score from solo and group runs, ranks every 20,000, and the rank bonus.

### Modified Capabilities

- `player-movement`: movement speed includes the rank bonus ("Keyboard movement").
- `player-shooting`: fire rate includes the rank bonus ("Holding Space fires").
- `multiplayer-lobby`: signed-in players use their nickname in the lobby ("Lobby on the start screen").

## Out of scope

- **Google sign-in.** Google only allows it on HTTPS pages from a real domain (or localhost), and the game is served over plain http on the home and ZeroTier networks. The account store keeps an account id separate from the login method, so Google can be added later as its own change.
- **Email sending:** no verification, password-reset emails or notifications.
- **Leaderboards, profiles, or seeing other players' totals.**
- **Moving the browser's coins and upgrades into the account.** Solo progress stays per browser, and group progress stays per group.
- **Cheat-proofing solo scores.** Solo runs are simulated in the browser, so a modified browser could report a fake score. That's accepted for a game among friends, and capped at 10,000,000 per run.
- **HTTPS.** Passwords travel inside ZeroTier's encrypted tunnel, but over plain http on the home Wi-Fi (see design risks).
