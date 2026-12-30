# Tasks

## 1. Score

- [x] 1.1 Change the four score constants (design §1), and update the tests that assert written-out scores, coins or bonuses. Verify with the game-session scenarios: wave 1 gives 150; 3 kills in 5 s give 75; a tier-2 enemy gives 30; the wave-5 boss gives 900.

## 2. Kills per life

- [x] 2.1 Add `KILLS_PER_LIFE_BANDS` and `killsPerLife(wave)`, and use them in `creditKill` and `livesHud` (design §2). Verify with tests:
  - 100, 200 and 400 at waves 19, 20, 30 and 31;
  - the 200th kill in wave 24 gives a life;
  - a count of 60 carries over at wave 20;
  - the 200th kill in wave 33 gives nothing;
  - the HUD shows 140 kills at wave 20 with 60 counted.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build` and `npm run build:server`, and check that no file has CRLF line endings.
- [x] 3.2 Play-test:
  - check the score per second, per wave and per hit in a run;
  - check the coins after a run;
  - check the HUD's "next ♥" count on a long run.

## Workflow follow-up

- Commit, archive with the spec sync (including the requirement rename), merge to `master` and delete the branch when the user confirms.
