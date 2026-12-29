# Design

## Context

See proposal.md for why we're making this change. The simulation in `src/game/` is pure and tick-based (60 ticks per second), with one seeded RNG in `state.rng`, so every run can be replayed exactly. Each playing tick runs these steps in this order:

1. `updateBoosts`
2. `movePlayer`
3. `updateAim`
4. `fire`
5. `runTicks++`
6. `advanceWave`
7. `moveEnemies`
8. `updateBullets`
9. `updatePowerUps`
10. `updateScore`
11. `resolveEnemyCollisions`
12. `shortenClearedWave`

How enemies work today:
- Each enemy is `{ x, y, tier }`, and its radius, hit points and colour all come from its tier.
- `updateBullets` sweeps each bullet's path and hits the nearest enemy along it.
- Score is worked out from scratch every tick: `seconds×10 + (wave−1)×100 + hits×25`.

## Goals / Non-Goals

**Goals:**
- The boss fits into the existing tick order and RNG, so runs stay deterministic and waves 1–4 play exactly as they do today.
- Bullets, the shield and the score treat the boss through the same code paths as enemies wherever the rules match, and through separate code only where they differ.
- Every boss rule can be unit-tested without a browser.

**Non-Goals:**
- A general system for several enemy kinds or attack patterns. There is one boss with one volley pattern.
- Tuning the boss for balance beyond the constants listed below. They're easy to adjust after play-testing.

## Decisions

### 1. The boss is its own field, `state.boss: Boss | null`, not a kind of `Enemy`
`Boss = { x, y, hp, maxHp, shotTicks }`, and its shots go in `state.bossShots: { x, y, vx, vy }[]`.
- **Why:** the enemy code assumes things about tiers in several places:
  - each hit lowers the tier;
  - the shield removes the enemy outright;
  - the early-clear check looks at `enemies.length`;
  - the colour and radius come from the tier.

  Putting the boss in that array would mean a type check in every one of those places. A separate field keeps the boss rules apart and makes it obvious that there is "only one boss".
- **Alternative rejected:** `Enemy` with a `kind: 'normal' | 'boss'` field. Every loop over enemies would then need a check, and if one were forgotten (for example the shield removing the boss), it would be a silent bug.

### 2. Spawning happens in `spawnWave`, after the usual enemies
At the start, `spawnWave` sets `boss = null`. When `wave % BOSS_EVERY_WAVES === 0`, after the usual enemies have spawned, it places the boss with the same `spawnPointAwayFromPlayer` helper, using radius 40.
- It sets `hp = maxHp = 10 × wave` and `shotTicks = BOSS_SHOT_INTERVAL_TICKS` (120), so the first volley comes 2 s after the boss spawns.
- The boss takes its RNG draws after the enemies take theirs, so enemy positions and tiers on boss waves stay the same as today for a given seed.
- The existing wave-5 spawn tests keep passing, because the enemies are unchanged.

### 3. The wave timer stops by not counting while the boss lives
- `advanceWave` doesn't increment `waveTicks` while `state.boss` is set.
- When a bullet kills the boss, `waveTicks = WAVE_DURATION_TICKS − 3 s`, which leaves 3 s whatever was left before. The timer has been stuck at its value from when the boss spawned (0), so 3 s is always shorter.
- `shortenClearedWave` returns early while a boss is alive.
- **Alternative rejected:** a separate "boss phase". It would need its own HUD and wave-start code paths, for no gain.

### 4. `updateBoss` runs once per tick, between `moveEnemies` and `updateBullets`
It lives in a new `boss.ts` and does three things in order:
1. **Move the shots:** each shot moves by its velocity × DT, and shots outside the arena (by their radius) are removed.
2. **Move the boss**, if there is one, toward the player at 45 units per second, the same way an enemy moves.
3. **Count down the volley timer:** `shotTicks--`. At 0, it pushes 3 shots from the boss centre and resets `shotTicks` to 120. Each shot's angle is `atan2(player − boss) + (nextRandom()×2 − 1) × 20°`, at speed 200.

