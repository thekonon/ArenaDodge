# Proposal

## Why

The Shield is the only power-up, and it only ever helps you survive a hit. Two timed boosts give pickups an attacking and a mobility role, and make it worth going after a pickup instead of ignoring it. Each pickup also becomes a small choice: go for it now, or stay safe.

## What Changes

- **Rapid Fire** (new power-up): for 10 seconds, your fire rate doubles, from 6 to 12 bullets a second. Bullet speed and damage stay the same.
- **Speed Boost** (new power-up): for 10 seconds, your movement speed goes up 50%, from 240 to 360 units per second.
- **Which pickup appears:** the rhythm stays the same, with at most one pickup in the arena and a new one possible every 10 seconds. Each pickup is now one of the three types at random, with equal chances among those that are eligible.
  - Shield isn't eligible while you're already shielded.
  - Being shielded no longer blocks pickups from appearing. Instead, one of the two boosts appears.
- **Picking up a boost you already have** resets its timer to 10 seconds. It doesn't stack into a bigger boost or a longer timer.
- **Effects can overlap:** Shield, Rapid Fire and Speed Boost can all be active at the same time.
- **HUD:** shows each active boost with the whole seconds it has left.
- **Restart:** clears active boosts.
- **Looks:** each pickup type has its own colour and shape, so you can tell them apart at a glance.

### Out of scope

- Any power-up beyond these three, and boosts stacking into higher multipliers.
- Changing the Shield's own behaviour: it still blocks one hit and gives 1 second of safety afterwards.
- Changing how often pickups appear (every 10 s), how long they last (7 s), or the one-pickup-at-a-time rule.
- Sound, particles or screen effects when picking up a boost or when it runs out.
- Boosts persisting between runs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `power-ups`:
  - The pickup spawn rule is renamed from "Shield pickup appears" to "Pickup appears", and now picks one of three types at random.
  - **Collecting a pickup** now applies the right effect for each type.
  - New requirements cover Rapid Fire, Speed Boost, and how boost timers run and refresh.
- `player-movement`: **Keyboard movement**'s speed is 240, or 360 while Speed Boost is active.
- `player-shooting`: **Holding Space fires**'s rate is every 10 ticks, or every 5 ticks while Rapid Fire is active.
- `game-session`:
  - **HUD** shows the active boosts and their remaining seconds.
  - **Game over and restart** also clears boosts.

## Impact

- `src/game/`:
  - Pickups get a `kind`, and the spawn logic picks one using the seeded random number generator.
  - Player state gains two boost timers.
  - Movement and firing read their speed and fire interval from whichever boosts are active.
  - `startRun` clears the boost timers.
- `src/render/render.ts`: draws a separate look for each pickup type, plus the boost readout in the HUD.
- Existing tests that assume every pickup is a Shield, or that nothing spawns while you're shielded, need updating. Those tests should change because the behaviour itself changes.
- No new dependencies.
