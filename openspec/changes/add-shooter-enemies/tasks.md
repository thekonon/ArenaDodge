# Tasks

## 1. Rules

- [x] 1.1 Before any rule change, record on the current code a solo replay with seed 42 that stops at the end of wave 2, as the waves 1–2 baseline (design §7).
- [x] 1.2 Add the `Shooter` and `ShooterShot` types, the state fields, the constants and the spawning (design §1–2). Verify with unit tests:
  - wave 3 in solo: 2 shooters and 6 close-combat enemies; wave 2: none;
  - in a group of 3, wave 3: total 16, with 4 shooters;
  - hits per wave: 1 at 3 and 6, 2 at 7, 3 at 11, 4 at 15 and 30;
  - shooters spawn at least 200 units from players;
  - the first shot comes between 60 and 180 ticks;
  - shots survive a new wave;
  - a wave counts as cleared only with no shooters left;
  - the waves 1–2 baseline from 1.1 still matches.
- [x] 1.3 Add `updateShooters`: movement at 60% speed, firing every 3 s at the nearest active player, and moving and removing shots (design §3). Verify with unit tests:
  - wave 3: a shooter moves 72 units in 1 s toward the player;
  - a shot is aimed straight down at 150 units per second when the player is below;
  - 7 s alive gives 2 or 3 shots;
  - shots leave the arena;
  - a shot keeps flying after its shooter dies.
- [x] 1.4 Add bullet hits on shooters, shooter contact and shot contact with shield absorb, and include shooters in `autoTarget` (design §4). Verify with unit tests:
  - a wave-7 shooter survives one hit, and dies to the second;
  - a piercing bullet does 2 hits;
  - each hit adds to the score;
  - a shot touching an unshielded player ends a solo run;
  - a shielded player loses the shield and the shot is removed;
  - a near miss more than 1.5 units from the segment does nothing;
  - touching a shooter puts the player out, or with a shield removes it;
  - auto-fire aims at a nearer shooter.
- [x] 1.5 Re-record the solo replay as `RECORDED_RUN`, with the shooter and shot counts (design §7). Verify that both replay tests pass, and that a second run of the suite gives the same values.

## 2. Look

- [x] 2.1 Add the `shooter` and `pip` sprites to the generator, and regenerate the sheet (design §5). Verify:
  - a headless screenshot of the same seed before and after shows the existing sprites unchanged;
  - the generator check passes.
- [x] 2.2 Draw shooters with their hit dots, and draw shots as additive glowing segments (design §5–6). Verify with headless screenshots of a solo run in wave 3 and wave 11: purple shooters, the dots on the wave-11 one, and pink glowing segments pointing where they fly, also over enemies and the floor.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit`, `npx vitest run` and `npm run build`. Verify that a group run on my own server shows shooters and glowing shots on both clients, in headless screenshots.
- [x] 3.2 Play-test: reach wave 3 or later solo and in a group, dodge shots, check the glow and the dots, and check that the difficulty feels right.
