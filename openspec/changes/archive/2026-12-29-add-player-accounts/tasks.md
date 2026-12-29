# Tasks

## 1. Rank in the rules

- [x] 1.1 Add `src/game/ranks.ts` and `Member.rank`, and apply `rankFactor` in `movePlayer` and the fractional cooldown in `fire()` (design §5). Verify with unit tests:
  - `rankForTotal`: 0, 19,999 → 0; 20,000 → 1; 45,600 → 2; 250,000 → 10;
  - rank 10 moves 312 units in 1 s, and rank 5 with Movement Speed 5 moves 414;
  - rank 10 fires 8 bullets in 1 s, and 16 with Attack Speed 5;
  - rank 0 is unchanged: the recorded replays and the waves 1–2 baseline pass;
  - group members keep their own rank.

## 2. Server accounts

- [x] 2.1 Add the account message checks in `src/net/accountMessages.ts`, and `server/accounts.ts` with password hashing, tokens, saving and `resetPassword` (design §1, §2, §7). Verify with unit tests:
  - register, then sign in by nickname and by email ignoring case;
  - duplicates are refused ignoring case;
  - a password under 8 characters, a bad email or a bad nickname is refused;
  - the saved file contains no password or token;
  - reloading from disk keeps accounts and sessions;
  - sign-out removes the session;
  - `resetPassword` changes the password and clears sessions, and an unknown nickname reports it;
  - an unreadable file is set aside.
- [x] 2.2 Add `server/api.ts`, routed before static files, with the rate limit and the `/api` dev proxy (design §3). Verify with tests against a started server on a temp folder:
  - every endpoint's success and error codes;
  - a body over 4 KB or of the wrong type gives 400;
  - the 11th failed sign-in gives 429, even with the right password;
  - `/api/me` without a token gives 401;
  - a solo-run score of -1, 1.5 or 10,000,001 gives 400;
  - `accounts.json` is not served as a static file.
- [x] 2.3 Add the token in `hello`, identity and rank on join, crediting group runs, and the `account` message (design §4, §6). Verify with tests:
  - a signed-in member joins under their nickname, even if another name was sent;
  - a bad token gives the expiry error and guest play;
  - a group run ending with 3,000 credits both signed-in players who played, including one who was out, and not a watcher or a guest;
  - after crediting, the members' rank is updated in the shop.
- [x] 2.4 Add `reset-password <nickname>` on the server's input (design §7). Verify with a test of the command handler, and by hand: start the server, register in a headless browser, type the command, and sign in with the printed password.

## 3. Client

- [x] 3.1 Add `src/account/api.ts` and `accountPanel.ts`, and wire them in `main.ts` and the lobby: the hidden name field, solo-run crediting and the rank shown (design §5, §6, §8). Verify:
  - unit tests for the panel text: guest; signed in at 45,600 ("Rank 2: +6% speed and fire rate · next at 60,000"); rank 10 with no next rank; no server;
  - in a headless browser against my own server on a scratch data folder:
    - register "Ana", see the panel, reload and still be signed in;
    - play a solo run and see the total grow by the run's score;
    - sign out and sign in by email;
    - try a wrong password;
    - join a group as Ana and see her nickname in the player list;
  - on a phone screen (844×390) the forms fit and can be filled with touch.

## 4. Check

- [x] 4.1 Run `npx tsc --noEmit`, `npx vitest run`, `npm run build` and `npm run build:server`. Check that guest solo and group play look unchanged in headless screenshots, and that no password or token appears in the server's output during the checks.
- [x] 4.2 Play-test over ZeroTier: register on a PC and a phone, play solo and a group run, check the totals and that a rank-up speeds you up, reset a password from the server window, and restart the server to check everything is kept.
