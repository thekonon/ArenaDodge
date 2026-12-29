# Proposal

## Why

Today every power-up acts the moment it is touched. Nothing lets a player choose *when* to use a power-up, for example to clear a crowd that has them cornered. A grenade the player carries and throws with one key adds that moment of choice. It also gives a way out of crowded late waves.

## What Changes

- **New pickup: Grenade.** It joins Shield, Rapid Fire and Speed Boost in the random pickups, each now with an equal one-in-four chance. A Grenade pickup is not offered while every active player already holds the maximum.
- **Carrying grenades:** each Grenade pickup adds one grenade to that player, up to 3. Held grenades are lost when the run ends.
- **Throwing:**
  - **Keyboard and mouse:** pressing **1** during a run throws one grenade toward the cursor. It lands at the cursor, or at most 300 units from the player, inside the arena.
  - **Touch screens:** a new on-screen **Grenade** button throws it 200 units out along the current aim direction, which comes from the aim stick or auto-aim.
  - **Flight:** the grenade flies for half a second, drawn as a small sprite, and then explodes where it lands.
- **Blast:** within 120 units of the landing point:
  - every enemy and shooter dies outright, whatever its tier, scoring as if it had been shot down;
  - every boss shot and shooter shot vanishes;
  - the boss loses 10 health but is never killed by a grenade (it keeps at least 1).

  Players are never hurt by the blast. An expanding ring shows the blast.
- **HUD:** shows how many grenades the player holds, for example "Grenades 2", while they hold any.
- **Start screen:** the controls line mentions "Grenade: 1".
- **Groups:** works in groups. Each member has their own grenades, and a grenade thrown by a player who is then caught still explodes.

## Capabilities

### New Capabilities
- `grenades`: carrying grenades, throwing them (key 1, the touch button), the blast and what it does, and how grenades show on the HUD and on screen.

### Modified Capabilities
- `power-ups`: "Pickup appears" adds Grenade to the eligible types, with equal chances, and says when it isn't eligible. "Collecting a pickup" adds what collecting a Grenade does.
- `graphics`: "Character sprites" adds a fourth pickup sprite, so the four pickups look different from each other.

## Impact

- **Game logic** (`src/game`):
  - new `grenades.ts`: throwing, flight, blast;
  - `types.ts`: `Member.grenades`, `GameState.grenades` (in flight), `GameState.blasts` (for drawing), and `InputState.grenade`;
  - `powerups.ts`: the fourth kind and its eligibility;
  - `step.ts`: the order of these steps within a tick;
  - `state.ts`: reset at run start;
  - `hud.ts`.
- **Input:** `keyboard.ts` (Digit1/Numpad1 also sets `grenade`; key 1 still buys in the shop), `messages.ts` (`sanitizeInput` passes the flag on), and a new touch button next to the auto-fire one (`src/ui/`).
- **Rendering:** the pickup and in-flight grenade sprites are added to `scripts/generate-sprites.mjs` and the sheet. The blast ring is drawn in `render.ts`; the HUD line and the start-screen help line in `ui.ts` and `prompts.ts`.
- **Tests:** a fourth pickup kind changes which pickups the fixed-seed replays see, so the recorded constants in `coop.test.ts` (`WAVES_1_2`, `RECORDED_RUN`) need re-recording, as when shooters were added.
- **Out of scope:**
  - buying grenades in the shop;
  - grenades hurting players;
  - a grenade killing the boss;
  - grenades bouncing or being blocked by enemies on the way;
  - changing the throw key;
  - sound.
