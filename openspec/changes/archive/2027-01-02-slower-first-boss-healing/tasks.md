# Tasks

## 1. The rule

- [x] 1.1 Add `healEvery` in `arena.ts` and use it in `stayAwake` and `updateRoom`. Verify: tests in `arena.test.ts` for every scenario of "Arena boss" on Medium and Hard, for each of the three kingdom bosses as the first one and as a later one.
- [x] 1.2 Test that a fight going on keeps its slow healing when another boss is defeated, and heals 5 a second once it has started over. Verify: the test passes, and fails if `beaten` is counted instead.
- [x] 1.3 Say it in `world/README.md` where it tells how bosses wake. Verify: read it, and `npm run check:world` passes.

## 2. The whole thing

- [x] 2.1 Run the type check, all tests, both builds, `openspec validate --strict` and the CRLF check. Verify: everything passes.
- [x] 2.2 Let test players of each class fight each of the three bosses as their first one on Medium and Hard, with the old and the new healing, 10 tries each. Verify: no class wins less often than before, no fight takes less than 30 seconds, and the times are told to the user.
- [x] 2.3 The user play-tests a first boss on Medium and on Hard. Verify: its health bar goes down steadily with the starting weapon.
