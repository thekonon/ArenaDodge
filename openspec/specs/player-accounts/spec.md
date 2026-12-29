# player-accounts Specification

## Purpose

Defines optional player accounts on the game server: registering with a nickname, email and password, signing in and out, how accounts are kept on the host PC, and how the host resets a forgotten password. Playing without an account stays possible.

## Requirements

### Requirement: Registering
On the start screen, a player SHALL be able to register with a nickname, an email address and a password. The nickname follows the player-name rules (1 to 16 characters) and the email must look like an address (something@something.something). Neither may already be used by another account, ignoring upper and lower case. The password is 8 to 200 characters. A successful registration signs the player in. Nothing is ever emailed.

#### Scenario: New account
- **WHEN** a player registers as "Ana" with "ana@example.com" and a 10-character password
- **THEN** the account exists with a total score of 0, and the start screen shows Ana signed in

#### Scenario: Nickname taken
- **WHEN** someone registers as "ana" while an account "Ana" exists
- **THEN** registration is refused with "That nickname is taken." and no account is made

#### Scenario: Short password
- **WHEN** a player registers with a 7-character password
- **THEN** registration is refused with "Use at least 8 characters for the password."

### Requirement: Signing in and out
A registered player SHALL sign in with their nickname or email and their password. A wrong combination gets "Wrong nickname, email or password." without saying which part was wrong. A browser stays signed in across reloads until the player chooses Sign out. After 10 failed sign-ins from one address within 10 minutes, further attempts from it are refused for the rest of those 10 minutes.

#### Scenario: Sign in with email
- **WHEN** Ana signs in with "ANA@example.com" and her password
- **THEN** she is signed in as Ana

#### Scenario: Stays signed in
- **WHEN** a signed-in player reloads the page
- **THEN** they are still signed in

#### Scenario: Sign out
- **WHEN** a signed-in player chooses Sign out
- **THEN** that browser is a guest again, and its old sign-in no longer works on the server

#### Scenario: Guessing is slowed
- **WHEN** 10 sign-ins with wrong passwords come from one address within 10 minutes
- **THEN** the 11th is refused with "Too many attempts. Try again in a few minutes." even with the right password

### Requirement: Accounts kept safe on the host
Accounts SHALL be saved on the server PC in `server-data/accounts.json`, written through a temp file renamed into place. Passwords are never stored or logged, only a salted scrypt hash of each. Sign-ins are random tokens whose SHA-256 hashes are saved. The file is never served to browsers, and a player's email is only ever sent to that player's own signed-in browser.

#### Scenario: No plain passwords
- **WHEN** the accounts file is read after Ana registers
- **THEN** it contains no copy of Ana's password and no sign-in token

#### Scenario: Survives a restart
- **WHEN** the server restarts
- **THEN** every account, its total score and its sign-ins still work

### Requirement: Resetting a forgotten password
Typing `reset-password <nickname>` into the running server's window SHALL give that account a new random 12-character password, print it there once, and sign the account out everywhere. It reports when no such account exists, and the server keeps running either way.

#### Scenario: Host resets a password
- **WHEN** the host types `reset-password Ana` into the server window
- **THEN** a new password is printed, Ana's browsers are signed out, and she can sign in with the new password

#### Scenario: Unknown nickname
- **WHEN** the host types `reset-password Nobody`
- **THEN** the server prints "No account named Nobody." and nothing changes

### Requirement: Guests still play
A player who is not signed in SHALL play solo and in groups exactly as before, with the name field, and collects no total score. If the game server can't be reached, the account part of the start screen says "Accounts need the game server." and solo play still works.

#### Scenario: Guest in a group
- **WHEN** a guest named "Ben" joins a group with Ana, who is signed in
- **THEN** both play the run, and only Ana's total score grows
