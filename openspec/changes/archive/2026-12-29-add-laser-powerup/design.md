# Design

## Context

The grenade (`add-grenades`) set the pattern for a power-up the player carries and uses on a key. The laser reuses each piece of that pattern:

- `Member.grenades`, reset in `startRun`;
- a one-tick `InputState.grenade` flag. Key 1 sets it together with `buy1`. It is listed in `INPUT_FLAGS` (`src/net/messages.ts`) and in `ONE_TICK_FLAGS` (`server/session.ts`);
- `throwGrenade` runs in `step` after `fire`;
- drawing-only state (`blasts`) is aged in the step and drawn by `render.ts`;
- a touch button, `src/ui/grenadeButton.ts`, wired up in `main.ts`;
- a HUD line in `ui.ts`;
- `prompts.ts` for the controls line.

Today the pickup type is drawn in `chooseKind` (`powerups.ts`) as `eligible[floor(r · n)]`, with one `nextRandom`. Boss damage goes through `damageBoss` (`boss.ts`), which already handles a kill: the bonus, `state.boss = null` and the wave shortening.

## Goals / Non-Goals

**Goals:**
- A rare, single-use laser that clears the whole arena (walls included) and does 30 damage to the boss, which can kill it.
- Fired with key 2 or a touch button.
- Readable on screen and the same for every member of a group.

**Non-Goals:**
- Aiming the laser.
- Holding more than one.
- Selling it in the shop.
- Sound.
- Changing other pickups' effects.

## Decisions

### 1. State and input
- **New fields:**
  - `Member.lasers: number` (0 or 1, `LASER_MAX_HELD = 1`). A number rather than a boolean, so it reads like `grenades` and the cap is a constant. It is reset to 0 in `startRun` and created as 0 in `createMember`.
  - `InputState.laser: boolean`, false in `NO_INPUT`, added to `INPUT_FLAGS` and to `ONE_TICK_FLAGS`. So a press between two server ticks fires exactly once, as for grenades.
- **Keyboard:** `BUY2_KEYS` sets both `buy2Pressed` and `laserPressed`. The shop reads only `buy2` and the run reads only `laser`, exactly like key 1 and grenades.

### 2. Firing (`src/game/laser.ts`)
`fireLaser(state, input, m)` is called in `step` right after `throwGrenade`, for each active member.
- **Guard:** if `!input.laser || m.lasers <= 0`, nothing happens. Otherwise `m.lasers--`.
- **Targets:** record the centres of every enemy, every shooter and the boss (if any) as beam targets, before removing anything.
- **Effect:**
  - `state.hits += e.tier` for each enemy and `+= sh.hp` for each shooter, the same scoring as a grenade or a bullet kill. Then `enemies = []` and `shooters = []`.
  - `bossShots = []` and `shooterShots = []`.
  - `damageBoss(state, LASER_BOSS_DAMAGE)` with `LASER_BOSS_DAMAGE = 30`. Reusing it gives the kill bonus and the wave shortening for free.
- **Beam record:** push `{ x: m.x, y: m.y, targets, ageTicks: 0 }` onto `state.laserBeams`. With nothing to hit, the targets list is empty, but the beam is still pushed so the flash shows.
- **No walls check:** the spec says it clears everything.
- **Two members on one tick:** two members firing on the same tick both spend their lasers. The second finds nothing left except the boss, which takes 30 again. That is acceptable and matches "each laser does 30".
- **Beam ageing:** `updateLaserBeams(state)` runs next to `updateGrenades`. It increments `ageTicks` and drops beams at `LASER_SHOW_TICKS = 20` (a third of a second).
- **Where beams live:** `laserBeams` sits in `GameState`, so it travels in the snapshot like `blasts`. It is reset in `startRun` and `createInitialState`.

