# Tasks

## 1. Rules

- [x] 1.1 Take `revive` out of `bringBack` and `standUpAgain`. All tests about hearts pass unchanged.
- [x] 1.2 Move `loseIfNobodyAlive` up in `stepAdventure`. Test that the wave and the enemies of a fight room are kept when the last player dies, that a fight still starts over while a teammate elsewhere is alive, and that all tests about losing and the exit pass unchanged.
- [x] 1.3 Write `src/adventure/respawn.ts`. Test every scenario of "Respawning a player" but the help, of "Rescuing a lost adventure", and the reasons of "When a player can't be respawned", also for a player who dies twice and for a complete adventure.

## 2. The server window

- [x] 2.1 Add `respawn` to `server/commands.ts` and the help. Test every scenario of "When a player can't be respawned" and "Names in the respawn command" in `server/commands.test.ts`, and that the other commands answer as before.
- [x] 2.2 Test "Respawning on a slow connection" in `server/adventure.test.ts` with the fake network at 200 ms, for a dead teammate and for a lost adventure.

## 3. The solo console

- [x] 3.1 Offer `adventure.respawn()` in `src/main.ts`. In a real browser's console, try every scenario of "Respawning in a solo adventure" and "Only the host respawns players in groups".
- [x] 3.2 Explain it in `world/README.md` after moving players, with lost adventures and not pressing Space, and correct what it says there about dead players. Every command in it is typed as written and does what it says.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 4.2 In a real browser with the normal server, as a group of two with one on a phone: respawn one while the other lives, then lose the adventure and rescue it, then lose it and start it again. Both screens show it right, and there are no console errors.
- [x] 4.3 The user play-tests the command in a group and solo.
