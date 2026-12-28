# Design

## Context

- **Shop code.** `Progress` is `{ coins, speedLevel, fireLevel }`. `shop.ts` has one `Upgrade = 'speed' | 'fire'` type, a single `upgradeCost(level)` with a level-5 cap, and `buyUpgrade`. The shop screen in `render.ts` draws one row per upgrade from a small table.
- **Saving.** `parseProgress` (in `progress.ts`) throws away the *whole* save if any field is missing or wrong. As written, every existing save would be wiped the moment new fields become required.
- **Firing.** `fire()` pushes one bullet every `currentFireInterval` ticks. `updateBullets` sweeps each bullet's path for the tick and hits the *first enemy in array order* whose circle overlaps it. Then it lowers that enemy's tier or removes it, and counts `state.hits++`.
- **Score** is `hits × 25` plus time and waves, recomputed every tick.
- **Input.** Shop keys are one-tick, non-repeat presses reported by `consume()` (`buy1`, `buy2`, `reset`).
- See proposal.md for the rules themselves.

## Goals / Non-Goals

**Goals:**
- Existing saves load without losing coins or levels.
- One damage rule covers normal and piercing bullets, so `updateBullets` has no special case for piercing.
- All new rules are pure and unit-testable: shot counting, angle turning, damage spending, parsing.

**Non-Goals:**
- A general weapon or modifier system. These are two hard-coded upgrades.
- A save-format version bump or a migration step.

## Decisions

### 1. Progress fields, and lenient parsing for the new ones

- `Progress` gains `pierceLevel: number` (0–3), `sideGun: boolean`, and `sideAngle: number` (degrees, 15–345 in steps of 15). The defaults are `0`, `false` and `180`.
- `parseProgress` keeps today's strict check on `coins`, `speedLevel` and `fireLevel`.
- For each new field:
  - **missing** (`undefined`) means its default is used;
  - **present but invalid** means the whole save counts as invalid, as today.
- This keeps old saves, still rejects corrupted ones, and needs no version number. The storage key stays `arena-dodge.progress.v1`.
- *Alternative considered:* a new key, `v2`, with a migration from `v1`. That is more code for the same result, and it leaves stale data behind.

### 2. Bullets carry damage; one rule spends it

- `Bullet` gains `damage: 1 | 2`.
- On a hit, `applied = min(bullet.damage, enemy.tier)`, and both the enemy's tier and the bullet's damage drop by `applied`.
- The enemy is removed when its tier would reach 0. `state.hits += applied`, so the score pays 25 per tier removed.
- When the bullet's damage reaches 0 it is removed. Otherwise it keeps flying.
- **Hit order:** within one tick, a bullet hits the enemy *nearest along its path*. That is the smallest `t` on the swept segment, where `t` is the fraction of the way along it, not the first enemy in the array. After a hit with damage left, the same segment is searched again among the remaining enemies.
  - A red enemy that was just popped has already been removed, so a bullet can never hit the same enemy twice.
  - This makes "red then yellow" depend on what's in front, which is what the player sees.
  - For normal bullets the only visible change is that the nearer of two overlapping enemies is the one hit.
- Piercing is visual-only in size: its hit radius stays `BULLET_RADIUS`. It is drawn with radius 6 in pink (`#ff6bd6`) instead of 4 in the normal bullet yellow.
- *Alternative considered:* a `pierced: Set<Enemy>` on each bullet to stop double hits. That isn't needed, because an enemy only survives a piercing hit when the bullet has no damage left.

### 3. A shot counter drives both Piercing and the Side Gun

- `GameState.shotsFired` counts main-gun shots this run, and `startRun` resets it.
- In `fire()`, each main shot does `shotsFired++`. The bullet is piercing when `pierceEvery(level) > 0 && shotsFired % pierceEvery(level) === 0`, with `pierceEvery = [0, 5, 3, 1][level]`.
- If `sideGun && shotsFired % 5 === 0`, a second bullet with damage 1 is pushed in the Side Gun direction.
- Counting main shots rather than ticks means both features follow the fire rate automatically, including Attack Speed and Rapid Fire.

### 4. Angle math

- `sideGunDir(aim, angleDeg)` rotates the aim clockwise *on screen*. The y axis points down, so the formula is `x' = x·cos θ − y·sin θ`, `y' = x·sin θ + y·cos θ`.
  - Check: aim right `(1, 0)` turned 90° gives `(0, 1)`, which is down: clockwise on screen.
- `turnSideGun(state, ±1)`:
  - adds ±15 and wraps 345 + 15 to 15, and 15 − 15 to 345, so the angle stays 15–345 and never hits 0;
  - does nothing unless `sideGun` is owned;
  - bumps `progressRevision` so the change is saved.

### 5. Shop model and input

- `Upgrade` becomes `'speed' | 'fire' | 'pierce' | 'sideGun'`.
- `upgradeCost(state, upgrade)` returns the next price or `null`:
  - `150 × (lv + 1)` for speed and fire, capped at 5;
  - `300 × (lv + 1)` for pierce, capped at 3;
  - `500`, or `null` when the Side Gun is owned.
- `buyUpgrade` uses it for all four. The old `upgradeCost(level)` signature goes away, and callers in `render.ts` and tests move to the new one.
- `InputState` gains `buy3` (Digit3/Numpad3), `buy4` (Digit4/Numpad4), `turnLeft` (KeyQ) and `turnRight` (KeyE). They are one-tick presses like `buy1`, and `stepShop` handles them.
- `resetProgress` already replaces `progress` with `DEFAULT_PROGRESS`, which now includes the new defaults, so it needs no change beyond the defaults.

### 6. Shop screen layout

- Four upgrade rows at y = 270, 316, 362 and 408, followed by the start prompt at 480 and the reset hint at 525:

```
[1] Movement Speed   Lv 2/5   288 -> 312        450 coins
[2] Attack Speed     Lv 5/5   12.0/s            MAX
[3] Piercing         Lv 1/3   every 5th -> 3rd  600 coins
[4] Side Gun         OWNED    angle 180°  (Q/E: turn)
```

- When the Side Gun is not owned, its row reads `not owned   500 coins`.
- During a run, a second, fainter aim line (`rgba(90, 209, 255, 0.2)`) is drawn in the Side Gun direction while it is owned.

## Risks / Trade-offs

- **Nearest-hit order changes which enemy a normal bullet hits** when two overlap on the same tick. That case is rare and the change is more intuitive, but it does change existing behaviour. The "one bullet, one enemy" test still holds.
- **Piercing at level 3 with high Attack Speed is very strong.** Every shot deals 2 damage. It costs 1,800 coins in total, which is the balance lever, and the prices are constants.
- **Pink piercing bullets next to pink-free enemy colours.** This was chosen to stand out from the bullets and all enemy tiers. It gets checked by eye in the play-test.
- **A save edited by hand with a bad new field is fully reset.** That matches how bad fields are handled today, and is acceptable.