### 3. Rarer pickup (`chooseKind`)
- **Weights:** Shield, Rapid Fire, Speed Boost and Grenade weigh 2 each, and Laser 1, in that fixed order.
- **Laser eligibility:** Laser is eligible unless every active player holds a laser, mirroring the Grenade rule.
- **One draw:** still one `nextRandom` draw `r`. Walk the cumulative weights to the first type whose cumulative weight exceeds `r · total`.
- **Unchanged without Laser:** when Laser is ineligible, all weights are 2, so `k·2 ≤ r·2n < (k+1)·2` is exactly `k ≤ r·n < k+1`. Multiplying by 2 is exact in floating point, so the choice is identical to today's.
- **With Laser eligible:** the type at a given `r` can change. The number of random draws never changes, so the rng sequence and everything else stays the same unless a pickup is actually collected (see decision 7).

### 4. Collecting
`collect` gains `else if (kind === 'laser') p.lasers = Math.min(LASER_MAX_HELD, p.lasers + 1);`, placed before the final `else`, which handles Speed. In `hud.ts`, the `ActiveBoost.kind` type also excludes `'laser'`.

### 5. On screen
- **Beams:** drawn in `render.ts` on the additive `glow` layer, like the blast flash. For each beam and target, draw a line from the beam origin to the target:
  - an outer line about 10 units wide in laser red (`0xff3b3b`) and a 3-unit white-hot core;
  - alpha `1 − age / LASER_SHOW_TICKS`.
- **Flash:** a full-arena red-white rectangle at alpha `0.35 · (1 − t / 0.3)` for the first 30% of the beam's life.
- **Pickup sprite:** `pickup-laser`, 10×10 like the other pickups, in `generate-sprites.mjs`. It shows a small red emitter firing a white beam, using new, unused palette letters `i`, `p` and `w`. The grenade and wall work taught that a letter clash silently recolours an existing sprite. `PICKUP_COLORS` gets `laser: '#ff3b3b'` (the ring and the HUD text).
- **HUD:** `ui.ts` shows "Laser" under the grenade line while `me.lasers > 0`, through a `laserCount` helper in `hud.ts`, like `grenadeCount`.
- **Controls line:** `prompts.ts` adds `  ·  Laser: 2` after "Grenade: 1".

### 6. Touch button
The grenade button's body (pointer-down tap, font fitting, show/hide) is generic. It moves into `src/ui/tapButton.ts` as `createTapButton(stage, canvas, id, label: (count) => string)`.
- `grenadeButton.ts` keeps its exports, now as thin wrappers, so `main.ts` and the grenade tests are unchanged.
- `laserButton.ts` adds `laserButtonCount` (touch mode, a run, you active, `lasers > 0`) and `createLaserButton` with the label "Laser".
- CSS: `#laser` sits above `#grenade` (top 76%) with a red border and text.
- `main.ts`: `if (laserButton.takeTap()) input.laser = true;`, and `show(...)` every frame like the grenade button.

### 7. Replays
The replay scripts in `coop.test.ts` never press 2, so no laser is ever fired. The only possible change is a different pickup kind being drawn. That matters only if the scripted player collects a pickup, and from the grenade change we know the seed-42 run collects none. To check: run the full suite. If a replay changes anyway, probe to confirm the only difference is pickup kinds, then re-record and update the comment.

## Risks / Trade-offs

- **[Too strong]** It clears the arena and can finish a boss. → It is rare (1 in 9 pickups), only one can be held, and the boss takes 30, which is less than a third of late-wave boss health. The numbers are constants, easy to tune after the play-test.
- **[Key 2 in the shop]** The shop's key 2 buys an upgrade. → It is the same split as key 1 and grenades: the shop never reads `laser`, and the run never reads `buy2`.
- **[Beam clutter in groups]** Several members firing at once draw many lines. → The beams last only 20 ticks, and the targets are only what existed at that moment.
- **[Wasted pickup in groups]** A member who already holds a laser can take a Laser pickup meant for someone else. → It is accepted and stated in the spec, the same as grenades at the cap.
