## Context

- **Hits:** `collisions.ts` `resolvePlayer` checks each kind of hit; `absorb(p)` uses the shield (1 s safety, the thing that hit is removed, the boss stays) or returns false, and the player is then out.
- **Removals:** enemies and shooters are removed in four places:
  - `shooting.ts` `updateBullets` (main gun, cannons and turret bullets, which carry no owner today);
  - `turrets.ts` contact;
  - `grenades.ts` `explode` (no thrower recorded);
  - `laser.ts` `fireLaser`, which has the member.
- **The boss** dies in `boss.ts` `damageBoss`.
- **Waves** advance in `enemies.ts` `advanceWave`.
- **The shop** has 7 rows (`ROW_Y` 244…460), with the prompt at 520, reset at 556 and the map line at 596. Upgrades are bought through `buyUpgrade(state, kind)` with `upgradeCost`. Progress is validated in `progress.ts` `parseProgress`.
- **Rendering:** the HUD is drawn in `ui.ts` `drawHud`, and a player blinks while `invulnerableTicks > 0` (`render.ts`).

## Goals / Non-Goals

**Goals:** lives with a shared purchasable maximum; a shield-like life loss; two independent refills; kills credited to the right player; the HUD and the shop row; unchanged replays when nothing is bought.

**Non-Goals:** showing teammates' lives, sounds, or reviving players who are out.

## Decisions

### 1. State
- `Progress.lifeLevel` (0–3; `LIFE_MAX_LEVEL = 3`; prices `[400, 800, 1200]`).
  - `parseProgress` accepts a missing value as 0; any other invalid value makes the save invalid, as for the other fields.
  - `DEFAULT_PROGRESS` has `lifeLevel: 0`, and a reset clears it.
- **`Member`:**
  - `lives` is the lives held, including the current one;
  - `killsTowardLife` counts 0–99;
  - `wavesTowardLife` counts 0–4.
- `maxLives(state) = 1 + state.progress.lifeLevel`.
- `startRun` sets `lives = maxLives` and both counters to 0. `createMember` starts with `lives: 1`.

### 2. Losing a life (`collisions.ts`)
`absorb(state, p)`:
- With a shield: as today.
- Otherwise, with `lives >= 2`: `lives--` and `invulnerableTicks = LIFE_INVULNERABLE_TICKS` (2 s). It returns true, so the caller removes the enemy, shooter or shot exactly as for a shield, and the boss stays.
- Otherwise it returns false, and the player is out.

The existing blink covers the 2 s. With `lifeLevel` 0, `lives` is always 1, so the behaviour and the replays are unchanged.

### 3. Kill credit (new `lives.ts`)
- **`creditKill(state, slot)`:**
  - finds the member with that slot, if they are active;
  - increments `killsTowardLife`;
  - at 100, resets it to 0 and gives a life up to the maximum.
  - Slot 0 or an unknown slot does nothing.
- **Owners:**
  - `Bullet.owner` is the shooter's slot (main gun and cannons in `fire`, a turret's `owner` for turret bullets);
  - `ThrownGrenade.owner` is the thrower's slot;
  - the laser uses `m.slot`.
- **Where kills are credited:**
  - `updateBullets`, when an enemy or shooter is removed;
  - `damageBoss` gains an optional `owner` and credits it when the boss dies (bullets and the laser pass it; the grenade can't kill the boss);
  - turret contact credits `t.owner`;
  - `explode` credits the grenade's owner for each enemy and shooter removed;
  - `fireLaser` credits `m.slot` for each.
- Shield and life removals in `collisions.ts` credit nobody.
- **Determinism:** credit only changes member counters and lives, never the RNG or the order of anything, so replays stay unchanged with level 0. With 1 life of 1, a refill is not kept.

### 4. Wave refill (`enemies.ts` `advanceWave`)
After `state.wave++`, each active member increments `wavesTowardLife`; at 5, it resets to 0 and gives a life up to the maximum. Members who joined mid-run are not active, so they are skipped.

### 5. Shop
- **`buyUpgrade(state, 'life')`** with `upgradeCost(progress, 'life')`, which is null at level 3. If bought while `state.paused`, every active member's `lives` goes up by 1, so they keep the same number of spare lives and gain the new one.
- **Input:** `buy8` on Digit8 and Numpad8:
  - added to `InputState`, `NO_INPUT`, `INPUT_FLAGS` and `ONE_TICK_FLAGS`, and the keyboard;
  - `stepMemberShop` calls `buyUpgrade(state, 'life')`.
  - During a run key 8 does nothing.
- **Layout:**
  - `ROW_Y` gains row 8 at 494 (an upgrade row, "Extra Life", "Lv n/3", effect "1 -> 2 lives");
  - `PROMPT_Y` moves 520 → 534, `RESET_Y` 556 → 566 and `MAP_LINE_Y` 596 → 604.
  - `shopTapAction` picks rows up through `BUY_KEYS`, extended to `buy8`.
  - Checked with screenshots, including a group with the Leave button.

### 6. HUD (`ui.ts`)
Under the shield line at the top right, only when `maxLives > 1`:
- the hearts, as text "♥♥♡♡" in the player colour;
- under them, "next ♥: K kills · W waves", dim, where K = 100 − `killsTowardLife` and W = 5 − `wavesTowardLife`.

The boost lines move down by the height of these lines.

## Risks / Trade-offs

- **Bullet owner in snapshots:** bullets are sent to clients, and the owner adds a few bytes each. This is acceptable.
- **Pause-shop purchase:** this gives an immediate life, which is slightly generous, but it matches "starts with full lives".
- **Shop layout:** the shop gets tighter. It is checked on a phone screenshot; if it is too tight, the rows can be compressed by a few units.
