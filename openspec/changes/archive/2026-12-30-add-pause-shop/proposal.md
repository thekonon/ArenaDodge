# Proposal

## Why

Today the shop only opens when a run ends, so coins can't be spent until you die. Players want to stop mid-run, catch their breath, and buy upgrades with what they have earned so far. Then they continue the same run stronger, instead of throwing it away to reach the shop.

## What Changes

- **Pausing:** pressing **P** during a run pauses it and opens the shop over the frozen game. No game time passes: enemies, shots, the wave timer, boosts and invulnerability all stand still.
- **Banking:** pausing banks the run's score so far into the wallet, so it can be spent at once. When the run later ends, only the score earned since the last pause is added, so nothing is banked twice. The shop's "coins earned" line still shows the whole run's score.
- **The pause shop:**
  - every upgrade can be bought, and the cannon layout can be opened;
  - bought upgrades apply as soon as the run continues;
  - R (reset progress) does nothing, so a run can't lose its upgrades halfway.
- **Resuming:** pressing **P**, Space or Enter continues the same run exactly where it stopped. It keeps the same wave, enemies, score and positions. The shop's 0.5-second start guard applies, so the key that paused can't resume by accident.
- **Groups:**
  - any member's P pauses the run for the whole group, and everyone sees the group pause shop;
  - each member marks themselves ready with P, Space or Enter, and the run continues when every connected member is ready;
  - the Leave button stays hidden during a pause, as during a run.
- **Touch:**
  - a **Pause** button is shown during runs, and the shop's prompt reads "Tap here to resume" ("Tap here when ready" in a group);
  - the sticks, the Grenade and Laser buttons are hidden while paused;
  - taps on the shop rows work as in the normal shop.
- **Prompts:** the help line names P ("Pause and shop: P"). The pause shop's title says "Paused", and its prompt reads "Press P or Space to resume" ("Press P or Space when ready" in a group).
- **Unchanged:** the normal shop after death, account totals (still credited once, with the run's full score when it ends), and the old arena.

## Out of scope

- Pausing without opening the shop (P always opens the shop).
- Any grace time or invulnerability on resume; the run continues exactly as it was.
- Limiting how often or when a player may pause.
- Leaving a group during a pause.

## Capabilities

### New Capabilities
- `pause-shop`: pausing a run with P (or the touch Pause button) into the shop, banking the score so far, resuming the same run, and the group pause.

### Modified Capabilities
- `shop`: "Resetting progress": R does nothing in the pause shop. (The pause shop is defined in `pause-shop` as its own screen, where Space resumes, so "Starting the next run from the shop" is unchanged.)
- `touch-controls`:
  - "Tapping instead of keys": the prompt tap resumes in the pause shop;
  - a new requirement, "Pause button", adds the button and the pause shop's touch wording.

`co-op-play` is unchanged: the group pause is specified in `pause-shop`, which refers to "Group shop" for buying.

## Impact

- **Simulation (`src/game`):**
  - `types.ts`: `paused` and `bankedScore` on the state, and a `pause` input flag;
  - `step.ts`: pausing and the pause shop's step;
  - `shop.ts`: banking;
  - `state.ts`: reset on run start.
- **Input and network:**
  - `src/input/keyboard.ts`: KeyP;
  - `src/net/messages.ts` (INPUT_FLAGS) and `server/session.ts` (ONE_TICK_FLAGS).
- **Client:**
  - `src/render/ui.ts`, `prompts.ts`, `shopLayout.ts` and `players.ts`: the shop drawn over the frozen run, with its wording;
  - `src/main.ts`: aim, buttons and the sticks hidden while paused;
  - a new `src/ui/pauseButton.ts` and its CSS in `index.html`.
- **Tests:** new pause tests (simulation, session, wording and taps); the replays are unchanged, since nobody presses P in them.