Shots fired this tick start moving next tick, which is the same rule as for player bullets.
- **Why this position:** the shots and the boss are in their new places before the bullet sweep and the collision check. That matches how enemies move before bullets resolve.
- The boss's RNG draws (3 per volley) happen only on boss waves, so normal waves don't change.

### 5. Bullets search for the nearest target, which may be the boss
`firstEnemyOnPath` becomes `firstTargetOnPath`. It returns `{ kind: 'enemy', index } | { kind: 'boss' } | null`, whichever has the smallest `t` along the swept path. The boss's radius is 40.

A hit on the boss works like this:
- `applied = min(damage, hp)`;
- `damage −= applied`, `hp −= applied` and `hits += applied`;
- at `hp === 0`, the boss is removed, `bossBonus += 50 × wave` and the wave timer is set to 3 s.

A bullet with damage left keeps searching as it does today, which covers the scenario where a piercing bullet uses its last point on the boss and flies on.

### 6. Score adds a running `bossBonus`
`score = seconds×10 + (wave−1)×100 + hits×25 + bossBonus`, and `startRun` resets `bossBonus` to 0.
- **Why:** the score is recomputed from scratch every tick, so a one-off `score +=` would be overwritten. A running total follows the same pattern as `hits`.

### 7. Collisions: enemies first, then the boss, then the shots, sharing one safety window
`resolveEnemyCollisions` keeps its enemy loop. After it, if the run hasn't ended:
- **Boss overlapping the player:** if the post-shield safety window is running, nothing happens. With a shield, the shield breaks and 1 s of safety starts, and the boss is untouched. Without either, the run ends.
- **Each boss shot overlapping the player:** the same, except a shot that breaks the shield is removed.

Because the safety window is shared, a shot and the boss arriving on the same tick break the shield only once.

### 8. Rendering and HUD
`hud.ts` gains `bossHealth(state): { hp, max } | null`, so the logic can be tested.

`render.ts`:
- draws the shots (orange, radius 5) and the boss (purple circle, radius 40, with a small health bar above it), after the enemies and before the player;
- in the HUD, when `bossHealth` isn't null, replaces "Next wave in Ns" with a 240-wide bar labelled `BOSS hp/max`.

New constants in `constants.ts`:

| Constant | Value |
| --- | --- |
| `BOSS_EVERY_WAVES` | 5 |
| `BOSS_HP_PER_WAVE` | 10 |
| `BOSS_RADIUS` | 40 |
| `BOSS_SPEED` | 45 |
| `BOSS_SHOT_INTERVAL_TICKS` | 120 |
| `BOSS_SHOTS_PER_VOLLEY` | 3 |
| `BOSS_SHOT_SPREAD_DEG` | 20 |
| `BOSS_SHOT_SPEED` | 200 |
| `BOSS_SHOT_RADIUS` | 5 |
| `BOSS_BONUS_PER_WAVE` | 50 |

## Risks / Trade-offs

- **The shield breaks while the player is still inside the boss**, and the run ends 1 s later. → The player (240 units per second) is much faster than the boss (45). One second of safety is enough to get 40 + 14 units clear. This matches how the spec words it.
- **Wave 5 may be too hard**, with 12 enemies plus a boss firing shots. → All the numbers are constants. The play-test task asks specifically about wave 5, so it can be tuned then.
- **Shots fired at point-blank range** while the player hugs the boss can't be dodged. → That's intended (it's a risk the player chooses to take), and the shield still absorbs one.
- **The extra RNG draws on boss waves** change what happens later in a seeded run (pickup rolls and later waves) compared with today. → No saved replays exist. Existing tests set up their state directly and don't run seeded games past wave 4.

## Migration Plan

Saved progress doesn't change and there's nothing to migrate. To roll back, revert the commit.
