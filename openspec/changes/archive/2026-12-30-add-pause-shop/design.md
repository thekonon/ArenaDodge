# Design

## Context

- **Phases:** `GameState.phase` is `'start' | 'playing' | 'shop'`.
  - The shop opens only from `endRun` (`src/game/shop.ts`), which banks `score` into `progress.coins` and sets `lastRunCoins`.
  - `stepShop` / `stepMemberShop` (`src/game/step.ts`) handle buying, the cannon layout, reset (solo only), the ready marks, and the 0.5 s guard (`shopTicks ≥ SHOP_INPUT_GUARD_TICKS`).
- **Things that rely on `phase === 'playing'` meaning "a run is going on":**
  - the solo account credit in `main.ts`: playing → not playing;
  - `GroupSession` run-end detection and `inRun` (lobby "in a run", accounts credit);
  - `canLeave` (only in the shop);
  - `spectatorNote`, the grenade, laser and auto-fire buttons, the touch sticks, and `inputAim`.
- **Inputs:** one-tick flags are listed in `INPUT_FLAGS` (`src/net/messages.ts`) and `ONE_TICK_FLAGS` (`server/session.ts`). Keys are mapped in `src/input/keyboard.ts`.

## Goals / Non-Goals

**Goals:**
- P pauses a run into a shop and resumes the same run bit-for-bit.
- Coins are banked exactly once across any number of pauses.
- It works the same in solo and in a group (server-authoritative), on keyboard and touch.
- Replays and every existing rule stay unchanged when nobody presses P.

**Non-Goals:**
- A pause without the shop, resume grace time, or pause limits.
- Leaving the group while paused.

## Decisions

### 1. The pause is a flag on a run, not a new phase
- **The flag:** `GameState.paused: boolean`, while `phase` stays `'playing'`.
- **Why:** a run that is paused is still a run, so everything in Context that asks "is a run going on?" stays correct with no change:
  - no account credit and no session "run ended" on pause;
  - the lobby still shows "in a run", and late joiners still watch;
  - Leave stays hidden.
- **Alternative:** a `'paused'` phase. Every one of those checks would need updating, and missing one would credit an account or bank a run on pause.
- **For the client:** a helper `inShopScreen(state)` = `phase === 'shop' || (phase === 'playing' && paused)` in `src/game/shop.ts`. It tells the UI to draw and handle a shop.

### 2. Pausing and resuming in `step`
- **Pausing:** at the start of a playing tick, if `!paused` and any member's input has `pause`, call `pauseRun(state)` and return, so no game time passes on that tick. `pauseRun`:
  1. banks the score (§3);
  2. sets `paused = true` and `shopTicks = 0`;
  3. resets every member's shop UI (`resetShopUi`: ready, layout, reset armed).
- **While paused:** `stepPauseShop` runs instead of the simulation.
  - `shopTicks++`.
  - Per member, in order:
    - the layout popup takes over as in the shop;
    - C opens it;
    - keys 1–5 buy;
    - a resume press is `(action || pause) && shopTicks ≥ guard`.
  - In solo, a resume press calls `resumeRun`. In a group, it toggles `m.ready`, and when `allReady` the run resumes.
  - R is ignored.
- **`resumeRun`** sets `paused = false` and resets the shop UI. Nothing else changes, so the next tick continues exactly where the run stopped. `runTicks`, `waveTicks` and every timer were never advanced.
- **Run start:** `startRun` sets `paused = false` and `bankedScore = 0`. The initial state has both too.

### 3. Banking once
- **The marker:** `GameState.bankedScore` is the part of this run's score already in the wallet.
- **`bankScore(state)`** does `progress.coins += score − bankedScore; bankedScore = score; progressRevision++`. It is called by `pauseRun` and by `endRun`. `endRun` keeps `lastRunCoins = score`, the whole run, for the end shop's line.
- **Score is frozen while paused:** it is computed from `runTicks`, the wave, hits and the boss bonus, so `score − bankedScore` is never negative.
- **Accounts:** the account's total is still credited once with `score` at run end (solo in `main.ts`, groups in `server/app.ts`), with no change.

### 4. Input
- **The flag:** `InputState.pause` (one tick), from KeyP in `keyboard.ts`. It is added to `INPUT_FLAGS` and `ONE_TICK_FLAGS`, so a press between server ticks counts once, and `sanitizeInput` keeps it only if it is exactly `true`.
- **Touch:** the Pause button's tap sets `input.pause` on the next tick, like the Grenade button.

### 5. Client
- **`inputAim`:** a map aim only while `phase === 'playing' && !paused`. The pause shop's layout drag stays in screen units.
- **`shopTapAction`:** works when `inShopScreen`.
  - The prompt box gives `{ action: true }`, which resumes or toggles ready.
  - The reset box gives nothing while paused.
- **`main.ts`:**
  - while paused, touch input takes the "between runs" branch: it resets the sticks, allows the layout drag, and hides the sticks overlay;
  - the Grenade and Laser buttons are hidden (`grenadeButtonCount` and `laserButtonCount` return null while paused);
  - the auto-fire toggle shows as in the shop;
  - the Pause button shows in touch mode only while `phase === 'playing' && !paused`.
- **Renderer:** `render.ts` draws the frozen world as usual, since the phase is still playing. `ui.draw` draws `drawShop` over it when paused. The overlay fill dims the run behind.
- **Pause shop text:**
  - title "PAUSED";
  - `Score S · Wave N`;
  - `+S coins so far · Wallet W coins`;
  - no reset hint;
  - prompt "Press P or Space to resume", "Press P or Space when ready" in a group, or the touch wording;
  - `spectatorNote` returns null while paused.
- **Prompts:** new keys are `resume`, `resumeReady` and the help line's "Pause and shop: P". The touch strings are "Tap here to resume" and "Tap here when ready".
- **Pause button:** `src/ui/pauseButton.ts`, using `createTapButton` with the label "Pause". It is `#pause` in `index.html`: top 1.2em, left of centre (about left 62%), clear of "Wave" and the right-hand HUD lines. Its place is checked in screenshots.

### 6. Groups
- **Pausing:** any member's `pause` input pauses; the server's step does it.
- **Resuming:** `allReady` (every member, after the guard) resumes, so members who are out or watching must also be ready. That matches the group shop.
- **Disconnects:** a member who disconnects is removed as today, so the rest are not stuck.
- **Snapshots:** they carry `paused` and `bankedScore` (`toSnapshot` copies the state), so clients draw the pause shop.

## Risks / Trade-offs

- **Pause spam in a group:** anyone can stop the group at any time. This is accepted, as chosen, and the guard stops instant toggling.
- **Pausing to dodge:** pausing on the brink of death and resuming gives no advantage, since everything resumes exactly.
- **Banking early:** if the tab is closed while paused, the coins banked at the pause are kept and the rest of the run is not. That is the same as quitting mid-run today, minus nothing.
- **More states in UI code:** `inShopScreen` keeps the "is this a shop screen" checks in one place.
