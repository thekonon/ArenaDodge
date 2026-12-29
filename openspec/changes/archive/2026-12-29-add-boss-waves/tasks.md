# Tasks

## 1. Data and spawning

- [x] 1.1 Add the boss constants (design §8) and the `Boss` and `BossShot` types. Add `boss`, `bossShots` and `bossBonus` to `GameState`, `createInitialState` and `startRun`, so that a new run has no boss, no shots and a bonus of 0. Verify: `npx tsc --noEmit` passes, and a unit test checks that `startRun` clears a boss, its shots and the bonus left over from a finished run.
- [x] 1.2 In `spawnWave`, set the boss to null, then on every 5th wave spawn a boss after the usual enemies (design §2). Verify with unit tests:
  - wave 5 has 12 enemies plus a boss with 50/50 health;
  - wave 10 has a boss with 100 health;
  - waves 4 and 6 have no boss;
  - for 200 seeds with the player by the left edge, the boss is on the arena edge (inset by 40) and at least 200 units from the player;
  - for a given seed, wave 5's enemies are the same as before (the boss takes its RNG draws last).

## 2. Boss behaviour

- [x] 2.1 Add `updateBoss` in a new `boss.ts`, which moves the shots, moves the boss and fires its volleys (design §4). Call it from `step` between `moveEnemies` and `updateBullets`. Verify with unit tests:
  - a boss 300 units right of a player standing still is 255 units away after 60 ticks;
  - no shots before 120 ticks, exactly 3 at 120, 9 after 360;
  - with the player directly right, every shot's direction is within 20° of right and its speed is 200;
  - a shot leaving the arena is removed;
  - shots keep flying after the boss is set to null.
- [x] 2.2 Wave timer (design §3): `advanceWave` doesn't count while a boss is alive, and `shortenClearedWave` does nothing while one is alive. Verify with unit tests:
  - wave 5 with a living boss is still wave 5 after 40 s of ticks;
  - removing all usual enemies while the boss lives leaves the time unchanged.

## 3. Hitting and being hit

- [x] 3.1 `updateBullets` searches for the nearest target, which may be the boss (design §5). A boss hit takes `min(damage, hp)`, adds to `hits`, and at 0 health removes the boss, adds 50 × wave to `bossBonus` and sets the time left to 3 s. Add `bossBonus` to `updateScore`. Verify with unit tests:
  - a normal bullet takes the boss from 50 to 49 and scores 25;
  - a piercing bullet takes 2;
  - a piercing bullet hitting a boss with 1 health kills it and also removes a red enemy behind it;
  - a red enemy in front of the boss takes the hit instead;
  - killing the wave-5 boss with 50 normal hits raises the score by exactly 1,500;
  - after the kill, the countdown shows 3 (warning colour), and wave 6 starts 180 ticks later with the leftover enemies removed;
  - a cannon bullet hitting the boss takes 1.
- [x] 3.2 Collisions (design §7): the boss and boss shots end an unshielded run, the shield absorbs them (removing the shot, leaving the boss untouched), and the 1 s safety window is shared. Verify with unit tests:
  - a shot touching an unshielded player opens the shop;
  - touching the boss does the same;
  - a shielded player hit by a shot loses the shield, the shot is removed and the run goes on;
  - a shielded player touching the boss loses the shield, and the boss keeps its health and position;
  - the boss still overlapping 0.5 s later doesn't end the run, but still overlapping after 1 s does;
  - a shot and the boss on the same tick break the shield only once;
  - a shot that misses by a pixel changes nothing.

## 4. HUD and rendering

- [x] 4.1 Add `bossHealth(state)` in `hud.ts`. In `render.ts`, draw the boss shots (orange, radius 5) and the boss (purple, radius 40, with a small health bar above it). While a boss is alive, replace "Next wave in Ns" with a `BOSS hp/max` bar. Verify:
  - unit tests: `bossHealth` is null with no boss and `{ hp: 37, max: 50 }` with one;
  - in the browser (or a headless preview of a wave-5 state): the boss, its shots and both health bars are drawn without overlapping the wave, score or shield text, and the countdown comes back as soon as the boss dies.

## 5. Integration check

- [x] 5.1 Play to wave 5 (or give yourself upgrades through local storage first) and check that:
  - the boss appears with the usual enemies and moves slowly;
  - it fires 3 shots every 2 s that land near you and can be dodged;
  - a shot or the boss ends the run without a shield, and a shield absorbs either;
  - the wave timer waits for the boss;
  - killing it pays out about 1,500 and wave 6 starts 3 s later;
  - wave 5 doesn't feel unfair, or else note which constant to tune.

  Also check that `npm test` and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive creates the new `boss-fights` spec and updates:
  - "Timed waves" in `enemy-waves`, and adds "Boss waves wait for the boss" there;
  - three requirements in `game-session`;
  - one requirement in `power-ups`.
