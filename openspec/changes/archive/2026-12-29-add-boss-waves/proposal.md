# Proposal

## Why

Waves only get faster and tougher in small steps, so a run has no high points to aim for. A boss every 5 waves gives each run clear milestones. It brings a new kind of danger, since the boss shoots back, and a big payout for anyone who brings it down.

## What Changes

- Waves 5, 10, 15 and so on are **boss waves**. One boss spawns on the arena edge, together with that wave's usual enemies.
- The boss is a big, slow circle that chases the player. It has a radius of 40 units and moves at 45 units per second, half the speed of a wave-1 enemy.
- The boss has 10 × wave health: 50 on wave 5, 100 on wave 10. Each point of bullet damage takes away one health point. A normal bullet deals 1 and a piercing bullet deals 2. Cannon bullets hit it too.
- Every 2 seconds the boss fires a volley of 3 small **boss shots**, starting 2 seconds after it spawns. Each shot flies toward the player, turned by a random angle of up to 20° either way. Shots fly at 200 units per second, slower than the player's 240, so they can be dodged. They fly straight until they leave the arena, and the player's bullets and the enemies don't stop them.
- Touching the boss or a boss shot works like touching an enemy:
  - without a shield, the run ends;
  - a shield absorbs it and gives the usual 1 second of safety;
  - an absorbed shot is used up, but the boss is not removed or damaged.
- The wave timer stops while the boss is alive. When the boss dies, the next wave starts 3 seconds later, and any normal enemies still alive are removed then as usual. An early clear only counts once the boss is dead as well as every enemy.
- Score: every point of damage to the boss scores 25, like any other hit. Killing it adds a bonus of 50 × wave: 250 on wave 5, so a wave-5 boss is worth 1,500 in total.
- HUD:
  - while the boss is alive, a boss health bar with its health shown as numbers (for example `BOSS 37/50`) replaces the next-wave countdown;
  - after the boss dies, the countdown comes back, showing 3 seconds in the warning colour.
- The boss and its shots are drawn in their own colours, with a health bar above the boss.

Out of scope:
- different kinds of boss, boss patterns other than the 3-shot volley, or bosses that get faster;
- normal enemies shooting;
- boss drops or power-up rewards;
- shop upgrades against bosses;
- a separate boss-kill counter saved in progress;
- changes to normal waves (1–4, 6–9, …).

## Capabilities

### New Capabilities
- `boss-fights`: when bosses appear, how they move, their health, their shots, being hit by the player's bullets, and the kill bonus.

### Modified Capabilities
- `enemy-waves`: "Timed waves". The timer stops while a boss is alive, the next wave starts 3 s after the boss dies, and an early clear also needs the boss gone.
- `game-session`: three requirements change.
  - "Touching an enemy ends the run" now also covers the boss and boss shots.
  - "Scoring" adds the boss kill bonus.
  - "HUD" shows the boss health bar instead of the countdown while a boss is alive.
- `power-ups`: "Shield absorbs one hit". The shield also absorbs the boss (which stays) and boss shots (which are used up).

## Impact

- `src/game/types.ts`:
  - a `Boss` type (`x`, `y`, `hp`, `maxHp`, `shotTicks`);
  - a `BossShot` type (position and velocity);
  - in `GameState`: `boss: Boss | null`, `bossShots: BossShot[]` and `bossBonus` (kill bonus points this run).
- `src/game/constants.ts`: boss constants (every 5 waves, 10 health per wave, radius 40, speed 45, a volley every 2 s with 3 shots and ±20° spread, shot speed 200, shot radius 5, bonus 50 per wave).
- New `src/game/boss.ts`: spawning, movement, shooting and moving shots.
- `src/game/enemies.ts`: boss waves spawn the boss; the wave timer stops while it is alive; the early-clear check includes the boss.
- `src/game/shooting.ts`: the boss is part of the nearest-target-on-path search; damage, hits and the kill bonus.
- `src/game/collisions.ts`: contact with the boss and with boss shots.
- `src/game/scoring.ts`: adds `bossBonus`.
- `src/game/hud.ts`, `src/render/render.ts`: drawing the boss, its shots and the health bar, and the HUD switch.
- `src/game/state.ts`: `startRun` clears the boss and its shots.
- No change to saved progress or the shop.
