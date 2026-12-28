# Design

## Context

See proposal.md for the reasons behind this change. The code involved works like this today:

- **Pickups** (`src/game/powerups.ts`): there is only one kind. `spawnPickup` places `{ x, y, ageTicks }`. `updatePowerUps` only spawns when `!state.player.shielded`, and collecting a pickup always sets `shielded = true`.
- **Movement** (`src/game/player.ts`) reads the `PLAYER_SPEED` constant directly.
- **Firing** (`src/game/shooting.ts`) resets the cooldown to `FIRE_INTERVAL_TICKS` directly.
- **Timing:** the whole simulation counts in whole ticks (60 per second) and uses the seeded random number generator kept in `GameState`. That keeps every rule deterministic and testable.
- **HUD helpers:** `src/game/hud.ts` already holds pure functions the HUD uses, such as the wave countdown.

The behaviour is defined in the four spec changes under `specs/`.

## Goals / Non-Goals

**Goals:**
- Add the two boosts without changing the shape of the simulation. They are more state and more pure functions, testable the same way as the existing rules.
- Keep a single source of truth for "current speed" and "current fire interval", so movement and firing can't disagree with the boost state.

**Non-Goals:**
- A general-purpose "effects" system with a list of modifiers. Two named timers are simpler, and are easy to generalise later if more boosts arrive.

## Decisions

### 1. Pickups get a `kind`
`Pickup` gains `kind: 'shield' | 'rapidFire' | 'speed'`.

- *Alternative considered:* a separate state field for each pickup type. That would break the one-pickup-at-a-time rule's simple check, `state.pickup === null`.

### 2. Choosing the kind fairly
At spawn time the code builds the list of eligible kinds: all three, without `'shield'` while the player is shielded. It then picks `eligible[Math.floor(nextRandom(state) * eligible.length)]`.

- Using the seeded random number generator keeps tests deterministic.
- A test checks the spread: across 3,000 seeded spawns, each kind lands between 28% and 39%.

The `!shielded` spawn condition is removed, because the eligibility filter replaces it.

### 3. Boost timers are ticks-remaining counters on the player
`Player` gains `rapidFireTicks` and `speedBoostTicks`.

- A boost is active while its counter is above 0.
- Collecting a boost sets its counter to `BOOST_DURATION_TICKS` (600), whatever it was before. That one rule covers both "lasts 10 s" and "collecting it again refreshes it without stacking".
- `startRun` resets both counters to 0.

### 4. Timers count down at the start of each playing tick
`updateBoosts` runs first in `step`, before movement and firing. It decreases each counter that is above 0.

A boost collected on tick T therefore holds 600 at the end of T. It reaches 0 at the start of tick T+600, which is exactly 10 seconds of game time later. On that tick, movement and firing already use the normal values.

Like every other timer, these counters only run while a run is in progress.

### 5. One helper each for speed and fire interval
`player.ts` exports `currentPlayerSpeed(state)`, which returns 360 while boosted and 240 otherwise. `shooting.ts` exports `currentFireInterval(state)`, which returns 5 or 10.

`movePlayer` and `fire` use these helpers instead of the constants.

When a bullet is fired, the cooldown is set to the interval in effect at that moment.
- A shot fired just before Rapid Fire ends keeps its short 5-tick cooldown.
- A shot fired just before it starts keeps the normal 10-tick one.

That's at most one shot of difference, which is acceptable. It also keeps "tapping can't beat the fire rate" true under both rates.

### 6. HUD boost readout
`hud.ts` gains `activeBoosts(state)`, which returns a list of `{ kind, seconds }` for each active boost. `seconds` is `Math.ceil(ticks / 60)`.

The renderer draws them under the shield indicator at the top right, as "Rapid Fire 7s" and "Speed 4s", each in its pickup's colour.

### 7. A look for each pickup type
Each kind keeps the existing pulsing shape and ring, in its own colour:

| Kind | Colour | Shape |
|---|---|---|
| Shield | green `#7cff9b` | rotated square (as now) |
| Rapid Fire | orange `#ff9f43` | triangle |
| Speed Boost | violet `#c38bff` | circle with a chevron |

The player also gets a faint violet trail ring while Speed Boost is active, so you can tell it's on without looking at the HUD.

## Risks / Trade-offs

- **Speed Boost makes the player much faster than enemies** (360 against at most 210), so it could feel too strong. → It lasts 10 s and only appears in about a third of the spawns. All the numbers are constants, so rebalancing is a later change.
- **Rapid Fire combined with the one-hit enemies could empty a wave in seconds,** which fits the open balance question noted earlier. → This change doesn't address it. A follow-up such as tougher enemies or early wave advance can.
- **An extra random-number call per spawn shifts the random sequence.** → Tests check rules (distances, counts, ranges), not exact positions, so no test depends on the sequence. That's confirmed against the current test suite.
- **Existing tests assume Shield-only pickups.** → The power-up tests that build `{ x, y, ageTicks }` need a `kind`. The test "does not appear while the player is shielded" is replaced by "No Shield while shielded", because that behaviour deliberately changes.
